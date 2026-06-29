const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(4000);
  await page.locator('a, .action-link, span').filter({ hasText: '+新增制度' }).first().click({ force: true });
  await page.waitForTimeout(2500);

  const bizPlate = page.locator('.ant-modal-body .ant-form-item').filter({ hasText: '业务板块' }).first();
  const bizResource = page.locator('.ant-modal-body .ant-form-item').filter({ hasText: '业务能力类别' }).first();

  const before = await page.evaluate(() => ({
    plateDisabled: document.querySelector('[id*="scId"], [id*="bizPlate"]')?.disabled,
    plateHtml: Array.from(document.querySelectorAll('.ant-modal-body .ant-form-item')).find((el) => el.innerText.includes('业务板块'))?.innerHTML?.slice(0, 1200),
    resourceHtml: Array.from(document.querySelectorAll('.ant-modal-body .ant-form-item')).find((el) => el.innerText.includes('业务能力类别'))?.innerHTML?.slice(0, 800),
  }));
  console.log('BEFORE', JSON.stringify(before, null, 2));

  await bizResource.locator('.ant-select-selector').click({ force: true });
  await page.waitForTimeout(1200);
  const opts1 = await page.locator('.ant-select-tree-title, .ant-tree-title').allTextContents();
  console.log('RESOURCE_OPTS', opts1.slice(0, 20));

  await page.locator('.ant-select-tree-title, .ant-tree-title').filter({ hasText: '8.造价管理' }).first().click({ force: true });
  await page.waitForTimeout(1500);

  const after = await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('.ant-modal-body .ant-form-item'));
    const plate = items.find((el) => el.innerText.includes('业务板块'));
    const resource = items.find((el) => el.innerText.includes('业务能力类别'));
    return {
      plateText: plate?.innerText,
      resourceText: resource?.innerText,
      plateClass: plate?.querySelector('.ant-select')?.className,
      plateDisabled: plate?.querySelector('input')?.disabled,
    };
  });
  console.log('AFTER', JSON.stringify(after, null, 2));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
