const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'flow-picker-ref-detail.json');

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
    const wraps = Array.from(document.querySelectorAll('.ant-modal-wrap')).filter(w => (w.textContent || '').includes('选择流程'));
    const wrap = wraps[wraps.length - 1];
    const modal = wrap?.querySelector('.ant-modal');
    const mr = modal?.getBoundingClientRect();
    const toolbar = wrap?.querySelector('.ant-modal-body > div > div:first-child, .search-form, [class*="toolbar"]');
    const table = wrap?.querySelector('table');
    const ths = Array.from(wrap?.querySelectorAll('thead th') || []).map(th => {
      const cs = getComputedStyle(th);
      const r = th.getBoundingClientRect();
      return {
        text: th.textContent.trim(),
        bg: cs.backgroundColor,
        color: cs.color,
        fontWeight: cs.fontWeight,
        fontSize: cs.fontSize,
        padding: cs.padding,
        width: r.width,
        height: r.height,
      };
    });
    const firstRow = wrap?.querySelector('tbody tr');
    const tdSample = firstRow ? Array.from(firstRow.querySelectorAll('td')).map(td => {
      const cs = getComputedStyle(td);
      return { text: td.textContent.trim().slice(0, 40), color: cs.color, padding: cs.padding, fontSize: cs.fontSize };
    }) : [];
    const statusTag = wrap?.querySelector('.ant-tag, [class*="tag"]');
    const pagination = wrap?.querySelector('.ant-pagination');
    const pagStyle = pagination ? {
      html: pagination.outerHTML.slice(0, 800),
      text: pagination.innerText,
      ...(() => { const cs = getComputedStyle(pagination); return { display: cs.display, justifyContent: cs.justifyContent }; })(),
    } : null;
    const selectedArea = Array.from(wrap?.querySelectorAll('*') || []).find(el => (el.textContent || '').includes('已选'));
    const filters = Array.from(wrap?.querySelectorAll('.ant-form-item') || []).slice(0, 5).map(item => {
      const label = item.querySelector('label')?.textContent?.trim();
      const input = item.querySelector('input');
      const select = item.querySelector('.ant-select');
      return {
        label,
        inputPlaceholder: input?.placeholder,
        inputWidth: input?.getBoundingClientRect().width,
        selectPlaceholder: select?.querySelector('.ant-select-selection-placeholder, .ant-select-selection-item')?.textContent?.trim(),
        selectWidth: select?.getBoundingClientRect().width,
      };
    });
    const footer = wrap?.querySelector('.ant-modal-footer');
    const title = wrap?.querySelector('.ant-modal-title');
    const body = wrap?.querySelector('.ant-modal-body');
    return {
      modal: { width: mr?.width, height: mr?.height },
      title: { text: title?.textContent?.trim(), fontSize: title ? getComputedStyle(title).fontSize : '' },
      bodyPadding: body ? getComputedStyle(body).padding : '',
      filters,
      selectedText: selectedArea?.textContent?.trim().slice(0, 80),
      selectedHtml: selectedArea?.outerHTML?.slice(0, 400),
      headers: ths,
      tdSample,
      statusTag: statusTag ? { text: statusTag.textContent.trim(), bg: getComputedStyle(statusTag).backgroundColor, color: getComputedStyle(statusTag).color, border: getComputedStyle(statusTag).border } : null,
      pagination: pagStyle,
      footer: footer ? { display: footer.style.display, html: footer.innerHTML.slice(0, 300), text: footer.textContent.trim() } : null,
      bodySnippet: body?.innerHTML?.slice(0, 2000),
    };
  });

  fs.writeFileSync(OUT, JSON.stringify(data, null, 2));
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
