// Static checks: the game code never runs or inserts text it did not write.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.join(__dirname, '..', 'src');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js'));
const banned = [/\beval\s*\(/, /\bnew Function\b/, /\binnerHTML\b/, /\bouterHTML\b/, /\binsertAdjacentHTML\b/, /\bdocument\.write\b/, /\bsetTimeout\s*\(\s*['"`]/, /\bsetInterval\s*\(\s*['"`]/];

for (const f of files) {
  test('no code-running or HTML-inserting calls in src/' + f, () => {
    const text = fs.readFileSync(path.join(dir, f), 'utf8');
    for (const re of banned) assert.equal(re.test(text), false, f + ' matches ' + re);
  });
}

test('the page loads no scripts from other sites', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const m of html.matchAll(/<script[^>]*\ssrc=["']([^"']+)["']/g)) assert.equal(/^(https?:)?\/\//.test(m[1]), false, m[1]);
});
