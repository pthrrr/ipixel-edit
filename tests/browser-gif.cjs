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
    const apiPaths = [];
    const gifRequests = [];
    const artworkRequests = [];
    const scanRequests = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.startsWith('/api/')) apiPaths.push(url.pathname);
    });

    // Every hardware operation is mocked from the start. A local preview must not
    // reach any of these routes, even in the background.
    await page.route('**/api/upload-gif', async (route) => {
      const payload = route.request().postDataJSON();
      gifRequests.push(payload);
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          kind: 'gif',
          message: payload.mode === 'preview' ? 'GIF sent. The panel is looping it without saving.' : `GIF sent and saved to slot ${payload.slot}.`,
          mode: payload.mode,
          slot: payload.mode === 'preview' ? 101 : payload.slot,
          panelType: '0x83',
          width: payload.width,
          height: payload.height,
          frames: 840,
          durationMs: 84000,
          animated: true,
          loop: 0,
        }),
      });
    });
    await page.route('**/api/upload', async (route) => {
      artworkRequests.push(route.request().postDataJSON());
      await route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false,"error":"wrong endpoint"}' });
    });
    await page.route('**/api/scan', async (route) => {
      scanRequests.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, panels: [{ address: '11:22:33:44:55:66', name: 'LED_BLE_Test', size: '64x16', rssi: -42 }] }),
      });
    });

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#panel-preset').options.length > 30);
    await page.waitForFunction(() => document.querySelector('#gif-asset-select').options.length === 6);

    const assetNames = await page.locator('#gif-asset-select option').evaluateAll((options) => options.map((option) => option.value));
    assert.deepEqual(assetNames.slice(1), ['2027-center.gif', '2027-left.gif', '2027-right.gif', '2027-wall.gif', '2027.gif']);
    assert.ok((await page.textContent('#gif-asset-select')).includes('840f'));
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);
    assert.equal(await page.locator('#gif-upload-dialog').evaluate((dialog) => dialog.open), false);

    const hardwareCount = () => gifRequests.length + artworkRequests.length + scanRequests.length;

    async function waitForPreview(name, width, height) {
      await page.waitForFunction((expected) => {
        const preview = document.querySelector('#gif-dialog');
        const upload = document.querySelector('#gif-upload-dialog');
        return preview.open && !upload.open && document.querySelector('#gif-dialog-file-name').textContent === expected;
      }, name);
      await page.waitForFunction(() => {
        const image = document.querySelector('#gif-preview-image');
        const viewport = document.querySelector('#gif-preview-viewport');
        return image.complete && image.naturalWidth > 0 && viewport.style.width.endsWith('px') && viewport.style.height.endsWith('px');
      });
      const dimensions = await page.locator('#gif-preview-image').evaluate((image) => [image.naturalWidth, image.naturalHeight]);
      assert.deepEqual(dimensions, [width, height]);
      const ratio = await page.locator('#gif-preview-viewport').evaluate((viewport) => {
        const bounds = viewport.getBoundingClientRect();
        return bounds.width / bounds.height;
      });
      assert.ok(Math.abs(ratio - width / height) < 0.02, `${name}: preview ratio ${ratio}, expected ${width / height}`);
      assert.equal(await page.locator('#gif-upload-dialog').isVisible(), false);
      assert.equal(await page.locator('#gif-dimension-warning').isVisible(), false);
      assert.equal(await page.textContent('#gif-preview-target'), 'P1 · LOCAL');
      assert.ok((await page.textContent('#gif-preview-badge')).includes('not uploaded'));
      assert.ok((await page.textContent('#status-message')).toLowerCase().includes('no panel contacted'));
    }

    async function waitForUpload(name) {
      await page.waitForFunction((expected) => {
        const preview = document.querySelector('#gif-dialog');
        const upload = document.querySelector('#gif-upload-dialog');
        return upload.open && !preview.open && document.querySelector('#gif-upload-file-name').textContent === expected;
      }, name);
      await page.waitForFunction(() => document.querySelector('#gif-target-panel').options.length > 0);
      assert.equal(await page.locator('#gif-dialog').isVisible(), false);
      assert.equal(await page.locator('#gif-upload-dialog').isVisible(), true);
    }

    async function closePreview() {
      await page.click('#cancel-gif');
      await page.waitForFunction(() => !document.querySelector('#gif-dialog').open);
    }

    async function closeUpload() {
      await page.click('#cancel-gif-upload');
      await page.waitForFunction(() => !document.querySelector('#gif-upload-dialog').open);
    }

    await page.click('[data-wall-action="add-bottom"]');
    await page.click('[data-wall-action="add-bottom"]');
    assert.equal((await page.textContent('#wall-grid-size')).replace(/\s/g, ''), '1×3');
    assert.equal(hardwareCount(), 0);

    // Asset selection assigns only to the selected local panel: no physical target
    // options, connection fields, hardware validation, or hardware request are needed.
    await page.selectOption('#gif-asset-select', '2027-left.gif');
    await waitForPreview('2027-left.gif', 64, 16);
    assert.equal(await page.locator('#gif-target-panel option').count(), 0);
    assert.equal(await page.locator('#gif-dialog form').count(), 0);
    assert.equal(await page.locator('#gif-dialog input, #gif-dialog select').count(), 0);
    assert.equal(hardwareCount(), 0);
    const allowedPreviewApis = new Set(['/api/panels', '/api/gifs', '/api/gif-asset']);
    assert.ok(apiPaths.every((path) => allowedPreviewApis.has(path)), JSON.stringify(apiPaths));
    const previewApiPaths = [...new Set(apiPaths)];
    assert.ok((await page.getAttribute('#gif-preview-image', 'src')).startsWith('data:image/gif;base64,'));

    // Even a synthetic submit while only the preview is open cannot upload.
    await page.locator('#gif-form').evaluate((form) => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await page.waitForTimeout(80);
    assert.equal(hardwareCount(), 0);

    const firstFrame = await page.locator('#gif-preview-image').screenshot();
    await page.waitForTimeout(450);
    const secondFrame = await page.locator('#gif-preview-image').screenshot();
    assert.equal(firstFrame.equals(secondFrame), false, 'GIF preview should animate locally');
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-local-preview.png', fullPage: true });
    await closePreview();

    // A wall-sized master uses its own aspect ratio and has no hardware warning
    // until the user explicitly enters the physical-upload flow.
    await page.selectOption('#gif-asset-select', '2027.gif');
    await waitForPreview('2027.gif', 64, 48);
    assert.equal(hardwareCount(), 0);
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-master-preview.png', fullPage: true });
    await page.click('#open-gif-upload-button');
    await waitForUpload('2027.gif');
    assert.equal(await page.locator('#gif-target-panel option').count(), 3);
    assert.equal(await page.locator('#gif-dimension-warning').isVisible(), true);
    assert.ok((await page.textContent('#gif-dimension-warning')).includes('64 × 48'));
    assert.ok((await page.textContent('#gif-dimension-warning')).includes('64 × 16'));
    assert.equal(await page.locator('#confirm-gif').isDisabled(), true);
    assert.equal(hardwareCount(), 0, 'Opening upload configuration must not contact hardware');
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-upload-mismatch.png', fullPage: true });
    await closeUpload();
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);

    // The two current-file sidebar actions are intentionally different.
    await page.click('#reopen-gif-button');
    await waitForPreview('2027.gif', 64, 48);
    await closePreview();
    await page.click('#upload-gif-button');
    await waitForUpload('2027.gif');
    assert.equal(await page.locator('#gif-dimension-warning').isVisible(), true);
    await closeUpload();

    await page.selectOption('#gif-asset-select', '2027-wall.gif');
    await waitForPreview('2027-wall.gif', 192, 16);
    assert.equal(hardwareCount(), 0);
    await closePreview();

    // Configure per-panel connections only after explicitly opening Upload.
    await page.selectOption('#gif-asset-select', '2027-center.gif');
    await waitForPreview('2027-center.gif', 64, 16);
    assert.equal(hardwareCount(), 0);
    await page.click('#open-gif-upload-button');
    await waitForUpload('2027-center.gif');
    assert.equal(await page.inputValue('#gif-target-panel'), '0');
    await page.fill('#gif-ble-address', '00:00:00:00:00:01');
    await page.selectOption('#gif-target-panel', '1');
    assert.equal(await page.inputValue('#gif-ble-address'), '');
    await page.fill('#gif-ble-address', '00:00:00:00:00:02');
    await page.selectOption('#gif-target-panel', '0');
    assert.equal(await page.inputValue('#gif-ble-address'), '00:00:00:00:00:01');
    await page.selectOption('#gif-target-panel', '1');
    assert.equal(await page.inputValue('#gif-ble-address'), '00:00:00:00:00:02');
    assert.equal(await page.textContent('#gif-preview-badge'), 'Assigned to P1 · not uploaded');
    assert.equal(hardwareCount(), 0, 'Target and connection configuration must not upload');

    await page.click('#confirm-gif');
    await page.waitForFunction(() => {
      const feedback = document.querySelector('#gif-upload-feedback');
      return feedback.classList.contains('success') && feedback.textContent.includes('840 frames');
    });
    assert.equal(gifRequests.length, 1);
    assert.equal(artworkRequests.length, 0);
    assert.equal(scanRequests.length, 0);
    const previewRequest = gifRequests[0];
    assert.equal(previewRequest.address, '00:00:00:00:00:02');
    assert.equal(previewRequest.width, 64);
    assert.equal(previewRequest.height, 16);
    assert.equal(previewRequest.panelType, 0x83);
    assert.equal(previewRequest.mode, 'preview');
    assert.equal(previewRequest.slot, null);
    assert.ok(previewRequest.gif.startsWith('data:image/gif;base64,'));
    const previewBytes = Buffer.from(previewRequest.gif.split(',')[1], 'base64');
    const originalBytes = fs.readFileSync(`${ASSET_DIR}/2027-center.gif`);
    assert.equal(previewBytes.equals(originalBytes), true, 'GIF upload must preserve the original bytes');
    assert.ok((await page.textContent('#status-message')).includes('P2'));
    assert.ok((await page.textContent('#status-message')).includes('Not saved'));

    await page.selectOption('#gif-mode', 'save');
    await page.fill('#gif-slot-number', '7');
    await page.click('#confirm-gif');
    await page.waitForFunction(() => document.querySelector('#status-message').textContent.includes('Slot 7'));
    assert.equal(gifRequests.length, 2);
    assert.equal(gifRequests[1].mode, 'save');
    assert.equal(gifRequests[1].slot, 7);

    await page.fill('#gif-slot-number', '101');
    await page.click('#confirm-gif');
    await page.waitForFunction(() => document.querySelector('#gif-upload-feedback').textContent.includes('reserved preview slot'));
    assert.equal(gifRequests.length, 2);
    await page.selectOption('#gif-mode', 'preview');

    await page.click('#gif-scan-button');
    await page.waitForFunction(() => document.querySelector('#gif-scan-results').options.length === 2);
    assert.equal(scanRequests.length, 1);
    await page.selectOption('#gif-scan-results', '11:22:33:44:55:66');
    assert.equal(await page.inputValue('#gif-ble-address'), '11:22:33:44:55:66');
    await page.selectOption('#gif-target-panel', '0');
    assert.equal(await page.inputValue('#gif-ble-address'), '00:00:00:00:00:01');
    await page.selectOption('#gif-target-panel', '1');
    assert.equal(await page.inputValue('#gif-ble-address'), '11:22:33:44:55:66');
    await closeUpload();
    assert.equal(await page.locator('#gif-dialog').evaluate((dialog) => dialog.open), false);

    // Native file selection also opens only the local dialog and assigns just
    // the selected panel; it never inherits a connection or upload action.
    const beforeNativePreview = hardwareCount();
    await page.setInputFiles('#gif-file-input', `${ASSET_DIR}/2027-right.gif`);
    await waitForPreview('2027-right.gif', 64, 16);
    assert.equal(hardwareCount(), beforeNativePreview);
    assert.equal(await page.locator('#gif-current-file').isVisible(), true);
    assert.ok((await page.textContent('#gif-current-meta')).includes('64 × 16'));
    assert.equal(await page.textContent('#gif-current-name'), '2027-right.gif');
    await closePreview();
    await page.click('#reopen-gif-button');
    await waitForPreview('2027-right.gif', 64, 16);
    assert.equal(hardwareCount(), beforeNativePreview);
    await closePreview();

    // Mobile sizing must follow the master GIF (4:3), not the 64:16 panel (4:1).
    await page.selectOption('#gif-asset-select', '2027.gif');
    await waitForPreview('2027.gif', 64, 48);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const mobile = await page.evaluate(() => {
      const dialog = document.querySelector('#gif-dialog').getBoundingClientRect();
      const preview = document.querySelector('#gif-preview-viewport').getBoundingClientRect();
      return {
        body: document.body.scrollWidth,
        viewport: innerWidth,
        dialogWidth: dialog.width,
        previewRatio: preview.width / preview.height,
        scrollTop: document.querySelector('#gif-dialog-body').scrollTop,
        uploadOpen: document.querySelector('#gif-upload-dialog').open,
      };
    });
    assert.ok(mobile.body <= mobile.viewport, JSON.stringify(mobile));
    assert.ok(mobile.dialogWidth <= 390);
    assert.ok(Math.abs(mobile.previewRatio - 4 / 3) < 0.02, JSON.stringify(mobile));
    assert.equal(mobile.scrollTop, 0);
    assert.equal(mobile.uploadOpen, false);
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-mobile.png', fullPage: true });

    const beforeMobileUpload = hardwareCount();
    await page.click('#open-gif-upload-button');
    await waitForUpload('2027.gif');
    const mobileUpload = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      viewport: innerWidth,
      dialogWidth: document.querySelector('#gif-upload-dialog').getBoundingClientRect().width,
    }));
    assert.ok(mobileUpload.body <= mobileUpload.viewport, JSON.stringify(mobileUpload));
    assert.ok(mobileUpload.dialogWidth <= 390);
    assert.equal(await page.locator('#gif-dimension-warning').isVisible(), true);
    assert.equal(hardwareCount(), beforeMobileUpload);
    await closeUpload();

    assert.deepEqual(errors, []);
    console.log(JSON.stringify({
      result: 'all separated GIF preview/upload checks passed',
      assets: assetNames.slice(1),
      previewApiPaths,
      animatedPreview: true,
      localPreview: 'selected-panel assignment only; no connection, hardware dimension check, or hardware request',
      masterPreviews: { '2027.gif': [64, 48], '2027-wall.gif': [192, 16] },
      explicitUpload: 'verified',
      targetConnections: 'verified',
      dimensionMismatch: 'blocked only in upload dialog',
      originalBytesPreserved: true,
      uploadedBytes: previewBytes.length,
      gifRequests: gifRequests.length,
      artworkRequests: artworkRequests.length,
      scanRequests: scanRequests.length,
      mobile,
      mobileUpload,
      errors,
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
