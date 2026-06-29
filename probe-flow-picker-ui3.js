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
  await page.waitForTimeout(2500);

  const data = await page.evaluate(() => {
    const wrap = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => (w.textContent || '').includes('选择流程'));
    const selectedBar = Array.from(wrap?.querySelectorAll('*') || []).find(el => {
      const t = el.textContent || '';
      return t.includes('已选') && el.children.length <= 3 && t.length < 30;
    });
    const toolbarBtns = Array.from(wrap?.querySelectorAll('.search-form button, .ant-card button') || []).map(b => b.textContent.trim());
    const rows = Array.from(wrap?.querySelectorAll('tbody tr') || []).slice(0, 2).map(tr => ({
      text: tr.textContent.trim().slice(0, 120),
      html: tr.innerHTML.slice(0, 500),
    }));
    const statusEl = wrap?.querySelector('tbody .ant-tag, tbody span[class*="success"], tbody td:last-child span');
    const pag = wrap?.querySelector('.ant-pagination');
    const pagItems = pag ? Array.from(pag.querySelectorAll('li')).map(li => ({ cls: li.className, text: li.textContent.trim().slice(0, 20) })) : [];
    const hd = wrap?.querySelector('.ant-modal-header');
    const ft = wrap?.querySelector('.ant-modal-footer');
    return {
      selectedBar: { text: selectedBar?.textContent?.trim(), html: selectedBar?.outerHTML?.slice(0, 300) },
      toolbarBtns,
      rows,
      status: statusEl ? { text: statusEl.textContent, html: statusEl.outerHTML.slice(0, 150), color: getComputedStyle(statusEl).color } : null,
      pagItems: pagItems.slice(0, 15),
      header: hd ? getComputedStyle(hd).padding : '',
      footer: ft ? { padding: getComputedStyle(ft).padding, text: ft.textContent.trim() } : null,
      tableWrapper: wrap?.querySelector('.ant-table-wrapper')?.className,
    };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
