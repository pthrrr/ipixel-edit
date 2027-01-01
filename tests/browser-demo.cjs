const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE_URL = process.env.IPIXEL_TEST_URL || 'http://127.0.0.1:8765/';
const DEMO = [
  { panel: 0, position: 'Top', name: '2027-top.gif' },
  { panel: 1, position: 'Center', name: '2027-center.gif' },
  { panel: 2, position: 'Bottom', name: '2027-bottom.gif' },
];

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
    const errors = [];
    const hardwareRequests = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    for (const endpoint of ['upload', 'upload-gif', 'scan']) {
      await page.route(`**/api/${endpoint}`, async (route) => {
        hardwareRequests.push(endpoint);
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ ok: false, error: 'Hardware is mocked in the bundled-demo suite' }),
        });
      });
    }

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#panel-preset').options.length > 30);
    await page.waitForFunction(() => document.querySelector('#gif-asset-select').options.length === 6);
    const assetNames = await page.locator('#gif-asset-select option').evaluateAll((options) => options.map((option) => option.value));
    assert.deepEqual(assetNames.slice(1), [
      '2027-bottom.gif', '2027-center.gif', '2027-top.gif', '2027-wall.gif', '2027.gif',
    ]);

    await page.click('[data-wall-action="add-bottom"]');
    await page.click('[data-wall-action="add-bottom"]');
    await page.waitForFunction(() => document.querySelectorAll('.gif-assignment').length === 3);
    assert.equal((await page.textContent('#wall-grid-size')).replace(/\s/g, ''), '1×3');

    for (const demo of DEMO) {
      await page.locator(`[data-gif-panel="${demo.panel}"]`).click();
      assert.equal(await page.textContent('#gif-selected-panel'), `P${demo.panel + 1}`);
      await page.selectOption('#gif-asset-select', demo.name);
      await page.waitForFunction(({ panel, name }) => {
        const dialog = document.querySelector('#gif-dialog');
        const image = document.querySelector('#gif-preview-image');
        return dialog.open
          && document.querySelector('#gif-dialog-title').textContent === `GIF for P${panel}`
          && document.querySelector('#gif-dialog-file-name').textContent === name
          && image.complete && image.naturalWidth === 64 && image.naturalHeight === 16;
      }, { panel: demo.panel + 1, name: demo.name });
      assert.equal(await page.textContent('#gif-preview-target'), `P${demo.panel + 1} · LOCAL`);
      await page.click('#cancel-gif');
      await page.waitForFunction(() => !document.querySelector('#gif-dialog').open);
    }

    const assignmentNames = () => page.locator('.gif-assignment-name').allTextContents();
    assert.deepEqual(await assignmentNames(), DEMO.map((demo) => demo.name));
    assert.equal(await page.textContent('#gif-assignment-count'), '3 / 3 loaded');
    assert.equal(hardwareRequests.length, 0);

    await page.locator('[data-gif-panel="0"]').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: '/tmp/ipixel-editor-gif-wall-editor.png', fullPage: true });

    await page.click('#start-gif-preview-header-button');
    await page.waitForFunction(() => document.body.classList.contains('gif-playing'));
    await page.waitForFunction(() => {
      const parts = document.querySelector('#panel-canvas').dataset.gifFrames?.split(',');
      return parts && parts.length === 3
        && parts.every((part) => /^\d+$/.test(part))
        && parts.every((part) => part === parts[0]);
    });
    const firstFrames = await page.getAttribute('#panel-canvas', 'data-gif-frames');
    const firstIndex = Number(firstFrames.split(',')[0]);
    await page.waitForFunction((previous) => {
      const parts = document.querySelector('#panel-canvas').dataset.gifFrames?.split(',');
      return parts && parts.length === 3 && parts.every((part) => part === parts[0])
        && Number(parts[0]) > previous;
    }, firstIndex);
    const laterFrames = await page.getAttribute('#panel-canvas', 'data-gif-frames');
    // Capture the bright 2027/fireworks peak rather than the dark opening starfield.
    await page.waitForFunction(() => {
      const parts = document.querySelector('#panel-canvas').dataset.gifFrames?.split(',');
      return parts && parts.length === 3 && parts.every((part) => part === parts[0])
        && Number(parts[0]) >= 73 && Number(parts[0]) <= 75;
    });
    const captureFrames = await page.getAttribute('#panel-canvas', 'data-gif-frames');
    await page.screenshot({ path: '/tmp/ipixel-editor-new-year-demo-playing.png', fullPage: true });
    await page.click('#stop-preview-button');
    await page.waitForFunction(() => !document.body.classList.contains('previewing'));
    assert.deepEqual(await assignmentNames(), DEMO.map((demo) => demo.name));
    assert.equal(hardwareRequests.length, 0);
    assert.deepEqual(errors, []);

    console.log(JSON.stringify({
      result: 'bundled vertical New Year demo checks passed',
      layout: '1×3',
      mapping: DEMO,
      firstFrames,
      laterFrames,
      captureFrames,
      hardwareRequests: hardwareRequests.length,
      errors,
    }, null, 2));
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
