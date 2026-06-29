const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, 'ui-ref', 'zd-search-probe.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/zdSearch', { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach((b) => {
      if ((b.textContent || '').includes('知道了')) b.click();
    });
  });
  await page.waitForTimeout(500);

  const pageData = await page.evaluate(async () => {
    const result = { filters: [], breadcrumb: '', listItemHtml: '', listFields: [] };
    result.breadcrumb = document.querySelector('.breadcrumb')?.innerText?.replace(/\s+/g, ' ').trim() || '';
    const sels = Array.from(document.querySelectorAll('.ant-select')).filter((s) => !s.closest('.ant-pagination'));
    for (let i = 0; i < sels.length; i++) {
      const sel = sels[i];
      let label = '';
      const space = sel.closest('.ant-space');
      if (space) {
        const items = space.querySelectorAll('.ant-space-item');
        items.forEach((item) => {
          if (item.contains(sel)) {
            const prev = item.previousElementSibling;
            if (prev) label = prev.textContent.trim().replace(/[:：]/g, '');
          }
        });
      }
      const placeholder = sel.querySelector('.ant-select-selection-item, .ant-select-selection-placeholder')?.textContent?.trim() || '';
      sel.click();
      await new Promise((r) => setTimeout(r, 400));
      const opts = [...new Set([...document.querySelectorAll('.ant-select-item-option-content')].map((o) => o.textContent.trim()).filter(Boolean))];
      document.body.click();
      await new Promise((r) => setTimeout(r, 250));
      result.filters.push({ idx: i, label, placeholder, options: opts });
    }
    const firstRow = document.querySelector('.content-view .screen-content > div, .reg-list .table-item');
    if (firstRow) {
      result.listItemHtml = firstRow.outerHTML.slice(0, 3000);
      result.listFields = firstRow.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
    }
    result.toolbar = document.querySelector('.screen-header, .head-view')?.innerText?.replace(/\s+/g, ' ').trim();
    return result;
  });

  const modals = {};
  for (const action of ['文档预览', '关联关系', '评价反馈']) {
    try {
      await page.locator(`button:has-text("${action}")`).first().click({ timeout: 8000 });
      await page.waitForTimeout(1200);
      modals[action] = await page.evaluate(() => {
        const wrap = document.querySelector('.ant-modal-wrap:not([style*="display: none"])');
        if (!wrap) return { found: false };
        const root = wrap.querySelector('.ant-modal');
        const body = root?.querySelector('.ant-modal-body');
        return {
          found: true,
          title: root?.querySelector('.ant-modal-title')?.textContent?.trim(),
          width: root?.style?.width,
          bodyText: body?.innerText?.slice(0, 3000) || '',
          footer: root?.querySelector('.ant-modal-footer')?.innerText?.trim() || null,
          labels: [...(body || root).querySelectorAll('label, .ant-form-item-label, .file-title, .detail-label')].map((l) => l.textContent.trim()).filter(Boolean),
        };
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    } catch (e) {
      modals[action] = { error: String(e.message) };
    }
  }

  const out = { pageData, modals, capturedAt: new Date().toISOString() };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  console.log('Wrote', OUT);
  await browser.close();
})();
