const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto('http://47.109.51.69:8121/#/notice', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(3000);

  const result = await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button, .ant-btn, a'));
    const btn = buttons.find(b => (b.textContent || '').trim() === '发布通知');
    if (!btn) return { error: 'button not found', buttons: buttons.map(b => b.textContent.trim()).filter(t => t.includes('通知')).slice(0, 10) };
    btn.click();
    return { clicked: true, tag: btn.tagName, class: btn.className };
  });
  await page.waitForTimeout(3000);

  const after = await page.evaluate(() => {
    const visibleModal = Array.from(document.querySelectorAll('.ant-modal-wrap')).find(m => m.style.display !== 'none' && getComputedStyle(m).display !== 'none');
    const route = location.hash;
    const form = document.querySelector('.ant-form, form');
    return {
      hash: route,
      modalCount: document.querySelectorAll('.ant-modal-wrap').length,
      visibleModal: !!visibleModal,
      modalTitle: visibleModal?.querySelector('.ant-modal-title')?.textContent?.trim(),
      modalBody: visibleModal?.querySelector('.ant-modal-body')?.innerText?.slice(0, 2000),
      modalWidth: visibleModal?.querySelector('.ant-modal')?.style?.width,
      pageLabels: Array.from(document.querySelectorAll('.ant-form-item-label')).map(l => l.textContent.trim()),
      fullPage: document.body.innerText.includes('发布通知') ? document.querySelector('.pageContent')?.innerText?.slice(0, 1500) : null,
    };
  });

  console.log(JSON.stringify({ result, after }, null, 2));
  await browser.close();
})();
