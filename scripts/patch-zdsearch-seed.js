/**
 * Patch ref-seed-output.json zdSearch.items from ui-ref/zd-search-rows-live.json
 */
const fs = require('fs');
const path = require('path');

const SEED_PATH = path.join(__dirname, 'ref-seed-output.json');
const LIVE_PATH = path.join(__dirname, '..', 'ui-ref', 'zd-search-rows-live.json');

function splitStatusPrivacy(combined) {
  const s = String(combined || '【有效】');
  const status = s.includes('【作废】') ? '【作废】' : '【有效】';
  const privacy = s.includes('【涉密】') ? '【涉密】' : '【公开】';
  return { status, privacy };
}

const live = JSON.parse(fs.readFileSync(LIVE_PATH, 'utf8'));
const seed = JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
const existing = seed.zdSearch?.items || [];

const items = live.map((r, i) => {
  const { status, privacy } = splitStatusPrivacy(r.status);
  return {
    title: r.title,
    date: r.date || '',
    status,
    privacy,
    no: r.no || '',
    upper: r.upper || '/',
    dept: r.dept || '',
    id: existing[i]?.id || `reg-${i + 1}`,
  };
});

seed.zdSearch.items = items.concat(existing.slice(items.length));
fs.writeFileSync(SEED_PATH, JSON.stringify(seed, null, 2));
console.log('Patched', items.length, 'zdSearch items');
