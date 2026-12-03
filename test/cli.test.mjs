// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/bookcover-md/scripts/bookcover-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'bookcover-md.mjs');
const ENGINE = path.join(root, 'skills', 'bookcover-md', 'scripts', 'bookcover-md.mjs');
const example = path.join(root, 'examples', 'the-glass-witness.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bookcover-md-cli-'));
// No Playwright in these runs, so PNG and PDF paths take the "not installed" branch.
const env = { ...process.env, PLAYWRIGHT_PATH: path.join(tmp, 'no-playwright') };
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp, env });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const book = { title: 'T', author: 'A', trim: '6x9', pages: 300 };

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  const bad = run(['validate', write('bad.json', { title: '', author: 'A', trim: '6x9', pages: 300, theme: 'neon', extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + JSON.stringify(book))]);
  assert.equal(bom.status, 0, bom.stderr);
  const thin = run(['validate', write('thin.json', { ...book, pages: 40 })]);
  assert.equal(thin.status, 0);
  assert.match(thin.stderr, /warning: 40 pages: the spine stays blank/);
});

test('specs prints the spine formula and the full size', () => {
  const r = run(['specs', write('specs.json', book)]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /0\.6756 in = 300 pages × 0\.002252 in \(white paper\)/);
  assert.match(r.stdout, /12\.9256 × 9\.25 in/);
  assert.match(r.stdout, /3878 × 2775 px at 300 dpi/);
  const json = JSON.parse(run(['specs', write('specs2.json', { ...book, paper: 'cream', pages: 200, trim: '5.5x8.5' }), '--json']).stdout);
  assert.equal(json.spine_in, 0.5);
  assert.equal(json.full_width_in, 11.75);
});

test('render writes the HTML file; theme and guides flags apply', () => {
  const out = path.join(tmp, 'out', 'cover.html');
  const r = run(['render', example, '--theme', 'romance', '--guides', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme romance, 13\.1148 × 9\.25 in/);
  assert.match(r.stdout, /guides ON/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="cover theme-romance/);
  assert.match(html, /@page\{size:13\.1148in 9\.25in/);
  assert.match(html, /<html[^>]*class="show-guides"/);
});

test('render defaults the output next to the input file', () => {
  const input = write('book.json', book);
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'book-cover.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'thriller,literary,business', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
});

test('ebook and mockup write HTML, and explain when there is no Playwright', () => {
  const e = run(['ebook', example, '--out', path.join(tmp, 'eb.png')]);
  assert.equal(e.status, 0, e.stderr);
  assert.ok(fs.existsSync(path.join(tmp, 'eb.html')));
  assert.match(e.stderr, /Playwright is not installed/);
  const m = run(['mockup', example, '--out', path.join(tmp, 'mock.html')]);
  assert.equal(m.status, 0, m.stderr);
  assert.match(fs.readFileSync(path.join(tmp, 'mock.html'), 'utf8'), /mock-book/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--theme']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
