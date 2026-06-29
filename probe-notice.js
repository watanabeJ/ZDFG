const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/notice', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  await page.locator('button, a, .ant-btn').filter({ hasText: '发布通知' }).first().click({ force: true });
  await page.waitForTimeout(2500);

  const data = await page.evaluate(() => {
    const modal = document.querySelector('.ant-modal-wrap');
    const drawer = document.querySelector('.ant-drawer-content');
    const route = location.hash;
    return {
      hash: route,
      hasModal: !!modal,
      modalTitle: modal?.querySelector('.ant-modal-title')?.textContent?.trim() || null,
      modalBody: modal?.querySelector('.ant-modal-body')?.innerText?.slice(0, 1500) || null,
      modalWidth: modal ? getComputedStyle(modal).width : null,
      hasDrawer: !!drawer,
      drawerTitle: drawer?.querySelector('.ant-drawer-title')?.textContent?.trim() || null,
      drawerBody: drawer?.querySelector('.ant-drawer-body')?.innerText?.slice(0, 1500) || null,
      pageText: document.querySelector('.content-view, main, .app-main')?.innerText?.slice(0, 800) || '',
    };
  });
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
