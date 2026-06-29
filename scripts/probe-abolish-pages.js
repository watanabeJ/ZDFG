const { chromium } = require('playwright');

async function probe(route, name) {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121' + route, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3500);
  const cb = page.locator('.ant-table-tbody input[type="checkbox"]');
  if (await cb.count()) await cb.first().check({ force: true });
  const abolish = page.locator('button, .bar-link, span').filter({ hasText: /^作废$/ });
  if (!(await abolish.count())) { console.log(name, 'NO_BTN'); await browser.close(); return; }
  await abolish.first().click({ force: true });
  await page.waitForTimeout(2000);
  const data = await page.evaluate(() => ({
    title: document.querySelector('.ant-modal-title')?.textContent?.trim(),
    body: document.querySelector('.ant-modal-body')?.innerText?.slice(0, 500),
  }));
  console.log(name, JSON.stringify(data));
  await browser.close();
}

(async () => {
  await probe('#/institutional', 'institutional');
  await probe('#/flow', 'flow');
  await probe('#/rule', 'rule');
})();
