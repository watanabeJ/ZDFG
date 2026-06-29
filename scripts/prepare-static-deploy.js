/**
 * 将原型中可静态托管的文件复制到 dist/，供腾讯云 COS 等静态部署使用。
 * 用法：node scripts/prepare-static-deploy.js
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

const COPY_ITEMS = ['index.html', 'pages', 'assets'];

function rmrf(dir) {
  if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
}

function copyPath(src, dest) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      copyPath(path.join(src, name), path.join(dest, name));
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

rmrf(dist);
fs.mkdirSync(dist, { recursive: true });

for (const item of COPY_ITEMS) {
  const src = path.join(root, item);
  if (!fs.existsSync(src)) {
    console.warn('skip missing:', item);
    continue;
  }
  copyPath(src, path.join(dist, item));
}

const fileCount = (function count(dir) {
  let n = 0;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    n += fs.statSync(p).isDirectory() ? count(p) : 1;
  }
  return n;
})(dist);

console.log('Static deploy bundle ready:', dist);
console.log('Files:', fileCount);
