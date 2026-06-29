/**
 * Scrape reference site zdSearch first page list and patch ref-seed-output.json items.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SEED_PATH = path.join(__dirname, 'ref-seed-output.json');
const REF = 'http://47.109.51.69:8121/#/zdSearch';

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(REF, { waitUntil: 'networkidle', timeout: 90000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => {
    document.querySelectorAll('button').forEach((b) => {
      if ((b.textContent || '').includes('知道了')) b.click();
    });
  });
  await page.waitForTimeout(500);

  const rows = await page.evaluate(() => {
    const trs = Array.from(document.querySelectorAll('.ant-table-tbody tr:not(.ant-table-measure-row)')).slice(0, 30);
    return trs.map((tr) => {
      const title = tr.querySelector('.table-item-title')?.textContent?.trim() || '';
      const text = tr.innerText;
      const upperLinks = Array.from(tr.querySelectorAll('a')).map((a) => a.textContent.trim()).filter((t) => t.startsWith('《'));
      const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
      const dateLine = lines.find((l) => l.startsWith('发布时间')) || '';
      const date = dateLine.replace(/^发布时间\s*/, '').trim();
      const status = (lines.find((l) => l.startsWith('【有效】') || l.startsWith('【作废】')) || '【有效】').trim();
      const noLine = lines.find((l) => l.startsWith('制度文号')) || '';
      const no = noLine.replace(/^制度文号\s*/, '').trim();
      const deptLine = lines.find((l) => l.startsWith('归口部门')) || '';
      const dept = deptLine.replace(/^归口部门\s*/, '').trim();
      const upper = upperLinks.length ? upperLinks.join('') : '/';
      return { title, date, status, no, upper, dept };
    }).filter((r) => r.title);
  });

  console.log('Scraped rows:', rows.length);

  const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
  const existing = seed.zdSearch?.items || [];
  const items = rows.map((r, i) => {
    const statusRaw = String(r.status || '【有效】');
    return {
      title: r.title,
      date: r.date || '',
      status: statusRaw.includes('【作废】') ? '【作废】' : '【有效】',
      privacy: statusRaw.includes('【涉密】') ? '【涉密】' : '【公开】',
      no: r.no || '',
      upper: r.upper || '/',
      dept: r.dept || '',
      id: existing[i]?.id || `reg-${i + 1}`,
    };
  });

  seed.zdSearch = seed.zdSearch || {};
  seed.zdSearch.items = items.concat(existing.slice(items.length));
  seed.zdSearch.total = seed.zdSearch.total || 469;

  fs.writeFileSync(SEED_PATH, JSON.stringify(seed, null, 2));
  console.log('Updated', items.length, 'zdSearch items in', SEED_PATH);
  await browser.close();
})();
