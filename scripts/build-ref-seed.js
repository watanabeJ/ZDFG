const fs = require('fs');
const path = require('path');

const SEED_PATH = path.join(__dirname, 'ref-seed-output.json');

function buildSeed() {
  return JSON.parse(fs.readFileSync(SEED_PATH, 'utf8'));
}

module.exports = { buildSeed };
