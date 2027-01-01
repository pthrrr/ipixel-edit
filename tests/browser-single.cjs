const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE_URL = process.env.IPIXEL_TEST_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(() => {
    window.__lastExport = null;
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, ...args) {
      if (type === 'image/png' && !this.id) {
        const data = this.getContext('2d').getImageData(0, 0, this.width, this.height).data;
        window.__lastExport = { width: this.width, height: this.height, data: Array.from(data) };
      }
      return original.call(this, callback, type, ...args);
    };
  });
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('#panel-preset').options.length > 30);

  async function exportArtwork(path) {
    await page.evaluate(() => { window.__lastExport = null; });
    const downloadPromise = page.waitForEvent('download');
    await page.click('#export-button');
    const download = await downloadPromise;
    if (path) await download.saveAs(path);
    await page.waitForFunction(() => window.__lastExport !== null);
    return page.evaluate(() => window.__lastExport);
  }

  function pixel(image, x, y) {
    const offset = (y * image.width + x) * 4;
    return Array.from(image.data.slice(offset, offset + 4));
  }

  async function point(x, y) {
    return page.evaluate(({ x, y }) => {
      const canvas = document.querySelector('#panel-canvas');
      const rect = canvas.getBoundingClientRect();
      const width = Number(document.querySelector('#panel-width').value);
      const height = Number(document.querySelector('#panel-height').value);
      return {
        x: rect.left + (x + 0.5) * rect.width / width,
        y: rect.top + (y + 0.5) * rect.height / height,
      };
    }, { x, y });
  }

  async function drag(x0, y0, x1, y1) {
    const start = await point(x0, y0);
    const end = await point(x1, y1);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 16 });
    await page.mouse.up();
  }

  async function clickCell(x, y, options = {}) {
    const p = await point(x, y);
    await page.mouse.click(p.x, p.y, options);
  }

  let image = await exportArtwork();
  assert.equal(image.width, 64);
  assert.equal(image.height, 16);
  assert.deepEqual(pixel(image, 0, 0), [0, 0, 0, 255]);

  await drag(2, 2, 10, 2);
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 2, 2), [199, 244, 100, 255]);
  assert.deepEqual(pixel(image, 6, 2), [199, 244, 100, 255]);
  assert.deepEqual(pixel(image, 10, 2), [199, 244, 100, 255]);
  assert.deepEqual(pixel(image, 5, 3), [0, 0, 0, 255]);

  await clickCell(5, 2, { button: 'right' });
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 5, 2), [0, 0, 0, 255]);
  await page.click('#undo-button');
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 5, 2), [199, 244, 100, 255]);
  await page.click('#redo-button');
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 5, 2), [0, 0, 0, 255]);
  await page.click('#undo-button');

  await page.click('[data-color="#FF5A5F"]');
  await page.click('[data-tool="line"]');
  await drag(2, 12, 20, 12);
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 2, 12), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 11, 12), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 20, 12), [255, 90, 95, 255]);

  await page.click('[data-color="#7587FF"]');
  await page.click('[data-tool="rectangle"]');
  await drag(25, 3, 35, 12);
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 25, 3), [117, 135, 255, 255]);
  assert.deepEqual(pixel(image, 35, 12), [117, 135, 255, 255]);
  assert.deepEqual(pixel(image, 30, 7), [0, 0, 0, 255]);

  await page.click('[data-color="#FFE066"]');
  await page.click('[data-tool="fill"]');
  await clickCell(30, 7);
  image = await exportArtwork('/tmp/ipixel-editor-artwork.png');
  assert.deepEqual(pixel(image, 30, 7), [255, 224, 102, 255]);
  assert.deepEqual(pixel(image, 25, 7), [117, 135, 255, 255]);
  assert.deepEqual(pixel(image, 40, 7), [0, 0, 0, 255]);
  await page.screenshot({ path: '/tmp/ipixel-editor-drawn.png', fullPage: true });

  await page.click('#clear-button');
  image = await exportArtwork();
  assert.ok(image.data.every((value, index) => index % 4 === 3 ? value === 255 : value === 0));
  await page.click('#undo-button');
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 30, 7), [255, 224, 102, 255]);

  await page.click('#preview-button');
  assert.equal(await page.locator('body').evaluate((body) => body.classList.contains('previewing')), true);
  assert.equal(await page.locator('.tool-rail').isVisible(), false);
  await page.screenshot({ path: '/tmp/ipixel-editor-preview.png', fullPage: true });
  await drag(0, 0, 4, 4);
  await page.click('#preview-button');
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 0, 0), [0, 0, 0, 255]);

  await page.selectOption('#panel-preset', '130:32:16');
  image = await exportArtwork();
  assert.equal(image.width, 32);
  assert.equal(image.height, 16);
  assert.deepEqual(pixel(image, 2, 2), [199, 244, 100, 255]);
  await page.click('#undo-button');
  image = await exportArtwork();
  assert.equal(image.width, 64);
  assert.deepEqual(pixel(image, 30, 7), [255, 224, 102, 255]);

  const uploadRequests = [];
  await page.route('**/api/upload', async (route) => {
    const payload = route.request().postDataJSON();
    uploadRequests.push(payload);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        ok: true,
        message: payload.mode === 'preview' ? 'Preview sent without saving.' : `Saved to slot ${payload.slot}.`,
        mode: payload.mode,
        slot: payload.mode === 'preview' ? 101 : payload.slot,
        panelType: '0x83',
        width: payload.width,
        height: payload.height,
      }),
    });
  });
  await page.click('#send-button');
  assert.equal(await page.locator('#upload-dialog').evaluate((dialog) => dialog.open), true);
  await page.fill('#ble-address', 'AA:BB:CC:DD:EE:FF');
  await page.screenshot({ path: '/tmp/ipixel-editor-dialog.png', fullPage: true });
  assert.equal(uploadRequests.length, 0, 'opening the dialog must not send artwork');
  await page.click('#confirm-upload');
  await page.waitForFunction(() => document.querySelector('#upload-feedback').classList.contains('success'));
  assert.equal(uploadRequests.length, 1);
  assert.equal(uploadRequests[0].mode, 'preview');
  assert.equal(uploadRequests[0].panelType, 0x83);
  assert.ok(uploadRequests[0].image.startsWith('data:image/png;base64,'));

  await page.locator('input[name="destination"][value="save"]').check({ force: true });
  await page.fill('#slot-number', '7');
  await page.click('#confirm-upload');
  await page.waitForFunction(() => document.querySelector('#upload-feedback').textContent.includes('slot 7'));
  assert.equal(uploadRequests.length, 2);
  assert.equal(uploadRequests[1].mode, 'save');
  assert.equal(uploadRequests[1].slot, 7);

  await page.fill('#slot-number', '101');
  await page.click('#confirm-upload');
  await page.waitForFunction(() => document.querySelector('#upload-feedback').textContent.includes('reserved preview slot'));
  assert.equal(uploadRequests.length, 2, 'reserved slot must be rejected in the browser');
  await page.click('#cancel-upload');

  await page.route('**/api/scan', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, panels: [{ address: '11:22:33:44:55:66', name: 'LED_BLE_Test', size: '64x16', rssi: -42 }] }),
    });
  });
  await page.click('#send-button');
  assert.equal(await page.locator('input[name="destination"][value="preview"]').isChecked(), true, 'reopening must reset to non-saving preview');
  assert.equal(await page.locator('#slot-field').isVisible(), false);
  await page.click('#scan-button');
  await page.waitForFunction(() => document.querySelector('#scan-results').options.length === 2);
  await page.selectOption('#scan-results', '11:22:33:44:55:66');
  assert.equal(await page.inputValue('#ble-address'), '11:22:33:44:55:66');
  await page.click('#cancel-upload');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  const mobile = await page.evaluate(() => ({
    bodyWidth: document.body.scrollWidth,
    viewport: window.innerWidth,
    toolbarWidth: document.querySelector('.tool-rail').scrollWidth,
  }));
  assert.ok(mobile.bodyWidth <= mobile.viewport, `mobile body overflows: ${JSON.stringify(mobile)}`);
  await page.screenshot({ path: '/tmp/ipixel-editor-mobile.png', fullPage: true });
  await page.click('#send-button');
  await page.screenshot({ path: '/tmp/ipixel-editor-mobile-dialog.png', fullPage: true });
  const dialogBox = await page.locator('#upload-dialog').boundingBox();
  assert.ok(dialogBox.width <= 390);
  await page.click('#cancel-upload');

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    result: 'all interaction checks passed',
    uploadRequests: uploadRequests.map((request) => ({ mode: request.mode, slot: request.slot, width: request.width, height: request.height })),
    mobile,
    errors,
  }, null, 2));
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
