import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
test('homepage declares the expected title, collections, and interactive features', async () => {
  const html = await read('index.html');
  assert.match(html, /<title>Handcrafted Marble Home Decor India \| Casa Shilp<\/title>/);
  assert.match(html, /rel="icon"[^>]*href="\/favicon\.svg"/);
  assert.match(html, /property="og:image"/);
  assert.ok(!html.includes('01 / 05'));
  for (const category of ['basins','temples','sculpture','accessories','decorative']) assert.ok(html.includes(`data-category="${category}"`));
  for (const selector of ['id="enquiry-modal"','id="design-modal"','id="reference-upload"','id="open-studio"']) assert.ok(html.includes(selector));
  assert.ok(html.includes('class="button button-dark nav-cta" data-open-studio'));
  assert.ok((html.match(/data-open-studio/g) ?? []).length >= 3, 'all create-design CTAs should open the custom studio form');
});
test('priority collection pages have unique canonical URLs and are listed in the sitemap', async () => {
  const pages = ['marble-home-decor/index.html', 'marble-home-accessories/index.html', 'marble-home-mandirs/index.html'];
  const contents = await Promise.all(pages.map(read));
  const sitemap = await read('public/sitemap.xml');
  for (const [index, html] of contents.entries()) {
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /name="description"/);
    assert.match(html, /rel="canonical"/);
    assert.match(html, /<h1>/);
    assert.match(html, /BreadcrumbList/);
    assert.match(html, /FAQPage/);
    assert.ok(sitemap.includes(pages[index].replace('/index.html', '/')));
  }
});
test('journal articles have crawlable metadata, breadcrumbs, and sitemap entries', async () => {
  const slugs = [
    'best-marble-for-home-mandir', 'makrana-marble-vs-banswara-marble', 'how-to-clean-white-marble-temple',
    'pooja-room-designs-small-apartments', 'mandir-placement-home-vastu', 'how-to-care-for-marble-decor',
    'shipping-marble-mandir-from-india',
  ];
  const [pages, sitemap] = await Promise.all([
    Promise.all(slugs.map((slug) => read(`journal/${slug}/index.html`))),
    read('public/sitemap.xml'),
  ]);
  for (const [index, html] of pages.entries()) {
    assert.match(html, /<title>[^<]+<\/title>/);
    assert.match(html, /name="description"/);
    assert.match(html, /rel="canonical"/);
    assert.match(html, /<h1>/);
    assert.match(html, /"@type":"Article"/);
    assert.match(html, /BreadcrumbList/);
    assert.ok(sitemap.includes(`https://casashilp.com/journal/${slugs[index]}/`));
  }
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
  assert.ok(html.includes('https://www.instagram.com/casashilp/'));
  assert.ok(html.includes('Chat on Instagram'));
  assert.ok(!html.includes('instagram-hint'));
  assert.ok(!html.includes('Chat on WhatsApp') && !html.includes('wa.me/'));
  assert.ok(js.includes('navigator.clipboard.writeText(instagramMessage)'));
  assert.ok(js.includes('instagramMessage = lines.join'));
});
