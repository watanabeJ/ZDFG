const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const apiData = [];
  page.on('response', async (res) => {
    const url = res.url();
    if (!/sc|capability|biz|resource|tree|classify/i.test(url)) return;
    try {
      const ct = res.headers()['content-type'] || '';
      if (!ct.includes('json')) return;
      const json = await res.json();
      apiData.push({ url, json });
    } catch (_) {}
  });

  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.locator('a, .action-link, span').filter({ hasText: /^修改$/ }).first().click({ force: true });
  await page.waitForTimeout(2500);

  const item = page.locator('.ant-modal-body .ant-form-item').filter({ hasText: '业务能力类别' }).first();
  await item.locator('.ant-select-selector').click({ force: true });
  await page.waitForTimeout(1500);

  for (let round = 0; round < 200; round++) {
    const count = await page.locator('.ant-select-tree-switcher_close').count();
    if (!count) break;
    await page.locator('.ant-select-tree-switcher_close').first().click({ force: true });
    await page.waitForTimeout(80);
  }

  const allOpts = await page.evaluate(() => {
    const dropdowns = Array.from(document.querySelectorAll('.ant-select-dropdown, .ant-tree-select-dropdown'))
      .filter((el) => getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 0);
    const dropdown = dropdowns[dropdowns.length - 1];
    if (!dropdown) return [];
    return Array.from(dropdown.querySelectorAll('.ant-select-tree-title, .ant-tree-title'))
      .map((el) => el.textContent.trim())
      .filter(Boolean);
  });

  const out = {
    topLevel: allOpts.filter((o) => /^\d+\./.test(o) && !/^\d+\.\d/.test(o)),
    allCount: allOpts.length,
    allOptions: allOpts,
    apiData,
  };
  const outPath = path.join(__dirname, '..', 'ui-ref', 'institutional-biz-resource-options.json');
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
  console.log('saved', outPath);
  console.log('topLevel', out.topLevel.length, out.topLevel);
  console.log('allCount', out.allCount);
  console.log('api hits', apiData.length, apiData.map((a) => a.url));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
