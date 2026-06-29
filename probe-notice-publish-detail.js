const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/notice', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === '发布通知');
    btn?.click();
  });
  await page.waitForTimeout(2000);

  async function bodyText() {
    return page.evaluate(() => document.querySelector('.ant-modal-body')?.innerText || '');
  }

  console.log('DEFAULT:\n', await bodyText());

  await page.evaluate(() => {
    const labels = Array.from(document.querySelectorAll('.ant-modal-body label, .ant-modal-body .ant-radio-wrapper, .ant-modal-body span'));
    const dept = labels.find(l => l.textContent.trim() === '按部门');
    dept?.click();
  });
  await page.waitForTimeout(1500);
  console.log('\n按部门:\n', await bodyText());

  await page.evaluate(() => {
    const labels = Array.from(document.querySelectorAll('.ant-modal-body label, .ant-modal-body .ant-radio-wrapper, .ant-modal-body span'));
    const user = labels.find(l => l.textContent.trim() === '指定用户');
    user?.click();
  });
  await page.waitForTimeout(1500);
  console.log('\n指定用户:\n', await bodyText());

  const html = await page.evaluate(() => document.querySelector('.ant-modal-body')?.innerHTML?.slice(0, 4000));
  console.log('\nHTML snippet:\n', html);
  await browser.close();
})();
