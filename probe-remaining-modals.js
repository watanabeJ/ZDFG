const { chromium } = require('playwright');

const probes = [
  { route: '#/institutional', click: '+新增制度', name: 'institutional-add' },
  { route: '#/institutional', click: '修改', name: 'institutional-edit', row: 0 },
  { route: '#/flow', click: '+新增', name: 'flow-add' },
  { route: '#/rule', click: '+新增细则', name: 'rule-add' },
  { route: '#/greater', click: '+ 新增', name: 'greater-add' },
  { route: '#/capability', click: '修改', name: 'capability-edit', row: 0 },
  { route: '#/capability', click: '新增', name: 'capability-add', row: 0 },
  { route: '#/deptMain', click: '修改', name: 'deptMain-edit', row: 1 },
  { route: '#/flowAnalysisSubmissionReview', click: '审查', name: 'review', row: 0 },
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const out = {};

  for (const p of probes) {
    try {
      await page.goto('http://47.109.51.69:8121/' + p.route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(2500);
      const clicked = await page.evaluate(({ click, row }) => {
        const links = Array.from(document.querySelectorAll('a, button, .ant-btn, .action-link'));
        let candidates = links.filter(el => (el.textContent || '').trim() === click || (el.textContent || '').replace(/\s/g,'') === click.replace(/\s/g,''));
        if (row != null) {
          const trs = Array.from(document.querySelectorAll('tbody tr'));
          const tr = trs[row];
          if (tr) candidates = Array.from(tr.querySelectorAll('a, button')).filter(el => (el.textContent||'').includes(click.replace('+','').trim()) || (el.textContent||'').trim() === click);
        }
        const btn = candidates[0];
        if (!btn) return { error: 'not found', sample: links.map(l=>l.textContent.trim()).filter(t=>t).slice(0,20) };
        btn.click();
        return { ok: true };
      }, p);
      await page.waitForTimeout(2500);
      const modal = await page.evaluate(() => {
        const m = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => w.style.display !== 'none');
        if (!m) return { hasModal: false, page: document.querySelector('.pageContent')?.innerText?.slice(0,500) };
        return {
          hasModal: true,
          title: m.querySelector('.ant-modal-title')?.textContent?.trim(),
          width: m.querySelector('.ant-modal')?.style?.width,
          body: m.querySelector('.ant-modal-body')?.innerText?.slice(0, 2500),
          labels: Array.from(m.querySelectorAll('.ant-form-item-label')).map(l => l.textContent.trim()).filter(Boolean),
          footer: m.querySelector('.ant-modal-footer')?.textContent?.trim(),
        };
      });
      out[p.name] = { clicked, modal };
    } catch (e) {
      out[p.name] = { error: e.message };
    }
  }
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
