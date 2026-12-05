// Tests for shared.js. It's a classic browser script that defines globals, so
// load it into a vm context with a stub `chrome` and read its globals from there.
// Run with: node --test

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'shared.js'), 'utf8');

function load(chrome = {}) {
  const context = vm.createContext({ chrome });
  vm.runInContext(source, context);
  // Top-level const/function declarations live in the context's global scope.
  return (name) => vm.runInContext(name, context);
}

// Objects made in the vm context have its own Object.prototype, so compare them
// as plain JSON.
const plain = (value) => JSON.parse(JSON.stringify(value));

const get = load();
const applyTemplate = get('applyTemplate');
const escapeHtml = get('escapeHtml');
const escapeMarkdownLabel = get('escapeMarkdownLabel');
const escapeMarkdownUrl = get('escapeMarkdownUrl');
const formatPlainText = get('formatPlainText');
const buildHtmlLink = get('buildHtmlLink');
const DEFAULTS = get('DEFAULTS');

const templates = {
  plain: DEFAULTS.plainTemplate,
  markdown: DEFAULTS.markdownTemplate,
  html: DEFAULTS.htmlTemplate
};

test('DEFAULTS uses an em dash in the plain template', () => {
  assert.equal(DEFAULTS.plainTemplate, '{title} — {url}');
});

test('applyTemplate fills title and url', () => {
  assert.equal(applyTemplate('{title} - {url}', 'Page', 'https://a.test'), 'Page - https://a.test');
});

test('applyTemplate fills every occurrence', () => {
  assert.equal(applyTemplate('{title}|{title}|{url}|{url}', 'T', 'U'), 'T|T|U|U');
});

test('applyTemplate keeps $ replacement patterns literal', () => {
  for (const title of ['Save $& more', "a $' b", 'a $` b', 'a $$ b', '$1']) {
    assert.equal(applyTemplate('{title}', title, 'u'), title);
  }
  assert.equal(applyTemplate('{url}', 't', 'https://a.test/?q=$&'), 'https://a.test/?q=$&');
});

test('applyTemplate does not substitute placeholders inside the title', () => {
  assert.equal(applyTemplate('{title} {url}', 'about {url}', 'U'), 'about {url} U');
});

test('applyTemplate leaves unknown placeholders alone', () => {
  assert.equal(applyTemplate('{name} {title}', 'T', 'U'), '{name} T');
});

test('escapeHtml escapes &, <, > and "', () => {
  assert.equal(escapeHtml('a & b <c> "d"'), 'a &amp; b &lt;c&gt; &quot;d&quot;');
  assert.equal(escapeHtml('&lt;'), '&amp;lt;');
});

test('escapeMarkdownLabel escapes brackets and backslashes', () => {
  assert.equal(escapeMarkdownLabel('Array[0] explained'), 'Array\\[0\\] explained');
  assert.equal(escapeMarkdownLabel('a\\b'), 'a\\\\b');
  assert.equal(escapeMarkdownLabel('*_`'), '*_`');
});

test('escapeMarkdownUrl percent-encodes parentheses and spaces only', () => {
  assert.equal(
    escapeMarkdownUrl('https://en.wikipedia.org/wiki/Foo_(bar)'),
    'https://en.wikipedia.org/wiki/Foo_%28bar%29'
  );
  assert.equal(escapeMarkdownUrl('a b'), 'a%20b');
  assert.equal(escapeMarkdownUrl('https://a.test/?q=1&r=[2]'), 'https://a.test/?q=1&r=[2]');
});

test('formatPlainText: plain is not escaped', () => {
  assert.equal(formatPlainText('plain', templates, 'A [b] <c>', 'https://a.test/(x)'),
    'A [b] <c> — https://a.test/(x)');
});

test('formatPlainText: markdown escapes the title and URL', () => {
  assert.equal(formatPlainText('markdown', templates, 'Array[0]', 'https://w.test/Foo_(bar)'),
    '[Array\\[0\\]](https://w.test/Foo_%28bar%29)');
});

test('formatPlainText: html escapes the title and URL', () => {
  assert.equal(formatPlainText('html', templates, 'Q&A <div>', 'https://a.test/?a=1&b="2"'),
    '<a href="https://a.test/?a=1&amp;b=&quot;2&quot;">Q&amp;A &lt;div&gt;</a>');
});

test('formatPlainText escapes values but not the template', () => {
  const custom = { ...templates, html: '<b>{title}</b> & <i>{url}</i>' };
  assert.equal(formatPlainText('html', custom, '<x>', 'u'), '<b>&lt;x&gt;</b> & <i>u</i>');
});

test('formatPlainText returns undefined for an unknown format', () => {
  assert.equal(formatPlainText('pdf', templates, 't', 'u'), undefined);
});

test('buildHtmlLink escapes the title and URL', () => {
  assert.equal(buildHtmlLink('A & <B>', 'https://a.test/?x="y"'),
    '<a href="https://a.test/?x=&quot;y&quot;">A &amp; &lt;B&gt;</a>');
});

test('getTemplates returns saved templates', async () => {
  const getTemplates = load({
    storage: { sync: { get: async () => ({ plainTemplate: 'P', markdownTemplate: 'M', htmlTemplate: 'H' }) } }
  })('getTemplates');
  assert.deepEqual(plain(await getTemplates()), { plain: 'P', markdown: 'M', html: 'H' });
});

test('getTemplates falls back to defaults for missing or empty values', async () => {
  const getTemplates = load({
    storage: { sync: { get: async () => ({ plainTemplate: '', markdownTemplate: 'M' }) } }
  })('getTemplates');
  assert.deepEqual(plain(await getTemplates()),
    { plain: DEFAULTS.plainTemplate, markdown: 'M', html: DEFAULTS.htmlTemplate });
});

test('getTemplates falls back to defaults when storage fails', async () => {
  const getTemplates = load({
    storage: { sync: { get: async () => { throw new Error('unavailable'); } } }
  })('getTemplates');
  assert.deepEqual(plain(await getTemplates()), plain(templates));
});
