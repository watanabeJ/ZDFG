const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';

async function dismissTip(page) {
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach((b) => {
      if ((b.textContent || '').includes('知道了')) b.click();
    });
  });
  await page.waitForTimeout(300);
}

async function probeRuleOther(page) {
  await page.goto(BASE + '#/rule', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTip(page);
  const addBtn = page.locator('button, a, span').filter({ hasText: /^\+新增细则$/ }).first();
  if (await addBtn.count()) await addBtn.click();
  await page.waitForTimeout(1500);
  const otherCheck = page.locator('.ant-modal .ant-checkbox-wrapper, .ant-modal label').filter({ hasText: '其它' }).first();
  if (await otherCheck.count()) await otherCheck.click();
  await page.waitForTimeout(1500);
  const modals = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.ant-modal-wrap:not([style*="display: none"]) .ant-modal')).map((m) => {
      const title = m.querySelector('.ant-modal-title')?.textContent?.trim() || '';
      const labels = Array.from(m.querySelectorAll('.ant-form-item-label label')).map((l) => ({
        text: l.textContent?.trim().replace(/\s+/g, ' '),
        required: l.classList.contains('ant-form-item-required'),
      }));
      return { title, labels };
    });
  });
  return { page: 'rule', modals };
}

async function probeInstOther(page) {
  await page.goto(BASE + '#/institutional', { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForTimeout(2000);
  await dismissTip(page);
  const addBtn = page.locator('button, a, span').filter({ hasText: /^\+新增制度$/ }).first();
  if (await addBtn.count()) await addBtn.click();
  await page.waitForTimeout(1500);
  const otherCheck = page.locator('.ant-modal .ant-checkbox-wrapper, .ant-modal label').filter({ hasText: '其它' }).first();
  if (await otherCheck.count()) await otherCheck.click();
  await page.waitForTimeout(1500);
  const modals = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.ant-modal-wrap:not([style*="display: none"]) .ant-modal')).map((m) => {
      const title = m.querySelector('.ant-modal-title')?.textContent?.trim() || '';
      const labels = Array.from(m.querySelectorAll('.ant-form-item-label label')).map((l) => ({
        text: l.textContent?.trim().replace(/\s+/g, ' '),
        required: l.classList.contains('ant-form-item-required'),
      }));
      return { title, labels };
    });
  });
  return { page: 'institutional', modals };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const out = {
    rule: await probeRuleOther(page).catch((e) => ({ error: String(e) })),
    institutional: await probeInstOther(page).catch((e) => ({ error: String(e) })),
  };
  const outPath = path.join(__dirname, '..', 'ui-ref', 'rule-inst-other-probe.json');
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2), 'utf8');
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
})();
