const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = 'http://47.109.51.69:8121';
const PAGES_DIR = path.join(__dirname, 'pages');

const ROUTES = [
  ['cockpit', '#/cockpit'],
  ['zdSearch', '#/zdSearch'],
  ['flowSearch', '#/flowSearch'],
  ['feedback', '#/feedback'],
  ['opinions', '#/opinions'],
  ['declaration', '#/declaration'],
  ['unitDeclaration', '#/unitDeclaration'],
  ['task', '#/task'],
  ['institutional', '#/institutional'],
  ['capability', '#/capability'],
  ['greater', '#/greater'],
  ['flow', '#/flow'],
  ['rule', '#/rule'],
  ['deptMain', '#/deptMain'],
  ['flowAnalysisPublish', '#/flowAnalysisPublish'],
  ['flowAnalysisHistory', '#/flowAnalysisHistory'],
  ['flowAnalysisSubmission', '#/flowAnalysisSubmission'],
  ['flowAnalysisSubmissionReview', '#/flowAnalysisSubmissionReview'],
  ['notice', '#/notice'],
  ['myNotice', '#/myNotice'],
  ['questions-answers', '#/questions-answers'],
];

function parseLocalPage(filePath) {
  const html = fs.readFileSync(filePath, 'utf8');
  const labels = [...html.matchAll(/<label>([^<]+)<\/label>/g)].map(m => m[1].trim());
  const buttons = [...html.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)]
    .map(m => m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, '').trim())
    .filter(t => t && t.length < 20 && !/^[•×⌕↺]+$/.test(t));
  const actionLinks = [...html.matchAll(/class="[^"]*\baction-link\b[^"]*"[^>]*>([^<]+)</g)].map(m => m[1].trim());
  const activeBtns = [...html.matchAll(/class="active-btn"[^>]*>[\s\S]*?<span>([^<]+)<\/span>/g)].map(m => m[1].trim());
  const barLinks = [...html.matchAll(/bar-main[^]*?<\/div>/g)].flatMap(block =>
    [...block[0].matchAll(/>([^<]+)</g)].map(m => m[1].trim()).filter(t => t && !/^[\s\n]+$/.test(t))
  );
  const headers = [...html.matchAll(/<thead>[\s\S]*?<\/thead>/g)].flatMap(block =>
    [...block[0].matchAll(/<th[^>]*>([^<]+)</g)].map(m => m[1].trim()).filter(h => h !== '☑' && !/checkbox/i.test(h))
  );
  const selects = [...html.matchAll(/<select class="form-select"[^>]*>([\s\S]*?)<\/select>/g)].map((m, i) => {
    const opts = [...m[1].matchAll(/<option[^>]*>([^<]*)<\/option>/g)].map(o => o[1].trim()).filter(Boolean);
    const label = labels.filter(l => !['查询', '重置'].includes(l))[i] || labels[i] || '';
    return { label: label || `select-${i}`, options: [...new Set(opts)] };
  });
  const tabs = [...html.matchAll(/class="page-tab[^"]*"[^>]*>([^<]+)</g)].map(m => m[1].trim());
  const breadcrumb = (html.match(/class="breadcrumb"[^>]*>([\s\S]*?)<\/div>/) || [])[1]?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || '';
  return { labels, buttons, actionLinks, activeBtns, barLinks, headers, selects, tabs, breadcrumb };
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const issues = [];

  for (const [id, route] of ROUTES) {
    await page.goto(BASE + route, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      document.querySelectorAll('button').forEach(b => { if ((b.textContent || '').includes('知道了')) b.click(); });
    });
    await page.waitForTimeout(400);

    const ref = await page.evaluate(() => {
      function uniq(a) { return [...new Set(a.filter(Boolean))]; }
      const tool = document.querySelector('.title .tool, .pro_table .title');
      const labels = uniq(Array.from(document.querySelectorAll('.title label, .tool label, .filter-item label, .ant-form-item-label label')).map(l => l.textContent.trim().replace(/[:：]$/, '')));
      const buttons = uniq(Array.from(document.querySelectorAll('.title button, .tool button, .bar-main button, .ant-btn')).map(b => b.textContent.trim().replace(/\s+/g, '')).filter(t => t && t.length < 20));
      const actionLinks = uniq(Array.from(document.querySelectorAll('tbody a, .action-link, .ant-table-tbody a')).map(a => a.textContent.trim()).filter(t => t && t.length < 30));
      const barText = document.querySelector('.bar-main, .bar-main-left, .bar-main-right')?.innerText || '';
      const barLinks = uniq(barText.split(/\s+/).filter(t => t.length > 1 && t.length < 20));
      const headers = uniq(Array.from(document.querySelectorAll('.data-table thead th, .ant-table-thead th')).map(th => th.textContent.trim()).filter(h => h && h !== '☑'));
      const tabs = uniq(Array.from(document.querySelectorAll('.page-tab, .ant-tabs-tab, [class*="tab"]')).map(t => t.textContent.trim()).filter(t => t && t.length < 10 && /待办|已办/.test(t) || ['待办', '已办'].includes(t)));
      const breadcrumb = document.querySelector('.breadcrumb, [class*="breadcrumb"]')?.innerText?.replace(/\s+/g, ' ').trim() || '';
      return { labels, buttons, actionLinks, barLinks, headers, tabs, breadcrumb };
    });

  // get select options from reference
    const refSelects = await page.evaluate(async () => {
      const results = [];
      const sels = Array.from(document.querySelectorAll('.ant-select')).filter(s => !s.closest('.ant-pagination, .page-size, .ant-table-pagination'));
      for (let i = 0; i < sels.length; i++) {
        const sel = sels[i];
        let label = '';
        const item = sel.closest('.ant-form-item, .filter-item, .tool');
        if (item) label = item.querySelector('label, .ant-form-item-label')?.textContent?.trim().replace(/[:：]$/, '') || '';
        if (!label) {
          let prev = sel.previousElementSibling;
          while (prev && !label) {
            if (prev.tagName === 'LABEL') label = prev.textContent.trim();
            prev = prev.previousElementSibling;
          }
        }
        sel.click();
        await new Promise(r => setTimeout(r, 400));
        const opts = Array.from(document.querySelectorAll('.ant-select-item-option-content, .rc-select-item-option-content')).map(o => o.textContent.trim()).filter(Boolean);
        const uniq = [...new Set(opts)];
        document.body.click();
        await new Promise(r => setTimeout(r, 200));
        results.push({ label: label || `ant-select-${i}`, options: uniq });
      }
      return results;
    });

    const localPath = path.join(PAGES_DIR, id + '.html');
    if (!fs.existsSync(localPath)) {
      issues.push({ page: id, type: 'missing-local' });
      continue;
    }
    const local = parseLocalPage(localPath);

    function diffList(type, refList, localList) {
      const refSet = new Set(refList);
      const localSet = new Set(localList);
      const missingInLocal = refList.filter(x => !localSet.has(x) && x.length < 40);
      const extraInLocal = localList.filter(x => !refSet.has(x) && x.length < 40);
      if (missingInLocal.length || extraInLocal.length) {
        issues.push({ page: id, type, missingInLocal, extraInLocal, ref: refList, local: localList });
      }
    }

    diffList('buttons', ref.buttons.filter(b => !['知道了', '不再提醒'].includes(b)), [...new Set([...local.buttons, ...(local.activeBtns || []), ...local.actionLinks.filter(a => ['查询', '重置', '发布通知', '全部已读', '详情', '修改', '删除', '作废'].includes(a))])]);
    diffList('table-headers', ref.headers, local.headers);
    diffList('row-actions', ref.actionLinks.filter(a => !['查询', '重置', '1', '2', '3'].includes(a)), local.actionLinks);
    diffList('toolbar', ref.barLinks.filter(b => !ref.actionLinks.includes(b)), local.barLinks);

    // compare selects by label
    for (const rs of refSelects) {
      if (!rs.label || rs.options.length === 0) continue;
      const ls = local.selects.find(s => s.label === rs.label || s.label.includes(rs.label) || rs.label.includes(s.label));
      if (!ls) {
        issues.push({ page: id, type: 'select-missing', label: rs.label, refOptions: rs.options });
        continue;
      }
      const refOpts = [...new Set(rs.options.filter(o => o !== '请选择' && !/^请/.test(o)))];
      const localOpts = [...new Set(ls.options.filter(o => o !== '请选择' && !/^请/.test(o)))];
      const miss = refOpts.filter(o => !localOpts.includes(o));
      const extra = localOpts.filter(o => !refOpts.includes(o));
      if (miss.length || extra.length) {
        issues.push({ page: id, type: 'select-options', label: rs.label, missingInLocal: miss, extraInLocal: extra });
      }
    }
  }

  fs.writeFileSync(path.join(__dirname, 'ui-ref', 'local-vs-ref-issues.json'), JSON.stringify(issues, null, 2));
  console.log('Total issues:', issues.length);
  console.log(JSON.stringify(issues, null, 2));
  await browser.close();
})();
