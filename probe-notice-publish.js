const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/notice', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  const beforeHash = await page.evaluate(() => location.hash);
  const btn = page.locator('button').filter({ hasText: /^发布通知$/ });
  await btn.first().scrollIntoViewIfNeeded();
  await btn.first().click({ force: true, timeout: 15000 });
  await page.waitForTimeout(3000);

  const data = await page.evaluate(() => {
    const modal = document.querySelector('.ant-modal-wrap:not([style*="display: none"])');
    const drawer = document.querySelector('.ant-drawer-open');
    const main = document.querySelector('.pageContent, .content-view, main');
    const labels = Array.from(document.querySelectorAll('.ant-form-item-label label, .ant-form-item-label')).map(el => el.textContent.trim()).filter(Boolean);
    const inputs = Array.from(document.querySelectorAll('input, textarea, .ant-select')).map(el => ({
      tag: el.tagName,
      placeholder: el.placeholder || el.getAttribute('placeholder'),
      type: el.type,
      class: el.className?.slice?.(0, 80),
    }));
    return {
      hash: location.hash,
      beforeHash: null,
      hasModal: !!modal,
      modalTitle: modal?.querySelector('.ant-modal-title')?.textContent?.trim() || null,
      modalBody: modal?.querySelector('.ant-modal-body')?.innerText?.slice(0, 2000) || null,
      hasDrawer: !!drawer,
      drawerTitle: drawer?.querySelector('.ant-drawer-title')?.textContent?.trim() || null,
      drawerBody: drawer?.querySelector('.ant-drawer-body')?.innerText?.slice(0, 2000) || null,
      mainText: main?.innerText?.slice(0, 2500) || '',
      labels: labels.slice(0, 30),
      inputCount: inputs.length,
      breadcrumbs: document.querySelector('.breadcrumb, [class*="breadcrumb"]')?.innerText || '',
    };
  });
  data.beforeHash = beforeHash;
  console.log(JSON.stringify(data, null, 2));
  await browser.close();
})();
