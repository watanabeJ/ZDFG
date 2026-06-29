const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/rule', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach((b) => {
      if ((b.textContent || '').includes('知道了')) b.click();
    });
  });
  await page.waitForTimeout(500);

  await page.locator('a, button, span').filter({ hasText: /^\+新增细则$/ }).first().click({ force: true });
  await page.waitForTimeout(2500);
  const add = await page.evaluate(() => {
    const body = document.querySelector('.ant-modal-body');
    return Array.from(body?.querySelectorAll('.ant-form-item') || []).map((item) => {
      const label = item.querySelector('.ant-form-item-label label')?.textContent?.trim();
      const select = item.querySelector('.ant-select');
      const input = item.querySelector('input:not([type=checkbox])');
      return {
        label,
        selectDisabled: select?.classList.contains('ant-select-disabled'),
        inputDisabled: input?.disabled,
        placeholder: input?.placeholder || '',
      };
    });
  });
  console.log('ADD', JSON.stringify(add, null, 2));

  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);

  await page.locator('.ant-table-tbody tr').first().getByText('修改', { exact: true }).click({ force: true });
  await page.waitForTimeout(2500);
  const edit = await page.evaluate(() => {
    const body = document.querySelector('.ant-modal-body');
    return {
      title: document.querySelector('.ant-modal-title')?.textContent?.trim(),
      items: Array.from(body?.querySelectorAll('.ant-form-item') || []).map((item) => {
        const label = item.querySelector('.ant-form-item-label label')?.textContent?.trim();
        const select = item.querySelector('.ant-select');
        const input = item.querySelector('input:not([type=checkbox])');
        const value = input?.value || item.querySelector('.ant-select-selection-item')?.textContent?.trim() || '';
        return { label, value, selectDisabled: select?.classList.contains('ant-select-disabled'), inputDisabled: input?.disabled };
      }),
    };
  });
  console.log('EDIT', JSON.stringify(edit, null, 2));

  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
