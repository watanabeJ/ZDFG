const { chromium } = require('playwright');
const PAGES = [
  ['#/greater', 'greater'],
  ['#/institutional', 'institutional'],
  ['#/flow', 'flow'],
  ['#/rule', 'rule'],
];
(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const [route, name] of PAGES) {
    await page.goto('http://47.109.51.69:8121' + route, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(3500);
    const abolish = page.locator('a, .action-link, span, button').filter({ hasText: /^作废$/ });
    if (!(await abolish.count())) {
      console.log(name, 'NO_ABOLISH');
      continue;
    }
    await abolish.first().click({ force: true });
    await page.waitForTimeout(2000);
    const data = await page.evaluate(() => ({
      modalTitle: document.querySelector('.ant-modal-title')?.textContent?.trim(),
      bodyText: document.querySelector('.ant-modal-body')?.innerText?.substring(0, 800),
      width: document.querySelector('.ant-modal-content')
        ? getComputedStyle(document.querySelector('.ant-modal-content')).width
        : null,
      popconfirm: !!document.querySelector('.ant-popconfirm'),
    }));
    console.log(name, JSON.stringify(data));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }
  await browser.close();
})();
