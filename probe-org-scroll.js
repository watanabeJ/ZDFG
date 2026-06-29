const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(BASE + '#/declaration', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => { if ((b.textContent || '').includes('知道了')) b.click(); });
    Array.from(document.querySelectorAll('a, button')).find(el => (el.textContent || '').trim() === '新建')?.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    Array.from(document.querySelectorAll('.ant-form-item')).find(item => (item.textContent || '').includes('申报部门'))?.querySelector('input[readonly]')?.click();
  });
  await page.waitForTimeout(1200);

  // Expand all switchers
  for (let i = 0; i < 80; i++) {
    const ok = await page.evaluate(() => {
      const modal = Array.from(document.querySelectorAll('.ant-modal')).pop();
      const sw = modal?.querySelector('.ant-tree-switcher_close, .ant-tree-switcher:not(.ant-tree-switcher_open):not(.ant-tree-switcher-noop)');
      if (!sw) return false;
      sw.click();
      return true;
    });
    if (!ok) break;
    await page.waitForTimeout(60);
  }

  const allTitles = new Set();
  const holder = page.locator('.ant-modal .ant-tree-list-holder');
  for (let scroll = 0; scroll < 40; scroll++) {
    const batch = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('.ant-modal .ant-tree-title')).map(el => {
        const li = el.closest('.ant-tree-treenode');
        const indentUnits = li?.querySelectorAll('.ant-tree-indent-unit')?.length || 0;
        const hasCheckbox = !!li?.querySelector('.ant-tree-checkbox');
        const selectAll = Array.from(li?.querySelectorAll('a, span, button') || []).some(x => x.textContent.trim() === '全选');
        return { title: el.textContent.replace(/\s*全选\s*$/, '').trim(), indent: indentUnits, hasCheckbox, selectAll };
      });
    });
    batch.forEach(b => allTitles.add(JSON.stringify(b)));
    await holder.evaluate(el => { el.scrollTop += 120; });
    await page.waitForTimeout(100);
  }

  const nodes = Array.from(allTitles).map(s => JSON.parse(s));
  const modalMeta = await page.evaluate(() => {
    const modal = Array.from(document.querySelectorAll('.ant-modal')).find(m => (m.querySelector('.ant-modal-title')?.textContent || '').includes('请选择'));
    const r = modal?.getBoundingClientRect();
    return { width: r?.width, height: r?.height, treeHeight: modal?.querySelector('.ant-tree-list-holder')?.style?.maxHeight };
  });

  const out = { modalMeta, nodeCount: nodes.length, nodes };
  fs.writeFileSync(path.join(__dirname, 'ui-ref', 'org-tree-scrolled.json'), JSON.stringify(out, null, 2));
  console.log('nodes:', nodes.length, 'modal:', modalMeta);
  console.log(nodes.slice(0, 30));
  console.log('...');
  console.log(nodes.filter(n => n.title.includes('公司机关') || n.indent === 0).slice(0, 20));
  await browser.close();
})();
