const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'ui-ref', 'select-options-audit.json');

const PAGES = [
  ['#/zdSearch', 'zdSearch'],
  ['#/flowSearch', 'flowSearch'],
  ['#/feedback', 'feedback'],
  ['#/opinions', 'opinions'],
  ['#/declaration', 'declaration'],
  ['#/unitDeclaration', 'unitDeclaration'],
  ['#/task', 'task'],
  ['#/institutional', 'institutional'],
  ['#/capability', 'capability'],
  ['#/greater', 'greater'],
  ['#/flow', 'flow'],
  ['#/rule', 'rule'],
  ['#/deptMain', 'deptMain'],
  ['#/flowAnalysisPublish', 'flowAnalysisPublish'],
  ['#/flowAnalysisHistory', 'flowAnalysisHistory'],
  ['#/flowAnalysisSubmission', 'flowAnalysisSubmission'],
  ['#/flowAnalysisSubmissionReview', 'flowAnalysisSubmissionReview'],
  ['#/notice', 'notice'],
  ['#/myNotice', 'myNotice'],
];

const MODAL_TRIGGERS = {
  declaration: [
    ['+ 新建', 'add', '新建制度计划'],
    ['修订', 'revise', '修订制度计划'],
    ['废止', 'abolish', '废止制度计划'],
  ],
  unitDeclaration: [
    ['+ 新建', 'add', '新增流程计划'],
    ['修订', 'revise', '修订流程计划'],
  ],
  institutional: [
    ['+新增制度', 'add', '详情'],
    ['修改', 'edit', '详情'],
  ],
  greater: [['+ 新增', 'add', '详情'], ['修改', 'edit', '详情']],
  rule: [['+新增细则', 'add', '详情'], ['修改', 'edit', '详情']],
  flow: [['+ 新增', 'add', '详情']],
  opinions: [['新增', 'add', '新增征求意见']],
  notice: [['发布通知', 'publish', '发布通知']],
};

async function getPageSelects(page) {
  return page.evaluate(() => {
    function labelFor(el) {
      var item = el.closest('.ant-form-item, .ant-space, .filter-item, .tool, .title');
      var label = item?.querySelector('label, .ant-form-item-label label, span')?.textContent?.trim() || '';
      if (label.length > 30) label = '';
      var prev = el.previousElementSibling;
      while (prev && !label) {
        if (prev.tagName === 'LABEL' || prev.classList?.contains('ant-form-item-label')) {
          label = prev.textContent.trim();
          break;
        }
        prev = prev.previousElementSibling;
      }
      return label.replace(/[:：]$/, '');
    }

    var results = [];
    document.querySelectorAll('.ant-select').forEach(function (sel, idx) {
      if (sel.closest('.ant-pagination, .ant-table-pagination, .page-size')) return;
      var label = labelFor(sel);
      var placeholder = sel.querySelector('.ant-select-selection-placeholder')?.textContent?.trim()
        || sel.querySelector('.ant-select-selection-item')?.textContent?.trim() || '';
      results.push({ idx, label, placeholder, options: null, source: 'page' });
    });
    return results;
  });
}

async function openSelectAndGetOptions(page, selectIdx) {
  const selects = page.locator('.ant-select');
  const count = await selects.count();
  if (selectIdx >= count) return [];
  const sel = selects.nth(selectIdx);
  try {
    await sel.click({ timeout: 3000 });
    await page.waitForTimeout(400);
    const opts = await page.evaluate(() => {
      var list = document.querySelector('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
      if (!list) list = document.querySelector('.rc-virtual-list');
      if (!list) return [];
      return Array.from(list.querySelectorAll('.ant-select-item-option-content, .ant-select-item'))
        .map(el => el.textContent.trim()).filter(Boolean);
    });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);
    return opts;
  } catch (_) {
    await page.keyboard.press('Escape').catch(() => {});
    return [];
  }
}

async function fillPageSelects(page, pageId) {
  const selects = await getPageSelects(page);
  const filled = [];
  for (let i = 0; i < selects.length; i++) {
    const opts = await openSelectAndGetOptions(page, i);
    filled.push({ ...selects[i], options: opts });
  }
  return filled;
}

async function getModalSelects(page) {
  return page.evaluate(() => {
    var modal = document.querySelector('.ant-modal-content');
    if (!modal) return [];
    return Array.from(modal.querySelectorAll('.ant-select')).map(function (sel, idx) {
      var label = sel.closest('.ant-form-item')?.querySelector('.ant-form-item-label label')?.textContent?.trim()
        || sel.closest('.plan-form-item')?.querySelector('label')?.textContent?.trim() || '';
      label = label.replace(/\*/g, '').trim();
      return {
        idx,
        label,
        placeholder: sel.querySelector('.ant-select-selection-placeholder')?.textContent?.trim() || '',
        options: null,
        source: 'modal',
      };
    });
  });
}

async function openModalSelects(page, modalIdx) {
  const modal = page.locator('.ant-modal-content');
  if (!(await modal.count())) return [];
  const selects = await getModalSelects(page);
  const filled = [];
  for (let i = 0; i < selects.length; i++) {
    const sel = modal.locator('.ant-select').nth(i);
    try {
      await sel.click({ timeout: 3000 });
      await page.waitForTimeout(400);
      const opts = await page.evaluate(() => {
        var list = document.querySelector('.ant-select-dropdown:not(.ant-select-dropdown-hidden)');
        if (!list) return [];
        return Array.from(list.querySelectorAll('.ant-select-item-option-content, .ant-select-item'))
          .map(el => el.textContent.trim()).filter(Boolean);
      });
      await page.keyboard.press('Escape');
      filled.push({ ...selects[i], options: opts });
    } catch (_) {
      await page.keyboard.press('Escape').catch(() => {});
      filled.push({ ...selects[i], options: [] });
    }
  }
  return filled;
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const report = {};

  for (const [route, id] of PAGES) {
    report[id] = { pageSelects: [], modals: {} };
    try {
      await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(3500);
      await page.evaluate(() => {
        document.querySelectorAll('button').forEach((b) => {
          if ((b.textContent || '').includes('知道了')) b.click();
        });
      });
      await page.waitForTimeout(400);
      report[id].pageSelects = await fillPageSelects(page, id);
      console.log(id, 'page selects:', report[id].pageSelects.length);

      const triggers = MODAL_TRIGGERS[id] || [];
      for (const [text, , modalKey] of triggers) {
        await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 });
        await page.waitForTimeout(2500);
        try {
          const btn = page.locator('button, .ant-btn, a, .action-link').filter({ hasText: text }).first();
          if (!(await btn.count())) continue;
          await btn.click({ force: true, timeout: 5000 });
          await page.waitForTimeout(2000);
          const modalSelects = await openModalSelects(page);
          if (modalSelects.length) {
            report[id].modals[modalKey] = modalSelects;
          }
          await page.keyboard.press('Escape');
          await page.waitForTimeout(300);
        } catch (e) {
          report[id].modals[modalKey] = { error: e.message.split('\n')[0] };
          await page.keyboard.press('Escape').catch(() => {});
        }
      }
    } catch (e) {
      report[id].error = e.message;
    }
  }

  fs.writeFileSync(OUT, JSON.stringify(report, null, 2));
  await browser.close();
  console.log('written', OUT);
})();
