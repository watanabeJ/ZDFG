const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  async function dismissTips() {
    await page.evaluate(() => {
      document.querySelectorAll('button').forEach(b => {
        if ((b.textContent||'').includes('知道了') || (b.textContent||'').includes('不再提醒')) b.click();
      });
    });
    await page.waitForTimeout(500);
  }

  async function probe(route, clickFn) {
    await page.goto('http://47.109.51.69:8121/' + route, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(2000);
    await dismissTips();
    await page.waitForTimeout(500);
    const clickResult = await page.evaluate(clickFn);
    await page.waitForTimeout(3000);
    const modal = await page.evaluate(() => {
      const m = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => {
        const s = getComputedStyle(w);
        return s.display !== 'none' && s.visibility !== 'hidden';
      });
      if (!m) return { hasModal: false };
      return {
        hasModal: true,
        title: m.querySelector('.ant-modal-title')?.textContent?.trim(),
        width: m.querySelector('.ant-modal')?.style?.width,
        body: m.querySelector('.ant-modal-body')?.innerText?.slice(0, 3500),
        labels: Array.from(m.querySelectorAll('.ant-form-item-label')).map(l => l.textContent.trim()).filter(Boolean),
        footer: m.querySelector('.ant-modal-footer')?.textContent?.replace(/\s+/g, ' ').trim(),
      };
    });
    return { clickResult, modal };
  }

  const results = {};

  results.instAdd = await probe('#/institutional', () => {
    const links = Array.from(document.querySelectorAll('.bar-main a, .bar-main-left a, .action-link, button, a'));
    const el = links.find(e => /新增制度/.test(e.textContent||''));
    if (!el) return { error: 'no btn', texts: links.map(e=>e.textContent.trim()).filter(Boolean).slice(0,15) };
    el.click();
    return { clicked: el.textContent.trim() };
  });

  results.instEdit = await probe('#/institutional', () => {
    const tr = document.querySelector('tbody tr');
    if (!tr) return { error: 'no row' };
    const el = Array.from(tr.querySelectorAll('a')).find(e => e.textContent.trim() === '修改');
    if (!el) return { error: 'no edit' };
    el.click();
    return { ok: true };
  });

  results.declDetail = await probe('#/declaration', () => {
    // add a row first via 新建 if empty
    const empty = document.querySelector('.empty-state, tbody tr td[colspan]');
    if (empty) {
      const add = Array.from(document.querySelectorAll('a,button')).find(e => /新建/.test(e.textContent||''));
      add?.click();
      return { action: 'clicked new instead' };
    }
    const el = Array.from(document.querySelectorAll('a')).find(e => e.textContent.trim() === '详情');
    el?.click();
    return { ok: !!el };
  });

  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
