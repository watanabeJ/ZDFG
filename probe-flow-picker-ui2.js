const { chromium } = require('playwright');

const BASE = 'http://47.109.51.69:8121';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(BASE + '#/unitDeclaration', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => { if ((b.textContent || '').includes('知道了')) b.click(); });
    Array.from(document.querySelectorAll('a, button')).find(el => (el.textContent || '').trim() === '修订')?.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    Array.from(document.querySelectorAll('.ant-form-item')).find(item => (item.textContent || '').includes('旧流程名称'))?.querySelector('input[readonly]')?.click();
  });
  await page.waitForTimeout(2000);

  const data = await page.evaluate(() => {
    const wrap = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => (w.textContent || '').includes('选择流程'));
    const toolbarRight = wrap?.querySelector('.ant-flex-justify-space-between > div:last-child, .ant-flex-justify-space-between');
    const buttons = Array.from(wrap?.querySelectorAll('button.ant-btn, a.ant-btn') || []).map(b => b.textContent.trim());
    const links = Array.from(wrap?.querySelectorAll('a') || []).filter(a => (a.textContent || '').length < 10).map(a => a.textContent.trim());
    const row = wrap?.querySelector('tbody tr:not(.ant-table-measure-row)');
    const cells = row ? Array.from(row.querySelectorAll('td')).map((td, i) => ({
      i,
      text: td.textContent.trim().slice(0, 50),
      html: td.innerHTML.slice(0, 200),
    })) : [];
    const table = wrap?.querySelector('.ant-table');
    const tableBorder = table ? getComputedStyle(table).border : '';
    const card = wrap?.querySelector('.ant-card');
    return {
      toolbarRightText: toolbarRight?.textContent?.trim(),
      buttons,
      links,
      cells,
      hasTableBorder: !!wrap?.querySelector('.ant-table-bordered'),
      cardBodyPadding: card ? getComputedStyle(card.querySelector('.ant-card-body')).padding : '',
      modalFooter: wrap?.querySelector('.ant-modal-footer')?.innerHTML || 'NONE',
    };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
