const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE_URL = process.env.IPIXEL_TEST_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.addInitScript(() => {
    window.__lastExport = null;
    window.__tileCanvases = [];
    const originalBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (callback, type, ...args) {
      if (type === 'image/png' && !this.id) {
        const data = this.getContext('2d').getImageData(0, 0, this.width, this.height).data;
        window.__lastExport = { width: this.width, height: this.height, data: Array.from(data) };
      }
      return originalBlob.call(this, callback, type, ...args);
    };
    const originalDataUrl = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (type, ...args) {
      if (type === 'image/png' && this.width === 64 && this.height === 16) {
        const data = this.getContext('2d').getImageData(0, 0, this.width, this.height).data;
        window.__tileCanvases.push({ width: this.width, height: this.height, data: Array.from(data) });
      }
      return originalDataUrl.call(this, type, ...args);
    };
  });

  async function load() {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#panel-preset').options.length > 30);
  }

  async function exportArtwork() {
    await page.evaluate(() => { window.__lastExport = null; });
    const downloadPromise = page.waitForEvent('download');
    await page.click('#export-button');
    await downloadPromise;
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
      const [columns, rows] = document.querySelector('#wall-grid-size').textContent.split('×').map((value) => Number(value.trim()));
      const panelWidth = Number(document.querySelector('#panel-width').value);
      const panelHeight = Number(document.querySelector('#panel-height').value);
      const width = panelWidth * columns;
      const height = panelHeight * rows;
      const gapX = columns > 1 ? 3 : 0;
      const gapY = rows > 1 ? 3 : 0;
      const cellWidth = (rect.width - gapX * (columns - 1)) / width;
      const cellHeight = (rect.height - gapY * (rows - 1)) / height;
      const column = Math.floor(x / panelWidth);
      const row = Math.floor(y / panelHeight);
      const localX = x % panelWidth;
      const localY = y % panelHeight;
      return {
        x: rect.left + column * panelWidth * cellWidth + column * gapX + (localX + 0.5) * cellWidth,
        y: rect.top + row * panelHeight * cellHeight + row * gapY + (localY + 0.5) * cellHeight,
      };
    }, { x, y });
  }

  async function clickCell(x, y) {
    const p = await point(x, y);
    await page.mouse.click(p.x, p.y);
  }

  async function drag(x0, y0, x1, y1) {
    const start = await point(x0, y0);
    const end = await point(x1, y1);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 20 });
    await page.mouse.up();
  }

  async function color(value) {
    await page.click(`[data-color="${value}"]`);
  }

  async function layout(columns, rows, width, height) {
    assert.equal((await page.textContent('#wall-grid-size')).replace(/\s/g, ''), `${columns}×${rows}`);
    const image = await exportArtwork();
    assert.equal(image.width, width);
    assert.equal(image.height, height);
    return image;
  }

  async function assign(index, address) {
    await page.locator('.connection-panel-button').nth(index).click();
    await page.fill('#ble-address', address);
  }

  await load();
  await color('#FF5A5F');
  await clickCell(1, 1);

  await page.click('[data-wall-action="add-right"]');
  let image = await layout(2, 1, 128, 16);
  assert.deepEqual(pixel(image, 1, 1), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 64, 1), [0, 0, 0, 255]);
  await page.click('#undo-button');
  await layout(1, 1, 64, 16);
  await page.click('#redo-button');
  await layout(2, 1, 128, 16);
  await page.click('[data-wall-action="remove-right"]');
  image = await layout(1, 1, 64, 16);
  assert.deepEqual(pixel(image, 1, 1), [255, 90, 95, 255]);

  await page.click('[data-wall-action="add-left"]');
  image = await layout(2, 1, 128, 16);
  assert.deepEqual(pixel(image, 65, 1), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 1, 1), [0, 0, 0, 255]);
  await page.click('[data-wall-action="remove-left"]');
  image = await layout(1, 1, 64, 16);
  assert.deepEqual(pixel(image, 1, 1), [255, 90, 95, 255]);

  await page.click('[data-wall-action="add-bottom"]');
  image = await layout(1, 2, 64, 32);
  assert.deepEqual(pixel(image, 1, 1), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 1, 16), [0, 0, 0, 255]);
  await page.click('[data-wall-action="remove-bottom"]');
  await layout(1, 1, 64, 16);

  await page.click('[data-wall-action="add-top"]');
  image = await layout(1, 2, 64, 32);
  assert.deepEqual(pixel(image, 1, 17), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 1, 1), [0, 0, 0, 255]);
  await page.click('[data-wall-action="remove-top"]');
  image = await layout(1, 1, 64, 16);
  assert.deepEqual(pixel(image, 1, 1), [255, 90, 95, 255]);

  await page.click('#clear-button');
  await page.click('[data-wall-action="add-right"]');
  await page.click('[data-wall-action="add-bottom"]');
  await layout(2, 2, 128, 32);
  await page.click('[data-tool="pencil"]');
  await color('#FF5A5F');
  await clickCell(2, 2);
  await color('#39D98A');
  await clickCell(66, 2);
  await color('#7587FF');
  await clickCell(2, 18);
  await color('#FFE066');
  await clickCell(66, 18);
  image = await exportArtwork();
  assert.deepEqual(pixel(image, 2, 2), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 66, 2), [57, 217, 138, 255]);
  assert.deepEqual(pixel(image, 2, 18), [117, 135, 255, 255]);
  assert.deepEqual(pixel(image, 66, 18), [255, 224, 102, 255]);

  await color('#F4F7EE');
  await page.click('[data-tool="line"]');
  await drag(60, 5, 68, 5);
  await drag(5, 12, 5, 20);
  image = await exportArtwork();
  for (let x = 60; x <= 68; x += 1) assert.deepEqual(pixel(image, x, 5), [244, 247, 238, 255]);
  for (let y = 12; y <= 20; y += 1) assert.deepEqual(pixel(image, 5, y), [244, 247, 238, 255]);
  await page.evaluate(() => { document.querySelector('#toast').hidden = true; });
  await page.screenshot({ path: '/tmp/ipixel-editor-wall.png', fullPage: true });

  await page.selectOption('#panel-preset', '130:32:16');
  image = await layout(2, 2, 64, 32);
  assert.deepEqual(pixel(image, 2, 2), [255, 90, 95, 255]);
  assert.deepEqual(pixel(image, 34, 2), [57, 217, 138, 255]);
  assert.deepEqual(pixel(image, 2, 18), [117, 135, 255, 255]);
  assert.deepEqual(pixel(image, 34, 18), [255, 224, 102, 255]);
  await page.click('#undo-button');
  await layout(2, 2, 128, 32);

  const uploadRequests = [];
  let failThird = false;
  await page.route('**/api/upload', async (route) => {
    const payload = route.request().postDataJSON();
    const shouldFail = failThird && payload.address === '00:00:00:00:00:03';
    uploadRequests.push(payload);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(shouldFail ? { ok: false, error: 'panel unavailable' } : {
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
  await page.waitForTimeout(80);
  const thumbnailMaximum = await page.evaluate(() => {
    const canvas = document.querySelector('#upload-preview');
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let maximum = 0;
    for (let index = 0; index < data.length; index += 4) {
      maximum = Math.max(maximum, data[index] + data[index + 1] + data[index + 2]);
    }
    return maximum;
  });
  assert.ok(thumbnailMaximum > 200, `wall thumbnail is blank or too dim: ${thumbnailMaximum}`);
  assert.equal(await page.locator('.connection-panel-button').count(), 4);
  assert.equal(await page.textContent('#upload-title'), 'Send to your iPixel wall');
  assert.equal(await page.textContent('#confirm-upload span'), 'Send to 4 panels');
  const addresses = ['00:00:00:00:00:01', '00:00:00:00:00:02', '00:00:00:00:00:03', '00:00:00:00:00:04'];
  for (let index = 0; index < 4; index += 1) await assign(index, addresses[index]);
  await page.evaluate(() => { window.__tileCanvases = []; });
  await page.click('#confirm-upload');
  await page.waitForFunction(() => document.querySelector('#upload-feedback').textContent.includes('All 4 panels'));
  assert.equal(uploadRequests.length, 4);
  assert.deepEqual(uploadRequests.map((request) => request.address), addresses);
  assert.ok(uploadRequests.every((request) => request.width === 64 && request.height === 16 && request.mode === 'preview'));
  const tiles = await page.evaluate(() => window.__tileCanvases);
  assert.equal(tiles.length, 4);
  assert.deepEqual(pixel(tiles[0], 2, 2), [255, 90, 95, 255]);
  assert.deepEqual(pixel(tiles[1], 2, 2), [57, 217, 138, 255]);
  assert.deepEqual(pixel(tiles[2], 2, 2), [117, 135, 255, 255]);
  assert.deepEqual(pixel(tiles[3], 2, 2), [255, 224, 102, 255]);
  await page.screenshot({ path: '/tmp/ipixel-editor-wall-dialog.png', fullPage: true });

  await assign(1, addresses[0]);
  await page.click('#confirm-upload');
  await page.waitForFunction(() => document.querySelector('#upload-feedback').textContent.includes('same connection'));
  assert.equal(uploadRequests.length, 4, 'duplicate connections must be rejected before sending');
  await assign(1, addresses[1]);

  failThird = true;
  await page.click('#confirm-upload');
  await page.waitForFunction(() => document.querySelector('#upload-feedback').textContent.includes('Panel 3 of 4 failed'));
  assert.equal(uploadRequests.length, 7);
  assert.ok((await page.textContent('#upload-feedback')).includes('2 earlier panels were already updated'));
  assert.ok((await page.textContent('#status-message')).includes('2/4'));
  failThird = false;

  await page.locator('input[name="destination"][value="save"]').check({ force: true });
  await page.fill('#slot-number', '7');
  await page.click('#confirm-upload');
  await page.waitForFunction(() => document.querySelector('#upload-feedback').textContent.includes('All 4 panels updated and saved to slot 7'));
  assert.equal(uploadRequests.length, 11);
  assert.ok(uploadRequests.slice(-4).every((request) => request.mode === 'save' && request.slot === 7));
  await page.click('#cancel-upload');

  await page.click('[data-wall-action="add-left"]');
  await layout(3, 2, 192, 32);
  await page.click('#send-button');
  assert.equal(await page.locator('.connection-panel-button').count(), 6);
  assert.equal(await page.inputValue('#ble-address'), '', 'new left panel starts without a connection');
  await page.locator('.connection-panel-button').nth(1).click();
  assert.equal(await page.inputValue('#ble-address'), addresses[0]);
  await page.locator('.connection-panel-button').nth(2).click();
  assert.equal(await page.inputValue('#ble-address'), addresses[1]);
  await page.locator('.connection-panel-button').nth(4).click();
  assert.equal(await page.inputValue('#ble-address'), addresses[2]);
  await page.locator('.connection-panel-button').nth(5).click();
  assert.equal(await page.inputValue('#ble-address'), addresses[3]);
  await page.click('#cancel-upload');
  await page.click('#undo-button');
  await layout(2, 2, 128, 32);
  await page.click('#send-button');
  for (let index = 0; index < 4; index += 1) {
    await page.locator('.connection-panel-button').nth(index).click();
    assert.equal(await page.inputValue('#ble-address'), addresses[index]);
  }

  await page.route('**/api/scan', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, panels: [{ address: '11:22:33:44:55:66', name: 'LED_BLE_Test', size: '64x16', rssi: -42 }] }),
    });
  });
  await page.locator('.connection-panel-button').nth(1).click();
  await page.click('#scan-button');
  await page.waitForFunction(() => document.querySelector('#scan-results').options.length === 2);
  await page.selectOption('#scan-results', '11:22:33:44:55:66');
  assert.equal(await page.inputValue('#ble-address'), '11:22:33:44:55:66');
  await page.locator('.connection-panel-button').nth(0).click();
  assert.equal(await page.inputValue('#ble-address'), addresses[0], 'scan assignment must only change the selected panel');
  await page.click('#cancel-upload');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  const mobile = await page.evaluate(() => ({ body: document.body.scrollWidth, viewport: innerWidth }));
  assert.ok(mobile.body <= mobile.viewport, JSON.stringify(mobile));
  await page.evaluate(() => { document.querySelector('#toast').hidden = true; });
  await page.screenshot({ path: '/tmp/ipixel-editor-wall-mobile.png', fullPage: true });
  await page.click('#send-button');
  assert.equal(await page.locator('.connection-panel-button').count(), 4);
  assert.equal(await page.locator('#upload-dialog .dialog-body').evaluate((body) => body.scrollTop), 0, 'dialog should reopen at the top');
  await page.screenshot({ path: '/tmp/ipixel-editor-wall-mobile-dialog.png', fullPage: true });
  await page.click('#cancel-upload');

  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    result: 'all wall checks passed',
    directions: ['left', 'right', 'top', 'bottom'],
    tileColors: 'verified',
    uploadRequests: uploadRequests.length,
    partialFailure: 'reported correctly',
    connectionMovement: 'verified',
    mobile,
    errors,
  }, null, 2));
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
