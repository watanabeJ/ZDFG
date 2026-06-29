const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const file = 'file:///' + path.join(__dirname, '../pages/opinions.html').replace(/\\/g, '/');
  await page.goto(file);
  await page.waitForTimeout(800);
  await page.click('a[data-action=fill-opinion]');
  await page.waitForTimeout(500);
  const modal = page.locator('.app-modal-wrap.is-modal-opinion-fill');
  const checks = {
    title: (await modal.locator('.app-modal-hd').textContent() || '').trim(),
    deptPicker: await modal.locator('[data-picker-kind=opinion-dept]').count(),
    reporterPicker: await modal.locator('[data-picker-kind=opinion-reporter]').count(),
    affixFields: await modal.locator('.opinion-affix-wrap').count(),
    adviceAffix: await modal.locator('.opinion-advice-row .opinion-affix-wrap').count(),
    plusBtn: await modal.locator('.opinion-advice-add').count(),
    descRows: await modal.locator('.opinion-desc-table tr').count(),
    footerCancel: (await modal.locator('.app-modal-ft button').first().textContent() || '').trim(),
    footerSubmit: (await modal.locator('.app-modal-ft button.btn-primary').textContent() || '').trim(),
  };
  await page.click('[data-picker-kind=opinion-dept]');
  await page.waitForTimeout(600);
  checks.orgTreeSub = await page.locator('#appModalSub').count();
  checks.orgTreePanel = await page.locator('#appModalSub .org-picker-tree-panel, #appModalSub .org-tree-panel').count();
  checks.subVisible = await page.locator('#appModalSub:not([hidden])').count();
  console.log(JSON.stringify(checks, null, 2));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
