const fs = require('fs');

const UTF8_BOM = Buffer.from([0xef, 0xbb, 0xbf]);
const HTML_MARKERS = ['规章制度管理系统', 'charset=utf-8'];

function writeUtf8File(filePath, content, options) {
  const opts = options || {};
  const text = typeof content === 'string' ? content : String(content);
  const body = opts.bom === false
    ? Buffer.from(text, 'utf8')
    : Buffer.concat([UTF8_BOM, Buffer.from(text, 'utf8')]);
  fs.writeFileSync(filePath, body);
}

function writeUtf8Html(filePath, html) {
  writeUtf8File(filePath, html, { bom: false });
}

function looksGarbled(text) {
  if (!text) return true;
  if (text.includes('\uFFFD')) return true;
  if (/制度/.test(text)) return false;
  if (/[ƒÆÈËÔÙÁ÷]/.test(text)) return true;
  if (/[\u00c0-\u024f]{4,}/.test(text)) return true;
  return false;
}

function verifyUtf8File(filePath, markers) {
  const buf = fs.readFileSync(filePath);
  const text = buf.toString('utf8');
  const required = markers || [];
  const missing = required.filter(function (marker) { return !text.includes(marker); });
  if (missing.length) {
    throw new Error(filePath + ': missing markers ' + missing.join(', '));
  }
  if (looksGarbled(text)) {
    throw new Error(filePath + ': content looks garbled (check UTF-8 encoding)');
  }
  return true;
}

function verifyGeneratedPages(pagesDir, markers) {
  const dir = pagesDir;
  const required = markers || HTML_MARKERS;
  const files = fs.readdirSync(dir).filter(function (name) { return name.endsWith('.html'); });
  files.forEach(function (name) {
    verifyUtf8File(require('path').join(dir, name), required);
  });
  return files.length;
}

module.exports = {
  UTF8_BOM,
  writeUtf8File,
  writeUtf8Html,
  looksGarbled,
  verifyUtf8File,
  verifyGeneratedPages,
};
