const { chromium } = require('playwright');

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

  for (let i = 0; i < 50; i++) {
    const ok = await page.evaluate(() => {
      const modal = Array.from(document.querySelectorAll('.ant-modal')).pop();
      const sw = modal?.querySelector('.ant-tree-switcher_close, .ant-tree-switcher:not(.ant-tree-switcher_open):not(.ant-tree-switcher-noop)');
      if (!sw) return false;
      sw.click();
      return true;
    });
    if (!ok) break;
    await page.waitForTimeout(80);
  }

  const titles = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.ant-modal .ant-tree-title')).map(el => el.textContent.trim());
  });
  console.log('Total nodes:', titles.length);
  console.log(titles.join('\n'));

  const modalInfo = await page.evaluate(() => {
    const wrap = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(w => (w.textContent || '').includes('西南油气田'));
    const modal = wrap?.querySelector('.ant-modal');
    const r = modal?.getBoundingClientRect();
    return { width: r?.width, height: r?.height, title: wrap?.querySelector('.ant-modal-title')?.textContent?.trim() };
  });
  console.log('Modal:', modalInfo);

  await browser.close();
})();
