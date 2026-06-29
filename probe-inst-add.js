const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => { if ((b.textContent||'').includes('知道了')) b.click(); });
  });
  await page.waitForTimeout(500);

  const expand = await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button, a')).find(e => (e.textContent||'').trim() === '展开');
    if (btn) { btn.click(); return true; }
    return false;
  });
  await page.waitForTimeout(1000);

  const addClick = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll('a, button, span'));
    const el = all.find(e => /\+?\s*新增制度/.test((e.textContent||'').replace(/\s/g,'')));
    if (!el) {
      return { error: true, bar: document.querySelector('.bar-main, .bar-main-left')?.innerText, allLinks: Array.from(document.querySelectorAll('a')).map(a=>a.textContent.trim()) };
    }
    el.click();
    return { clicked: el.textContent.trim(), tag: el.tagName };
  });
  await page.waitForTimeout(3000);

  const modal = await page.evaluate(() => {
    const m = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => getComputedStyle(w).display !== 'none');
    if (!m) return { hasModal: false };
    return {
      title: m.querySelector('.ant-modal-title')?.textContent?.trim(),
      width: m.querySelector('.ant-modal')?.style?.width,
      body: m.querySelector('.ant-modal-body')?.innerText?.slice(0, 4000),
      labels: Array.from(m.querySelectorAll('.ant-form-item-label')).map(l => l.textContent.trim()).filter(Boolean),
    };
  });

  console.log(JSON.stringify({ expand, addClick, modal }, null, 2));
  await browser.close();
})();
