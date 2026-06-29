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
  await page.waitForTimeout(1500);

  const data = await page.evaluate(() => {
    const modals = Array.from(document.querySelectorAll('.ant-modal-wrap')).filter(m => (m.textContent || '').includes('选择流程') || (m.textContent || '').includes('流程名称'));
    const modal = modals[modals.length - 1];
    const title = modal?.querySelector('.ant-modal-title')?.textContent?.trim();
    const labels = Array.from(modal?.querySelectorAll('label') || []).map(l => l.textContent.trim());
    const headers = Array.from(modal?.querySelectorAll('thead th') || []).map(th => th.textContent.trim());
    const selectedText = modal?.querySelector('[class*="selected"], .ant-space')?.textContent?.trim();
    const footer = modal?.querySelector('.ant-pagination, .my-footer, [class*="pagination"]')?.innerText?.trim();
    const width = modal?.getBoundingClientRect().width;
    return { title, labels, headers, text: modal?.innerText?.slice(0, 1500), footer, width };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
