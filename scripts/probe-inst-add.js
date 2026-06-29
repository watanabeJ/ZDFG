const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.locator('a, .action-link, span').filter({ hasText: '+新增制度' }).first().click({ force: true });
  await page.waitForTimeout(2000);

  async function getOptionsForLabel(labelText) {
    const item = page.locator('.ant-modal-body .ant-form-item').filter({ hasText: labelText }).first();
    const sel = item.locator('.ant-select').first();
    if ((await sel.count()) === 0) {
      return { label: labelText, type: 'picker', text: await item.innerText() };
    }
    await item.scrollIntoViewIfNeeded();
    await sel.click({ force: true });
    await page.waitForTimeout(1000);
    let opts = await page.locator('.ant-select-dropdown:visible .ant-select-item-option-content').allTextContents();
    if (!opts.length) {
      opts = await page.locator('.ant-select-tree .ant-select-tree-title, .ant-tree-title').allTextContents();
    }
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    return { label: labelText, options: opts };
  }

  for (const label of ['制度性质', '业务能力类别', '业务板块', '公开类型']) {
    console.log(JSON.stringify(await getOptionsForLabel(label)));
  }

  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
