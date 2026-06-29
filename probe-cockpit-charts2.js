const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/cockpit', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(6000);
  await page.evaluate(() => document.querySelectorAll('.systemTip button').forEach((b) => b.click()));

  const out = path.join(__dirname, 'ui-ref', 'cockpit-charts');
  fs.mkdirSync(out, { recursive: true });

  async function shot(name) {
    const chart = page.locator('div[_echarts_instance_]').first();
    await chart.screenshot({ path: path.join(out, name + '.png') });
  }

  await shot('00-initial');
  await page.locator('.kpi-item, [class*="kpi"]').filter({ hasText: '分公司（件）' }).first().click();
  await page.waitForTimeout(2000);
  await shot('01-after-branch-kpi');

  await page.locator('.kpi-item, [class*="kpi"]').filter({ hasText: '所属单位（家）' }).first().click();
  await page.waitForTimeout(2000);
  await shot('02-after-unit-kpi');

  await page.locator('.kpi-item, [class*="kpi"]').filter({ hasText: '制度总数（件）' }).first().click();
  await page.waitForTimeout(2000);
  await shot('03-after-total-kpi');

  // click donut chart 1
  const donut = page.locator('div[_echarts_instance_]').nth(1);
  const box = await donut.boundingBox();
  if (box) {
    await page.mouse.click(box.x + box.width * 0.72, box.y + box.height * 0.38);
    await page.waitForTimeout(2000);
    await shot('04-after-donut1');
  }

  await browser.close();
  console.log('saved to', out);
})();
