const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const BASE_URL = process.env.IPIXEL_TEST_URL || 'http://127.0.0.1:8765/';
const ASSET_DIR = path.resolve(__dirname, '../../ipixel-control/assets/new-year');

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    const errors = [];
    const hardwareRequests = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    for (const endpoint of ['upload', 'upload-gif', 'scan']) {
      await page.route(`**/api/${endpoint}`, async (route) => {
        hardwareRequests.push({ endpoint, payload: route.request().postDataJSON() });
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, error: 'Hardware is mocked in the local-preview suite' }),
        });
      });
    }

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#panel-preset').options.length > 30);
    await page.waitForFunction(() => document.querySelector('#gif-asset-select').options.length === 6);
    await page.waitForFunction(() => typeof window.IPixelGifPlayer === 'function');

    const assignmentNames = () => page.locator('.gif-assignment-name').allTextContents();
    const selectedPanel = () => page.textContent('#gif-selected-panel');
    const frameIndices = () => page.getAttribute('#panel-canvas', 'data-gif-frames');

    async function waitForDialog(panel, name) {
      await page.waitForFunction(({ panelNumber, fileName }) => {
        const dialog = document.querySelector('#gif-dialog');
        const image = document.querySelector('#gif-preview-image');
        return dialog.open
          && document.querySelector('#gif-dialog-title').textContent === `GIF for P${panelNumber}`
          && document.querySelector('#gif-dialog-file-name').textContent === fileName
          && image.complete && image.naturalWidth > 0;
      }, { panelNumber: panel + 1, fileName: name });
      assert.equal(await page.locator('#gif-upload-dialog').evaluate((dialog) => dialog.open), false);
    }

    async function closeDialog() {
      await page.click('#cancel-gif');
      await page.waitForFunction(() => !document.querySelector('#gif-dialog').open);
    }

    async function clickPanel(index, count = 3) {
      const bounds = await page.locator('#panel-canvas').boundingBox();
      assert.ok(bounds, 'canvas should be visible');
      await page.mouse.click(
        bounds.x + (index + 0.5) * bounds.width / count,
        bounds.y + bounds.height / 2,
      );
      await page.waitForFunction((expected) => document.querySelector('#gif-selected-panel').textContent === expected, `P${index + 1}`);
    }

    async function waitForSharedPlayback(expectedPanels) {
      await page.waitForFunction(() => document.body.classList.contains('gif-playing'));
      await page.waitForFunction(() => document.querySelector('#preview-banner-title').textContent.startsWith('GIF preview'));
      await page.waitForFunction((count) => {
        const value = document.querySelector('#panel-canvas').dataset.gifFrames;
        if (!value) return false;
        const parts = value.split(',');
        return parts.length === count
          && parts.some((part) => /^\d+$/.test(part))
          && parts.every((part) => part === '-' || Number(part) >= 0);
      }, expectedPanels);
    }

    // The existing artwork preview remains independent from GIF wall playback.
    await page.click('#preview-button');
    await page.waitForFunction(() => document.querySelector('#preview-banner-title').textContent === 'Artwork preview');
    await page.click('#stop-preview-button');
    await page.waitForFunction(() => !document.body.classList.contains('previewing'));
    assert.equal(await page.locator('#start-gif-preview-button').isDisabled(), true);
    assert.equal(await page.locator('#start-gif-preview-header-button').isVisible(), false);

    // Verify real GIF timing and the browser frame decoder independently.
    const decoder = await page.evaluate(async () => {
      const response = await fetch('/api/gif-asset?name=2027-left.gif');
      const buffer = await response.arrayBuffer();
      const timeline = window.IPixelGifParseTimeline(buffer);
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(new Blob([buffer], { type: 'image/gif' }));
      });
      const player = new window.IPixelGifPlayer({
        dataUrl,
        width: 64,
        height: 16,
        frames: timeline.delays.length,
      }, buffer);
      await player.prepare();
      const result = {
        imageDecoder: typeof window.ImageDecoder === 'function',
        mode: player.mode,
        decoderError: player.decoderError,
        frames: player.delays.length,
        durationMs: player.durationMs,
        indices: [0, 99, 100, 83999, 84000].map((time) => player.frameIndexAt(time)),
        poster: [player.posterCanvas.width, player.posterCanvas.height],
      };
      player.close();
      return result;
    });
    assert.equal(decoder.frames, 840);
    assert.equal(decoder.durationMs, 84000);
    assert.deepEqual(decoder.indices, [0, 0, 1, 839, 0]);
    assert.deepEqual(decoder.poster, [64, 16]);
    if (decoder.imageDecoder) assert.equal(decoder.mode, 'frames', JSON.stringify(decoder));
    else assert.equal(decoder.mode, 'native', JSON.stringify(decoder));

    await page.click('[data-wall-action="add-right"]');
    await page.click('[data-wall-action="add-right"]');
    await page.waitForFunction(() => document.querySelectorAll('.gif-assignment').length === 3);
    assert.deepEqual(await assignmentNames(), ['Empty', 'Empty', 'Empty']);
    await page.click('#gif-select-mode-button');
    assert.equal(await page.getAttribute('#gif-select-mode-button', 'aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => document.body.classList.contains('gif-selecting')), true);

    // Assign three different files through actual canvas panel selection.
    await clickPanel(0);
    await page.selectOption('#gif-asset-select', '2027-left.gif');
    await waitForDialog(0, '2027-left.gif');
    assert.equal(await page.textContent('#gif-preview-target'), 'P1 · LOCAL');
    assert.equal(await page.textContent('#gif-assignment-count'), '1 / 3 loaded');
    await closeDialog();
    assert.equal((await assignmentNames())[0], '2027-left.gif');
    assert.equal(await page.getAttribute('#gif-select-mode-button', 'aria-pressed'), 'true', 'closing keeps canvas selection active');

    // GIF edits have their own history entries and do not roll back the wall edit.
    await page.click('#undo-button');
    await page.waitForFunction(() => document.querySelector('.gif-assignment-name').textContent === 'Empty');
    assert.deepEqual(await assignmentNames(), ['Empty', 'Empty', 'Empty']);
    assert.equal((await page.textContent('#wall-grid-size')).replace(/\s/g, ''), '3×1');
    await page.click('#redo-button');
    await page.waitForFunction(() => document.querySelector('.gif-assignment-name').textContent === '2027-left.gif');
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', 'Empty']);
    assert.equal(await page.inputValue('#gif-asset-select'), '2027-left.gif');

    // GIF-only history must not restore stale connections or clear newer ones.
    await page.click('#upload-gif-button');
    await page.fill('#gif-ble-address', '00:00:00:00:00:99');
    await page.click('#cancel-gif-upload');
    await page.click('#undo-button');
    await page.click('#redo-button');
    await page.waitForFunction(() => document.querySelector('.gif-assignment-name').textContent === '2027-left.gif');
    await page.click('#upload-gif-button');
    assert.equal(await page.inputValue('#gif-ble-address'), '00:00:00:00:00:99');
    await page.click('#cancel-gif-upload');
    await page.click('#clear-gif-history-button');
    assert.equal(await page.locator('#clear-gif-history-button').isVisible(), false);
    assert.equal(await page.locator('#undo-button').isDisabled(), true);
    assert.equal(await page.locator('#redo-button').isDisabled(), true);
    assert.equal((await assignmentNames())[0], '2027-left.gif');
    await page.keyboard.press('Control+z');
    assert.equal((await assignmentNames())[0], '2027-left.gif');
    assert.equal((await page.textContent('#wall-grid-size')).replace(/\s/g, ''), '3×1');
    await page.click('#upload-gif-button');
    assert.equal(await page.inputValue('#gif-ble-address'), '00:00:00:00:00:99');
    await page.click('#cancel-gif-upload');

    await clickPanel(1);
    assert.equal(await page.locator('#gif-current-file').isVisible(), false);
    await page.selectOption('#gif-asset-select', '2027-center.gif');
    await waitForDialog(1, '2027-center.gif');
    await closeDialog();

    await clickPanel(2);
    await page.selectOption('#gif-asset-select', '2027-right.gif');
    await waitForDialog(2, '2027-right.gif');
    await closeDialog();

    assert.deepEqual(await assignmentNames(), ['2027-left.gif', '2027-center.gif', '2027-right.gif']);
    assert.equal(await page.textContent('#gif-assignment-count'), '3 / 3 loaded');
    assert.equal(await page.locator('#start-gif-preview-button').isEnabled(), true);
    assert.equal(await page.locator('#start-gif-preview-header-button').isVisible(), true);
    assert.equal(hardwareRequests.length, 0);

    // Reopening an older panel must use that panel's file, not the last loaded file.
    await page.locator('[data-gif-panel="0"]').click();
    assert.equal(await page.textContent('#gif-current-name'), '2027-left.gif');
    await page.click('#reopen-gif-button');
    await waitForDialog(0, '2027-left.gif');
    await closeDialog();

    // Assignments follow their panels when the wall changes.
    await page.click('[data-wall-action="add-left"]');
    await page.waitForFunction(() => document.querySelectorAll('.gif-assignment').length === 4);
    assert.deepEqual(await assignmentNames(), ['Empty', '2027-left.gif', '2027-center.gif', '2027-right.gif']);
    assert.equal(await selectedPanel(), 'P2');
    await page.click('[data-wall-action="remove-left"]');
    await page.waitForFunction(() => document.querySelectorAll('.gif-assignment').length === 3);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', '2027-center.gif', '2027-right.gif']);
    assert.equal(await selectedPanel(), 'P1');
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-wall-editor.png', fullPage: true });

    // Global Start resets all three players and advances them on one clock.
    await page.click('#start-gif-preview-header-button');
    await waitForSharedPlayback(3);
    const firstFrames = await frameIndices();
    const firstParts = firstFrames.split(',');
    assert.equal(firstParts.every((value) => value === firstParts[0]), true, firstFrames);
    const firstIndex = Number(firstParts[0]);
    await page.waitForFunction((previous) => {
      const value = document.querySelector('#panel-canvas').dataset.gifFrames;
      if (!value) return false;
      const parts = value.split(',');
      return parts.length === 3 && parts.every((part) => part === parts[0]) && Number(parts[0]) > previous;
    }, firstIndex);
    const laterFrames = await frameIndices();
    await page.keyboard.press('Control+z');
    await page.waitForTimeout(60);
    assert.equal(await page.evaluate(() => document.body.classList.contains('gif-playing')), true);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', '2027-center.gif', '2027-right.gif']);
    const firstImage = await page.locator('#panel-canvas').screenshot();
    await page.waitForTimeout(350);
    const secondImage = await page.locator('#panel-canvas').screenshot();
    assert.equal(firstImage.equals(secondImage), false, 'the wall canvas should animate');
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-wall-playing.png', fullPage: true });
    assert.equal(hardwareRequests.length, 0);

    await page.click('#stop-preview-button');
    await page.waitForFunction(() => !document.body.classList.contains('previewing'));
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', '2027-center.gif', '2027-right.gif']);
    assert.equal(await frameIndices(), null);

    // The sidebar Start and Escape work too, and restarting returns to frame zero.
    await page.click('#start-gif-preview-button');
    await waitForSharedPlayback(3);
    const restarted = await frameIndices();
    assert.equal(restarted.split(',').every((value) => value === restarted.split(',')[0]), true, restarted);
    assert.ok(Number(restarted.split(',')[0]) >= 0 && Number(restarted.split(',')[0]) <= 1, restarted);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.body.classList.contains('previewing'));
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', '2027-center.gif', '2027-right.gif']);

    // Removing one assignment leaves the others available for a smaller global preview.
    await page.locator('[data-gif-panel="1"]').click();
    await page.click('#remove-gif-button');
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);
    assert.equal(await page.textContent('#gif-assignment-count'), '2 / 3 loaded');
    await page.click('#undo-button');
    await page.waitForFunction(() => document.querySelectorAll('.gif-assignment.has-gif').length === 3);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', '2027-center.gif', '2027-right.gif']);
    await page.click('#redo-button');
    await page.waitForFunction(() => document.querySelectorAll('.gif-assignment.has-gif').length === 2);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);
    await page.click('#start-gif-preview-header-button');
    await waitForSharedPlayback(3);
    await page.waitForFunction(() => {
      const parts = document.querySelector('#panel-canvas').dataset.gifFrames?.split(',');
      return parts && parts[1] === '-' && parts[0] === parts[2];
    });
    await page.click('#stop-preview-button');
    await page.waitForFunction(() => !document.body.classList.contains('previewing'));

    // Mobile preview remains inside the viewport and Stop remains available.
    await page.click('#start-gif-preview-header-button');
    await waitForSharedPlayback(3);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const mobile = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      viewport: innerWidth,
      stopVisible: Boolean(document.querySelector('#stop-preview-button').offsetParent),
      playing: document.body.classList.contains('gif-playing'),
    }));
    assert.ok(mobile.body <= mobile.viewport, JSON.stringify(mobile));
    assert.equal(mobile.stopVisible, true);
    assert.equal(mobile.playing, true);
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-wall-mobile.png', fullPage: true });
    await page.click('#stop-preview-button');
    await page.waitForFunction(() => !document.body.classList.contains('previewing'));

    await page.setViewportSize({ width: 320, height: 844 });
    await page.waitForTimeout(150);
    const mobileEditor = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      viewport: innerWidth,
      startVisible: Boolean(document.querySelector('#start-gif-preview-header-button').offsetParent),
    }));
    assert.ok(mobileEditor.body <= mobileEditor.viewport, JSON.stringify(mobileEditor));
    assert.equal(mobileEditor.startVisible, true);
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-wall-mobile-editor.png', fullPage: true });
    await page.setViewportSize({ width: 1440, height: 1000 });

    // A slower older file pick must never overwrite a newer pick.
    await page.evaluate(() => {
      window.__gifOriginalArrayBuffer = File.prototype.arrayBuffer;
      File.prototype.arrayBuffer = async function patchedArrayBuffer() {
        if (this.name === 'slow.gif') await new Promise((resolve) => setTimeout(resolve, 250));
        return window.__gifOriginalArrayBuffer.call(this);
      };
    });
    const slowFile = { name: 'slow.gif', mimeType: 'image/gif', buffer: fs.readFileSync(`${ASSET_DIR}/2027-left.gif`) };
    const fastFile = { name: 'fast.gif', mimeType: 'image/gif', buffer: fs.readFileSync(`${ASSET_DIR}/2027-center.gif`) };
    await page.locator('[data-gif-panel="1"]').click();
    await page.setInputFiles('#gif-file-input', slowFile);
    await page.setInputFiles('#gif-file-input', fastFile);
    await waitForDialog(1, 'fast.gif');
    await page.waitForTimeout(400);
    assert.equal(await page.textContent('#gif-current-name'), 'fast.gif');
    assert.equal((await assignmentNames())[1], 'fast.gif');
    await closeDialog();
    await page.click('#remove-gif-button');
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);

    // Changing panels cancels the pending load instead of assigning it later.
    await page.setInputFiles('#gif-file-input', slowFile);
    await page.locator('[data-gif-panel="0"]').click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);

    // Removing the requested panel invalidates the load; undo restores only the layout.
    await page.locator('[data-gif-panel="2"]').click();
    await page.setInputFiles('#gif-file-input', slowFile);
    await page.click('[data-wall-action="remove-right"]');
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty']);
    assert.equal(await page.inputValue('#gif-asset-select'), '2027-left.gif');
    await page.click('#undo-button');
    await page.waitForFunction(() => document.querySelectorAll('.gif-assignment').length === 3);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);
    assert.equal(await page.inputValue('#gif-asset-select'), '2027-right.gif');

    // Starting playback also cancels a pending assignment rather than omitting it silently.
    await page.locator('[data-gif-panel="1"]').click();
    await page.setInputFiles('#gif-file-input', slowFile);
    await page.click('#start-gif-preview-header-button');
    await waitForSharedPlayback(3);
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);
    await page.click('#stop-preview-button');
    await page.waitForFunction(() => !document.body.classList.contains('previewing'));
    await page.evaluate(() => {
      File.prototype.arrayBuffer = window.__gifOriginalArrayBuffer;
      delete window.__gifOriginalArrayBuffer;
    });

    // Reject excessive logical dimensions before allocating preview canvases.
    const hugeGif = fs.readFileSync(`${ASSET_DIR}/2027-left.gif`);
    hugeGif.writeUInt16LE(2001, 6);
    hugeGif.writeUInt16LE(2000, 8);
    await page.setInputFiles('#gif-file-input', { name: 'huge.gif', mimeType: 'image/gif', buffer: hugeGif });
    await page.waitForTimeout(500);
    const hugeFeedback = await page.evaluate(() => ({
      hidden: document.querySelector('#toast').hidden,
      text: document.querySelector('#toast').textContent,
      status: document.querySelector('#status-message').textContent,
      dialogOpen: document.querySelector('#gif-dialog').open,
    }));
    assert.ok(!hugeFeedback.hidden && hugeFeedback.text.replace(/\D/g, '').includes('4000000'), JSON.stringify(hugeFeedback));
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);
    await page.evaluate(() => { document.querySelector('#toast').hidden = true; });

    // Asset-fetch cancellation uses the context from selection time, not from
    // the later file decode. A delayed response must not commit to a new panel.
    const centerAssetRoute = /\/api\/gif-asset\?name=2027-center\.gif$/;
    await page.route(centerAssetRoute, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      await route.continue();
    });
    await page.locator('[data-gif-panel="1"]').click();
    await page.selectOption('#gif-asset-select', '2027-center.gif');
    await page.locator('[data-gif-panel="0"]').click();
    await page.waitForTimeout(500);
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);
    await page.unroute(centerAssetRoute);

    // Opening physical Upload invalidates a pending replacement and keeps the
    // file being configured unchanged when the fetch eventually completes.
    await page.route(centerAssetRoute, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 250));
      await route.continue();
    });
    await page.selectOption('#gif-asset-select', '2027-center.gif');
    await page.click('#upload-gif-button');
    await page.waitForTimeout(500);
    assert.equal(await page.locator('#gif-upload-dialog').evaluate((dialog) => dialog.open), true);
    assert.equal(await page.textContent('#gif-upload-file-name'), '2027-left.gif');
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);
    assert.equal((await assignmentNames())[0], '2027-left.gif');
    await page.click('#cancel-gif-upload');
    await page.unroute(centerAssetRoute);

    // A failed replacement restores the picker to the still-current assignment.
    await page.route(centerAssetRoute, async (route) => {
      await route.fulfill({ status: 200, contentType: 'image/gif', body: 'not a gif' });
    });
    await page.selectOption('#gif-asset-select', '2027-center.gif');
    await page.waitForFunction(() => !document.querySelector('#toast').hidden
      && document.querySelector('#toast').textContent.includes('not a GIF87a'));
    assert.equal(await page.inputValue('#gif-asset-select'), '2027-left.gif');
    assert.equal(await page.textContent('#gif-current-name'), '2027-left.gif');
    await page.unroute(centerAssetRoute);
    await page.evaluate(() => { document.querySelector('#toast').hidden = true; });

    // Choosing a drawing tool leaves panel-selection mode without clearing GIFs.
    await page.click('#gif-select-mode-button');
    await page.click('[data-tool="pencil"]');
    assert.equal(await page.getAttribute('#gif-select-mode-button', 'aria-pressed'), 'false');
    assert.deepEqual(await assignmentNames(), ['2027-left.gif', 'Empty', '2027-right.gif']);
    assert.equal(hardwareRequests.length, 0);

    // Without ImageDecoder, multi-panel Start must explain the limitation rather
    // than running independent native GIF clocks and calling them synchronized.
    const fallback = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const fallbackHardware = [];
    fallback.on('pageerror', (error) => errors.push(`fallback: ${error.message}`));
    await fallback.addInitScript(() => {
      Object.defineProperty(window, 'ImageDecoder', { value: undefined, configurable: true });
    });
    for (const endpoint of ['upload', 'upload-gif', 'scan']) {
      await fallback.route(`**/api/${endpoint}`, async (route) => {
        fallbackHardware.push(endpoint);
        await route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false}' });
      });
    }
    await fallback.goto(BASE_URL, { waitUntil: 'networkidle' });
    await fallback.waitForFunction(() => document.querySelector('#gif-asset-select').options.length === 6);
    await fallback.click('[data-wall-action="add-right"]');
    await fallback.selectOption('#gif-asset-select', '2027-left.gif');
    await fallback.waitForFunction(() => document.querySelector('#gif-dialog').open);
    await fallback.click('#cancel-gif');
    await fallback.locator('[data-gif-panel="1"]').click();
    await fallback.selectOption('#gif-asset-select', '2027-center.gif');
    await fallback.waitForFunction(() => document.querySelector('#gif-dialog').open
      && document.querySelector('#gif-dialog-file-name').textContent === '2027-center.gif');
    await fallback.click('#cancel-gif');
    await fallback.click('#start-gif-preview-header-button');
    await fallback.waitForFunction(() => {
      const toast = document.querySelector('#toast');
      return !toast.hidden && toast.textContent.includes('requires ImageDecoder');
    });
    assert.equal(await fallback.evaluate(() => document.body.classList.contains('gif-playing')), false);
    assert.deepEqual(await fallback.locator('.gif-assignment-name').allTextContents(), ['2027-left.gif', '2027-center.gif']);
    assert.equal(fallbackHardware.length, 0);
    await fallback.close();
    assert.deepEqual(errors, []);

    console.log(JSON.stringify({
      result: 'all multi-panel GIF editor/preview checks passed',
      decoder,
      assignments: await assignmentNames(),
      firstFrames,
      laterFrames,
      restarted,
      sharedClock: true,
      layoutMovement: 'verified',
      stopAndEscape: 'verified',
      asyncLoadCancellation: 'verified',
      assetFetchAndUploadRaces: 'verified',
      undoRedoIsolation: 'verified',
      connectionPreservation: 'verified',
      historyCleanup: 'verified',
      pickerRecovery: 'verified',
      decodedSizeLimit: 'verified',
      nativeFallbackBlocked: true,
      hardwareRequests: hardwareRequests.length,
      mobile,
      mobileEditor,
      errors,
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
