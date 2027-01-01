const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE_URL = process.env.IPIXEL_TEST_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const results = [];
  for (const [width, height] of [[320, 740], [390, 844], [768, 1024], [1024, 768], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('#panel-preset').options.length > 30);
    await page.waitForTimeout(100);
    const dimensions = await page.evaluate(() => ({
      body: document.body.scrollWidth,
      viewport: innerWidth,
      toolbar: document.querySelector('.tool-rail').scrollWidth,
      canvasRatio: (() => {
        const rect = document.querySelector('#panel-canvas').getBoundingClientRect();
        return rect.width / rect.height;
      })(),
    }));
    assert.ok(dimensions.body <= width, `${width}px body overflow: ${JSON.stringify(dimensions)}`);
    assert.ok(Math.abs(dimensions.canvasRatio - 4) < 0.02, `${width}px canvas ratio: ${dimensions.canvasRatio}`);
    results.push({ width, ...dimensions });
    if (width === 320) await page.screenshot({ path: '/tmp/ipixel-editor-320.png', fullPage: true });
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    document.querySelector('#panel-width').value = '16';
    document.querySelector('#panel-height').value = '64';
    document.querySelector('#panel-height').dispatchEvent(new Event('change', { bubbles: true }));
  });
  await page.waitForTimeout(150);
  const portrait = await page.evaluate(() => {
    const rect = document.querySelector('#panel-canvas').getBoundingClientRect();
    return { ratio: rect.width / rect.height, body: document.body.scrollWidth, viewport: innerWidth };
  });
  assert.ok(Math.abs(portrait.ratio - 0.25) < 0.02, JSON.stringify(portrait));
  assert.ok(portrait.body <= portrait.viewport);
  await page.click('#send-button');
  const arrowDisplay = await page.evaluate(() => {
    const select = document.querySelector('#scan-results');
    const wrap = select.parentElement;
    return { selectHidden: select.hidden, wrapDisplay: getComputedStyle(wrap).display };
  });
  assert.deepEqual(arrowDisplay, { selectHidden: true, wrapDisplay: 'none' });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ result: 'responsive checks passed', results, portrait, arrowDisplay, errors }, null, 2));
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
