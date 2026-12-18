import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
test('homepage declares the expected title, collections, and interactive features', async () => {
  const html = await read('index.html');
  assert.match(html, /<title>Casa Shilp/);
  assert.match(html, /rel="icon"[^>]*href="\/favicon\.svg"/);
  assert.match(html, /property="og:image"/);
  assert.ok(!html.includes('01 / 05'));
  for (const category of ['basins','temples','sculpture','accessories','decorative']) assert.ok(html.includes(`data-category="${category}"`));
  for (const selector of ['id="enquiry-modal"','id="design-modal"','id="reference-upload"','id="open-studio"']) assert.ok(html.includes(selector));
  assert.ok(html.includes('class="button button-dark nav-cta" data-open-studio'));
  assert.ok((html.match(/data-open-studio/g) ?? []).length >= 3, 'all create-design CTAs should open the custom studio form');
});
test('test bench and local dev scripts are configured', async () => {
  const [pkg, html, bench] = await Promise.all([read('package.json'), read('test.html'), read('testbench.js')]);
  assert.match(pkg, /"dev": "vite/); assert.match(pkg, /"test": "node --test/);
  assert.match(html, /testbench\.js/); assert.match(bench, /Running homepage checks/);
});
test('client interaction script contains validated UI handlers', async () => {
  const js = await read('app.js');
  for (const token of ['enquiryForm.addEventListener','designForm.addEventListener','upload.addEventListener','querySelectorAll(\'.filter\')']) assert.ok(js.includes(token));
});
test('Instagram chat buttons target the requested DM and copy a message', async () => {
  const [html, js] = await Promise.all([read('index.html'), read('app.js')]);
  assert.ok(html.includes('https://ig.me/m/packora07'));
  assert.ok(html.includes('Chat on Instagram'));
  assert.ok(!html.includes('instagram-hint'));
  assert.ok(!html.includes('Chat on WhatsApp') && !html.includes('wa.me/'));
  assert.ok(js.includes('navigator.clipboard.writeText(instagramMessage)'));
  assert.ok(js.includes('instagramMessage = lines.join'));
});
