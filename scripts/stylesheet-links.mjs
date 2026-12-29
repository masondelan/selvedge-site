import assert from 'node:assert/strict';
import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import { isAbsolute, relative, sep } from 'node:path';

const space = /[\t\n\f\r ]/;
const rawText = new Set(['script', 'style', 'textarea', 'title', 'xmp', 'iframe', 'noembed', 'noframes']);
const tagStart = /<\/?([a-z][a-z0-9:-]*)(?=[\t\n\f\r />])/iy;
const entities = {
  amp: '&', AMP: '&', quot: '"', QUOT: '"', apos: "'", lt: '<', LT: '<', gt: '>', GT: '>',
  Tab: '\t', NewLine: '\n', nbsp: '\u00a0', sol: '/', bsol: '\\', colon: ':', period: '.',
  num: '#', quest: '?', equals: '=', percnt: '%', semi: ';', commat: '@', plus: '+',
};

// Generated HTML uses literal UTF-8. Decode numeric references and common
// escaped URL/whitespace characters used in its attributes.
function decodeAttribute(value) {
  return value.replace(/&(?:#(?:[xX]([0-9a-fA-F]+)|([0-9]+));?|([a-zA-Z][a-zA-Z0-9]+);)/g,
    (original, hex, decimal, name) => {
      if (name) return Object.hasOwn(entities, name) ? entities[name] : original;
      const n = Number.parseInt(hex ?? decimal, hex ? 16 : 10);
      return n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '\ufffd';
    });
}

function tagEnd(html, start) {
  let quote = '';
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '>') return i;
  }
  return -1;
}

function linkAttributes(text) {
  const attrs = new Map();
  let i = 0;
  while (i < text.length) {
    while (i < text.length && (space.test(text[i]) || text[i] === '/')) i++;
    const start = i;
    while (i < text.length && !space.test(text[i]) && !'/='.includes(text[i])) i++;
    if (i === start) { i++; continue; }
    const name = text.slice(start, i).toLowerCase();
    while (i < text.length && space.test(text[i])) i++;
    let value = '';
    if (text[i] === '=') {
      i++;
      while (i < text.length && space.test(text[i])) i++;
      const quote = text[i] === '"' || text[i] === "'" ? text[i++] : '';
      const from = i;
      while (i < text.length && (quote ? text[i] !== quote : !space.test(text[i]))) i++;
      value = decodeAttribute(text.slice(from, i));
      if (quote && text[i] === quote) i++;
    }
    // HTML uses the first instance of a duplicate attribute.
    if (!attrs.has(name)) attrs.set(name, value);
  }
  return attrs;
}

/** Find actual stylesheet link hrefs in generated HTML, not script/comment text. */
export function stylesheetHrefs(html) {
  const hrefs = [];
  let cursor = 0;
  while (cursor < html.length) {
    const start = html.indexOf('<', cursor);
    if (start < 0) break;
    if (html.startsWith('<!--', start)) {
      const end = html.indexOf('-->', start + 4);
      if (end < 0) break;
      cursor = end + 3;
      continue;
    }
    if (html.startsWith('<![CDATA[', start)) {
      const end = html.indexOf(']]>', start + 9);
      if (end < 0) break;
      cursor = end + 3;
      continue;
    }
    if (html[start + 1] === '!' || html[start + 1] === '?') {
      const end = tagEnd(html, start + 2);
      if (end < 0) break;
      cursor = end + 1;
      continue;
    }
    tagStart.lastIndex = start;
    const tag = tagStart.exec(html);
    if (!tag) { cursor = start + 1; continue; }
    const end = tagEnd(html, tagStart.lastIndex);
    if (end < 0) break;
    const name = tag[1].toLowerCase();
    const closing = html[start + 1] === '/';
    if (!closing && name === 'link') {
      const attrs = linkAttributes(html.slice(tagStart.lastIndex, end));
      if (attrs.get('rel')?.toLowerCase().split(/[\t\n\f\r ]+/).includes('stylesheet')) {
        hrefs.push(attrs.get('href'));
      }
    }
    cursor = end + 1;
    if (!closing && name === 'plaintext') break;
    if (!closing && rawText.has(name)) {
      const rawEnd = new RegExp('</' + name + '(?=[\\t\\n\\f\\r />])', 'ig');
      rawEnd.lastIndex = cursor;
      const match = rawEnd.exec(html);
      if (!match) break;
      cursor = match.index;
    }
  }
  return hrefs;
}

function inside(rootPath, assetPath) {
  const rel = assetPath && relative(rootPath, assetPath);
  return rel && !isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep);
}

/** Validate same-origin generated stylesheet files without fetching any URL. */
export async function checkLocalStylesheets(dist, site) {
  const rootPath = await realpath(dist);
  let count = 0;
  for (const file of (await readdir(dist, { recursive: true })).filter(path => /\.html$/i.test(path))) {
    const source = new URL(file.replaceAll('\\', '/').replace(/(^|\/)index\.html$/i, '$1'), site + '/');
    const htmlPath = await realpath(new URL(file, dist)).catch(() => null);
    assert(inside(rootPath, htmlPath), source.href + ': missing or out-of-root HTML');
    const html = await readFile(htmlPath, 'utf8');
    for (const href of stylesheetHrefs(html)) {
      assert(href, source.href + ': stylesheet missing href');
      const target = new URL(href, source);
      if (target.origin !== site) continue;
      // Use only the canonical pathname, not query/fragment or raw href.
      const assetPath = await realpath(new URL('.' + target.pathname, dist)).catch(() => null);
      assert(inside(rootPath, assetPath),
        source.href + ': missing or out-of-root stylesheet ' + target.href);
      assert((await stat(assetPath)).isFile(), source.href + ': stylesheet is not a file ' + target.href);
      count++;
    }
  }
  return count;
}
