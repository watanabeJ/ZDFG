const { chromium } = require('playwright');

async function dismissTips(page) {
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => {
      if ((b.textContent||'').includes('知道了')) b.click();
    });
  });
  await page.waitForTimeout(400);
}

async function getModal(page) {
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

async function clickText(page, text, inRow) {
  return page.evaluate(({ text, inRow }) => {
    let nodes = Array.from(document.querySelectorAll('a, button, span'));
    if (inRow) {
      const tr = document.querySelector('tbody tr');
      nodes = tr ? Array.from(tr.querySelectorAll('a, button, span')) : [];
    }
    const el = nodes.find(e => (e.textContent||'').trim() === text || (e.textContent||'').replace(/\s/g,'') === text.replace(/\s/g,''));
    if (!el) return { error: text };
    el.click();
    return { ok: text, tag: el.tagName };
  }, { text, inRow });
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const out = {};

  for (const [name, route, click] of [
    ['flowAdd', '#/flow', () => clickText(page, '+新增', false)],
    ['greaterAdd', '#/greater', () => clickText(page, '+ 新增', false)],
    ['ruleAdd', '#/rule', () => clickText(page, '+新增细则', false)],
    ['capEdit', '#/capability', () => clickText(page, '修改', true)],
    ['capBoard', '#/capability', () => clickText(page, '新增业务板块', false)],
    ['deptEdit', '#/deptMain', () => clickText(page, '修改', true)],
    ['review', '#/flowAnalysisSubmissionReview', () => clickText(page, '审查', true)],
  ]) {
    await page.goto('http://47.109.51.69:8121/' + route, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(2000);
    await dismissTips(page);
    out[name] = { click: await click() };
    await page.waitForTimeout(3000);
    out[name].modal = await getModal(page);
  }

  // task with sample - use declaration to understand reject
  await page.goto('http://47.109.51.69:8121/#/task', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTips(page);
  out.taskPage = await page.evaluate(() => document.querySelector('.pageContent')?.innerText?.slice(0,400));

  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
