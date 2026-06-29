const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'org-tree-ref.json');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  async function dismissTip() {
    await page.evaluate(() => {
      document.querySelectorAll('button').forEach(b => {
        if ((b.textContent || '').includes('知道了')) b.click();
      });
    });
    await page.waitForTimeout(300);
  }

  async function scrapeTopModal() {
    return page.evaluate(() => {
      const modals = Array.from(document.querySelectorAll('.ant-modal-wrap:not([style*="display: none"])'));
      const modal = modals[modals.length - 1];
      if (!modal) return null;
      const title = modal.querySelector('.ant-modal-title')?.textContent?.trim() || '';
      const search = modal.querySelector('input')?.getAttribute('placeholder') || '';
      const rect = modal.getBoundingClientRect();
      const treeNodes = Array.from(modal.querySelectorAll('.ant-tree-treenode')).map(node => {
        const titleEl = node.querySelector('.ant-tree-title');
        const checkbox = !!node.querySelector('.ant-tree-checkbox');
        const switcher = node.querySelector('.ant-tree-switcher');
        const expanded = switcher?.classList.contains('ant-tree-switcher_open');
        const indent = (node.getAttribute('class') || '').match(/indent-level-(\d+)/);
        const selectAll = Array.from(node.querySelectorAll('a, span, button')).some(el => el.textContent.trim() === '全选');
        return {
          text: titleEl?.textContent?.trim() || '',
          checkbox,
          expanded,
          level: indent ? parseInt(indent[1], 10) : 0,
          selectAll,
        };
      });
      const selectAllLinks = Array.from(modal.querySelectorAll('a, button, span'))
        .filter(el => el.textContent.trim() === '全选')
        .map(el => ({ parent: el.parentElement?.textContent?.trim().slice(0, 40) }));
      return { title, search, width: rect.width, height: rect.height, treeNodes, selectAllLinks, text: modal.innerText.slice(0, 4000) };
    });
  }

  async function expandAllInModal() {
    await page.evaluate(async () => {
      const modal = Array.from(document.querySelectorAll('.ant-modal-wrap')).pop();
      if (!modal) return;
      for (let round = 0; round < 8; round++) {
        const closed = modal.querySelectorAll('.ant-tree-switcher_close, .ant-tree-switcher:not(.ant-tree-switcher_open):not(.ant-tree-switcher-noop)');
        if (!closed.length) break;
        closed[0].click();
        await new Promise(r => setTimeout(r, 200));
      }
    });
    await page.waitForTimeout(500);
  }

  const results = {};

  // 1. Notice publish -> 按部门 -> dept picker
  await page.goto(BASE + '#/notice', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTip();
  await page.evaluate(() => {
    Array.from(document.querySelectorAll('button, .ant-btn')).find(el => (el.textContent || '').includes('发布通知'))?.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    Array.from(document.querySelectorAll('.ant-radio-wrapper, label')).find(el => (el.textContent || '').includes('按部门'))?.click();
  });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    const formItems = Array.from(document.querySelectorAll('.ant-form-item'));
    const deptItem = formItems.find(item => (item.textContent || '').includes('选择部门'));
    const inp = deptItem?.querySelector('input[readonly], .ant-input-affix-wrapper input, .ant-select');
    if (inp) inp.click();
  });
  await page.waitForTimeout(1200);
  await expandAllInModal();
  results.noticeDeptPicker = await scrapeTopModal();

  // 2. Declaration -> 新建 -> 申报部门
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(300);
  await page.goto(BASE + '#/declaration', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTip();
  await page.evaluate(() => {
    Array.from(document.querySelectorAll('a, button')).find(el => (el.textContent || '').trim() === '新建')?.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const formItems = Array.from(document.querySelectorAll('.ant-form-item'));
    const deptItem = formItems.find(item => (item.textContent || '').includes('申报部门'));
    const inp = deptItem?.querySelector('input[readonly]');
    if (inp) inp.click();
  });
  await page.waitForTimeout(1200);
  await expandAllInModal();
  results.declarationDeptPicker = await scrapeTopModal();

  // 3. unitDeclaration -> 新建
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(300);
  await page.goto(BASE + '#/unitDeclaration', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTip();
  await page.evaluate(() => {
    Array.from(document.querySelectorAll('a, button')).find(el => (el.textContent || '').trim() === '新建')?.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const formItems = Array.from(document.querySelectorAll('.ant-form-item'));
    const deptItem = formItems.find(item => (item.textContent || '').includes('申报部门'));
    const inp = deptItem?.querySelector('input[readonly]');
    if (inp) inp.click();
  });
  await page.waitForTimeout(1200);
  await expandAllInModal();
  results.unitDeclarationDeptPicker = await scrapeTopModal();

  fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
  console.log('written', OUT);
  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})();
