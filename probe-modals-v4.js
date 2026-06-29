const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  async function go(route) {
    await page.goto('http://47.109.51.69:8121/' + route, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(2000);
    await page.evaluate(() => document.querySelectorAll('button').forEach(b => { if ((b.textContent||'').includes('知道了')) b.click(); }));
    await page.waitForTimeout(400);
  }

  async function modal() {
    await page.waitForTimeout(2500);
    return page.evaluate(() => {
      const m = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => getComputedStyle(w).display !== 'none');
      if (!m) return null;
      return {
        title: m.querySelector('.ant-modal-title')?.textContent?.trim(),
        width: m.querySelector('.ant-modal')?.style?.width,
        body: m.querySelector('.ant-modal-body')?.innerText?.slice(0, 3500),
        labels: Array.from(m.querySelectorAll('.ant-form-item-label')).map(l => l.textContent.trim()).filter(Boolean),
        footer: m.querySelector('.ant-modal-footer')?.textContent?.replace(/\s+/g,' ').trim(),
      };
    });
  }

  const out = {};

  await go('#/capability');
  out.capEdit = await page.evaluate(() => {
    const links = Array.from(document.querySelectorAll('tbody a, .data-table a'));
    const el = links.find(a => a.textContent.trim() === '修改');
    if (!el) return { error: links.map(a=>a.textContent.trim()) };
    el.click();
    return { ok: true };
  });
  out.capEditModal = await modal();

  await go('#/deptMain');
  out.deptEdit = await page.evaluate(() => {
    const trs = Array.from(document.querySelectorAll('tbody tr'));
    const tr = trs.find(r => Array.from(r.querySelectorAll('a')).some(a => a.textContent.trim() === '修改'));
    const el = tr && Array.from(tr.querySelectorAll('a')).find(a => a.textContent.trim() === '修改');
    if (!el) return { error: 'no row', rows: trs.length };
    el.click();
    return { ok: true };
  });
  out.deptEditModal = await modal();

  await go('#/declaration');
  // create row via 新建 and close, or if has data click detail
  out.decl = await page.evaluate(() => {
    const detail = Array.from(document.querySelectorAll('a')).find(a => a.textContent.trim() === '详情');
    if (detail) { detail.click(); return 'detail'; }
    const add = Array.from(document.querySelectorAll('a,button,span')).find(e => /新建/.test(e.textContent||''));
    if (add) { add.click(); return 'add'; }
    return 'none';
  });
  out.declModal = await modal();

  await go('#/flowAnalysisSubmissionReview');
  out.reviewPage = await page.evaluate(() => ({
    text: document.querySelector('.pageContent')?.innerText?.slice(0,600),
    links: Array.from(document.querySelectorAll('a')).map(a=>a.textContent.trim()).filter(Boolean),
  }));

  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
