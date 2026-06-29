const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  async function probe(route, clickFn) {
    await page.goto('http://47.109.51.69:8121/' + route, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(2500);
    await page.evaluate(clickFn);
    await page.waitForTimeout(2500);
    return page.evaluate(() => {
      const m = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => getComputedStyle(w).display !== 'none');
      if (!m) return { hasModal: false };
      return {
        hasModal: true,
        title: m.querySelector('.ant-modal-title')?.textContent?.trim(),
        width: m.querySelector('.ant-modal')?.style?.width,
        body: m.querySelector('.ant-modal-body')?.innerText?.slice(0, 3000),
        labels: Array.from(m.querySelectorAll('.ant-form-item-label')).map(l => l.textContent.trim()).filter(Boolean),
        footer: m.querySelector('.ant-modal-footer')?.textContent?.replace(/\s+/g, ' ').trim(),
      };
    });
  }

  const results = {};

  results.instAdd = await probe('#/institutional', () => {
    const el = Array.from(document.querySelectorAll('a, button')).find(e => (e.textContent||'').includes('新增制度'));
    el?.click();
  });

  results.instEdit = await probe('#/institutional', () => {
    const tr = document.querySelector('tbody tr');
    const el = tr && Array.from(tr.querySelectorAll('a')).find(e => e.textContent.trim() === '修改');
    el?.click();
  });

  results.flowAdd = await probe('#/flow', () => {
    const el = Array.from(document.querySelectorAll('a, button')).find(e => (e.textContent||'').trim() === '+新增' || (e.textContent||'').includes('新增'));
    el?.click();
  });

  results.capabilityEdit = await probe('#/capability', () => {
    const tr = document.querySelector('tbody tr');
    const el = tr && Array.from(tr.querySelectorAll('a')).find(e => e.textContent.trim() === '修改');
    el?.click();
  });

  results.capabilityAddBoard = await probe('#/capability', () => {
    const el = Array.from(document.querySelectorAll('a, button')).find(e => (e.textContent||'').trim() === '新增业务板块');
    el?.click();
  });

  results.review = await probe('#/flowAnalysisSubmissionReview', () => {
    const el = document.querySelector('a.action-link, a') && Array.from(document.querySelectorAll('a')).find(e => e.textContent.trim() === '审查');
    el?.click();
  });

  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
