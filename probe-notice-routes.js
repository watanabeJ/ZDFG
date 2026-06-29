const { chromium } = require('playwright');

const routes = [
  '#/notice/publish', '#/notice/add', '#/notice/create', '#/notice/edit',
  '#/notice/noticePublish', '#/notice/noticeAdd', '#/notice/noticeEdit',
  '#/noticeManage', '#/noticeManage/publish',
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  for (const route of routes) {
    await page.goto('http://47.109.51.69:8121/' + route, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(1500);
    const info = await page.evaluate(() => ({
      hash: location.hash,
      title: document.title,
      text: (document.querySelector('.pageContent, main')?.innerText || '').slice(0, 400),
      labels: Array.from(document.querySelectorAll('.ant-form-item-label')).map(l => l.textContent.trim()).slice(0, 15),
    }));
    if (!info.text.includes('404') && info.text.length > 20) {
      console.log('---', route, '---');
      console.log(JSON.stringify(info, null, 2));
    }
  }
  await browser.close();
})();
