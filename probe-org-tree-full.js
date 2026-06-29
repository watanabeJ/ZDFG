const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  await page.goto(BASE + '#/declaration', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach(b => { if ((b.textContent || '').includes('知道了')) b.click(); });
  });
  await page.evaluate(() => {
    Array.from(document.querySelectorAll('a, button')).find(el => (el.textContent || '').trim() === '新建')?.click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const deptItem = Array.from(document.querySelectorAll('.ant-form-item')).find(item => (item.textContent || '').includes('申报部门'));
    deptItem?.querySelector('input[readonly]')?.click();
  });
  await page.waitForTimeout(1200);

  // expand all tree nodes repeatedly
  for (let i = 0; i < 30; i++) {
    const clicked = await page.evaluate(() => {
      const modal = Array.from(document.querySelectorAll('.ant-modal')).find(m => (m.textContent || '').includes('西南油气田'));
      if (!modal) return false;
      const sw = modal.querySelector('.ant-tree-switcher_close, .ant-tree-switcher:not(.ant-tree-switcher_open):not(.ant-tree-switcher-noop)');
      if (!sw) return false;
      sw.click();
      return true;
    });
    if (!clicked) break;
    await page.waitForTimeout(150);
  }

  const data = await page.evaluate(() => {
    const modal = Array.from(document.querySelectorAll('.ant-modal')).find(m => (m.textContent || '').includes('西南油气田') || (m.querySelector('.ant-modal-title')?.textContent || '').includes('请选择'));
    if (!modal) return { error: 'no modal' };

    function walkTree(ul, depth) {
      if (!ul) return [];
      return Array.from(ul.children).filter(li => li.classList.contains('ant-tree-treenode')).map(li => {
        const title = li.querySelector('.ant-tree-title')?.textContent?.trim() || '';
        const hasCheckbox = !!li.querySelector('.ant-tree-checkbox');
        const checked = !!li.querySelector('.ant-tree-checkbox-checked');
        const switcher = li.querySelector('.ant-tree-switcher');
        const expanded = switcher?.classList.contains('ant-tree-switcher_open');
        const isLeaf = switcher?.classList.contains('ant-tree-switcher-noop');
        const selectAll = Array.from(li.querySelectorAll('a, span')).some(el => el.textContent.trim() === '全选');
        const childUl = li.querySelector(':scope > ul');
        return { title, depth, hasCheckbox, checked, expanded, isLeaf, selectAll, children: walkTree(childUl, depth + 1) };
      });
    }

    const tree = modal.querySelector('.ant-tree');
    const rootUl = tree?.querySelector(':scope > li') ? tree : tree?.querySelector('ul');
    const nodes = walkTree(tree?.querySelector(':scope > li') ? tree : tree?.querySelector('ul'), 0);
    // ant tree structure: ul.ant-tree-list > div > div > ul > li...
    const listHolder = modal.querySelector('.ant-tree-list-holder-inner, .ant-tree-child-tree');
    const allTitles = Array.from(modal.querySelectorAll('.ant-tree-title')).map(el => {
      const li = el.closest('.ant-tree-treenode');
      const switcher = li?.querySelector('.ant-tree-switcher');
      return {
        title: el.textContent.trim(),
        hasCheckbox: !!li?.querySelector('.ant-tree-checkbox'),
        expanded: switcher?.classList.contains('ant-tree-switcher_open'),
        isLeaf: switcher?.classList.contains('ant-tree-switcher-noop'),
        indent: li?.style?.paddingLeft || '',
      };
    });

    const modalWrap = modal.closest('.ant-modal-wrap') || modal;
    const rect = modalWrap.getBoundingClientRect();
    const style = window.getComputedStyle(modalWrap.querySelector('.ant-modal') || modalWrap);

    return {
      title: modal.querySelector('.ant-modal-title')?.textContent?.trim(),
      searchPlaceholder: modal.querySelector('input')?.placeholder || '',
      modalWidth: rect.width,
      modalContentWidth: modal.querySelector('.ant-modal')?.getBoundingClientRect().width,
      bodyPadding: modal.querySelector('.ant-modal-body') ? window.getComputedStyle(modal.querySelector('.ant-modal-body')).padding : '',
      allTitles,
      htmlSnippet: modal.querySelector('.ant-modal-body')?.innerHTML?.slice(0, 3000) || '',
    };
  });

  fs.writeFileSync(path.join(__dirname, 'ui-ref', 'org-tree-full.json'), JSON.stringify(data, null, 2));
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
