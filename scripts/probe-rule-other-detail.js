const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/rule', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => document.querySelectorAll('button').forEach(b => { if ((b.textContent||'').includes('知道了')) b.click(); }));
  await page.locator('button, a, span').filter({ hasText: /^\+新增细则$/ }).first().click();
  await page.waitForTimeout(1500);
  await page.locator('.ant-modal .ant-checkbox-wrapper, .ant-modal label').filter({ hasText: '其它' }).first().click();
  await page.waitForTimeout(2000);

  const sub = page.locator('.ant-modal-wrap').nth(1);
  const info = await page.evaluate(() => {
    const modals = Array.from(document.querySelectorAll('.ant-modal-wrap')).filter(w => w.style.display !== 'none');
    const subModal = modals[modals.length - 1];
    const m = subModal?.querySelector('.ant-modal');
    const items = Array.from(m?.querySelectorAll('.ant-form-item') || []).map(item => {
      const label = item.querySelector('.ant-form-item-label label')?.textContent?.trim().replace(/\s+/g, ' ');
      const input = item.querySelector('input');
      const sel = item.querySelector('.ant-select-selection-item, .ant-select-selection-placeholder');
      const tree = item.querySelector('.ant-select-selector');
      return {
        label,
        inputValue: input?.value,
        inputMaxlength: input?.getAttribute('maxlength'),
        selectText: sel?.textContent?.trim(),
        placeholder: item.querySelector('.ant-select-selection-placeholder')?.textContent?.trim() || input?.placeholder,
        disabled: input?.disabled || item.querySelector('.ant-select-disabled') !== null,
      };
    });
    return { title: m?.querySelector('.ant-modal-title')?.textContent?.trim(), items };
  });

  // open 其他细则来源信息 dropdown
  const sourceItem = page.locator('.ant-modal-wrap').last().locator('.ant-form-item').filter({ hasText: '其他细则来源信息' });
  await sourceItem.locator('.ant-select').click();
  await page.waitForTimeout(500);
  const sourceOpts = await page.evaluate(() =>
    [...new Set(Array.from(document.querySelectorAll('.ant-select-item-option-content')).map(o => o.textContent.trim()))]
  );
  await page.keyboard.press('Escape');

  const bizRes = page.locator('.ant-modal-wrap').last().locator('.ant-form-item').filter({ hasText: '业务能力类别' });
  await bizRes.locator('.ant-select').click().catch(() => {});
  await page.waitForTimeout(500);
  const bizPlate = page.locator('.ant-modal-wrap').last().locator('.ant-form-item').filter({ hasText: '业务板块' });
  const bizPlateDisabled = await bizPlate.locator('.ant-select').evaluate(el => el.classList.contains('ant-select-disabled')).catch(() => false);

  console.log(JSON.stringify({ info, sourceOpts, bizPlateDisabled }, null, 2));
  await browser.close();
})();
