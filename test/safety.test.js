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

test('the page has a strict Content Security Policy', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const m = html.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/);
  assert.ok(m, 'CSP meta tag is missing');
  const csp = m[1];
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, /connect-src 'none'/);
  assert.match(csp, /object-src 'none'/);
  assert.equal(/unsafe-inline|unsafe-eval|\*/.test(csp), false, 'CSP must not allow inline or eval code');
});

test('the page has no inline scripts, inline styles or event handler attributes', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.equal(/<script(?![^>]*\ssrc=)[^>]*>/.test(html), false, 'inline <script>');
  assert.equal(/<style[\s>]/.test(html), false, 'inline <style>');
  assert.equal(/\sstyle=/.test(html), false, 'style attribute');
  assert.equal(/\son[a-z]+=/.test(html), false, 'event handler attribute');
});

test('saves hold no personal details', () => {
  const Save = require('../src/save.js');
  const out = Save.exportText(Save.blank());
  assert.equal(/name|email|address|phone/i.test(out), false);
});
