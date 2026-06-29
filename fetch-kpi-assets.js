const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const BASE = 'http://47.109.51.69:8121';
const OUT = path.join(__dirname, 'assets', 'img', 'cockpit');
fs.mkdirSync(OUT, { recursive: true });

const files = [
  'hot_zone_01-BuMf2w2h.svg',
  'hot_zone_02-CDPQkwYb.svg',
  'hot_zone_03-Y8DETnUV.svg',
  'hot_zone_04-DjOu5kja.svg',
];

function get(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    lib.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return get(res.headers.location).then(resolve, reject);
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
    }).on('error', reject);
  });
}

(async () => {
  for (const f of files) {
    const url = `${BASE}/assets/${f}`;
    const buf = await get(url);
    const short = f.replace(/-[A-Za-z0-9]+\.svg$/, '.svg');
    fs.writeFileSync(path.join(OUT, short), buf);
    console.log('saved', short, buf.length);
  }

  const s = fs.readFileSync('cockpit.js', 'utf8');
  ['kE', 'OE', 'BE'].forEach((n) => {
    const m = s.match(new RegExp(`${n}="(data:image[^"]+)"`));
    if (!m) return;
    const raw = decodeURIComponent(m[1].replace(/^data:image\/svg\+xml,/, ''));
    fs.writeFileSync(path.join(OUT, `icon-active-${n}.svg`), raw);
    console.log('saved icon-active-' + n + '.svg');
  });
})();
