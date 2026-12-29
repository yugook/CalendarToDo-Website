import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parse } from 'parse5';
import { assertLegalPage, assertPolicyJSON, LEGAL_PAGES } from './lib/legal-contract.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const pages = [
  ['index.html', 'ja'],
  ['support/index.html', 'ja'],
  ['terms/index.html', 'ja'],
  ['privacy/index.html', 'ja'],
  ['en/index.html', 'en'],
  ['en/support/index.html', 'en'],
  ['en/terms/index.html', 'en'],
  ['en/privacy/index.html', 'en'],
  ['404.html', 'ja'],
];

for (const [path, locale] of pages) {
  const html = await read(`dist/${path}`);
  const document = parse(html);
  const rootElement = document.childNodes.find((node) => node.tagName === 'html');
  const head = rootElement.childNodes.find((node) => node.tagName === 'head');
  const banners = head.childNodes
    .filter((node) => node.tagName === 'meta')
    .map((node) => Object.fromEntries(node.attrs.map(({ name, value }) => [name, value])))
    .filter((attrs) => attrs.name === 'apple-itunes-app')
    .map((attrs) => attrs.content);
  const isHome = path === 'index.html' || path === 'en/index.html';
  assert.deepEqual(banners, isHome ? ['app-id=6756511434'] : [], `${path}: Smart App Banner`);

  assert.match(html, new RegExp(`<html\\b[^>]*\\blang="${locale}"`), path);
  assert.match(html, /<main\b/, `${path}: main content is missing`);
}

const policy = assertPolicyJSON(await readFile(new URL('dist/legal/policy.json', root)));
for (const page of LEGAL_PAGES) {
  assertLegalPage(await read(`dist${page.path}index.html`), page, policy);
}

const index = await read('dist/sitemap-index.xml');
assert.match(index, /<sitemapindex\b/);
assert.ok(index.includes('<loc>https://calendartodo.app/sitemap-0.xml</loc>'));
const sitemap = await read('dist/sitemap-0.xml');
assert.match(sitemap, /<urlset\b/);
for (const [path] of pages.filter(([path]) => path !== '404.html')) {
  const url = new URL(path.replace(/index\.html$/, ''), 'https://calendartodo.app/');
  assert.ok(sitemap.includes(`<loc>${url.href}</loc>`), `${url.href}: missing from sitemap`);
}

assert.equal(await read('dist/_headers'), await read('public/_headers'));
console.log('Validated 9 HTML pages, legal content/dates, policy contract, sitemap, and Cloudflare headers.');
