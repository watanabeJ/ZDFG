const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/greater', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3500);
  const firstName = await page.locator('.ant-table-tbody tr').first().locator('td').nth(0).innerText();
  await page.locator('a, .action-link, span').filter({ hasText: /^作废$/ }).first().click({ force: true });
  await page.waitForTimeout(1500);
  await page.locator('.ant-modal-confirm-btns button').filter({ hasText: '确 定' }).click({ force: true });
  await page.waitForTimeout(3000);
  const row = await page.evaluate((name) => {
    const tr = Array.from(document.querySelectorAll('.ant-table-tbody tr')).find((r) => r.innerText.includes(name.slice(0, 20)));
    if (!tr) return null;
    const cells = Array.from(tr.querySelectorAll('td')).map((td) => td.innerText.trim());
    const actions = tr.innerText.match(/详情|修改|作废/g);
    return { cells, actions };
  }, firstName);
  console.log(JSON.stringify(row, null, 2));
  await browser.close();
})();
