import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkLocalStylesheets, stylesheetHrefs } from './stylesheet-links.mjs';

const site = 'https://selvedge.sh';

test('stylesheet links accept double, single, mixed, unquoted, case and rel tokens', () => {
  const html = [
    '<link rel="stylesheet" href="/a.css">',
    "<link rel='stylesheet' href='/b.css'>",
    "<link rel=\"stylesheet\" href='/c.css'>",
    '<LINK REL=STYLESheet HREF=/d.css>',
    '<link rel="alternate&#32;StyleSheet" href="&sol;e.css?x=1&amp;y=2#frag">',
    '<link rel="preload" href="/ignored.css">',
    '<link rel="stylesheet" href="/first.css" href="/second.css">',
    '<link rel="icon" rel="stylesheet" href="/ignored.css">',
    '<link rel="stylesheet">',
  ].join('');
  assert.deepEqual(stylesheetHrefs(html), [
    '/a.css', '/b.css', '/c.css', '/d.css', '/e.css?x=1&y=2#frag',
    '/first.css', undefined,
  ]);
});

test('quoted greater-than, comments and raw text cannot invent stylesheet links', () => {
  const html = [
    '<!-- <link rel="stylesheet" href="/comment.css"> -->',
    '<script>const fake = \'<link rel="stylesheet" href="/script.css">\';</script>',
    '<STYLE>.x::before { content: "<link rel=stylesheet href=/style.css>" }</STYLE>',
    '<textarea><link rel="stylesheet" href="/textarea.css"></textarea>',
    '<title>literal <link rel=stylesheet href=/title.css></title>',
    '<svg><![CDATA[<link rel=stylesheet href=/cdata.css>]]></svg>',
    '<div data-text="<link rel=stylesheet href=/attribute.css>"></div>',
    '<link title="greater > than" rel="stylesheet" href="/actual.css">',
  ].join('');
  assert.deepEqual(stylesheetHrefs(html), ['/actual.css']);
});

async function fixture(t) {
  const parent = await mkdtemp(join(tmpdir(), 'selvedge-stylesheets-'));
  t.after(() => rm(parent, { recursive: true, force: true }));
  const path = join(parent, 'dist');
  await mkdir(join(path, '_astro'), { recursive: true });
  await mkdir(join(path, 'guide'), { recursive: true });
  await writeFile(join(path, '_astro', 'real.css'), 'body{}');
  await writeFile(join(path, 'index.html'), '<link rel=stylesheet href=/_astro/real.css>');
  return { parent, path, dist: pathToFileURL(path + sep) };
}

test('all generated HTML, relative paths, query/fragment and external references', async t => {
  const f = await fixture(t);
  await writeFile(join(f.path, 'guide', 'index.html'), [
    '<link rel="stylesheet" href="../_astro/real.css?v=1&amp;other=2#fragment">',
    "<link rel='stylesheet' href='https://selvedge.sh/_astro/real.css#q'>",
    '<link rel="stylesheet" href="https://example.invalid/never-fetch.css">',
    '<link rel="stylesheet" href="//example.invalid/never-fetch-either.css">',
  ].join(''));
  await writeFile(join(f.path, 'standalone.html'), "<LINK REL='alternate stylesheet' HREF='/_astro/real.css'>");
  assert.equal(await checkLocalStylesheets(f.dist, site), 4);
});

for (const [name, markup] of [
  ['single-quoted missing', "<link rel='stylesheet' href='/_astro/missing.css'>"],
  ['unquoted missing', '<link REL=stylesheet HREF=/_astro/missing.css>'],
  ['missing href', '<link rel=stylesheet>'],
  ['empty href', '<link rel=stylesheet href="">'],
  ['canonical traversal missing', '<link rel=stylesheet href="/_astro/%2e%2e/%2e%2e/outside.css">'],
]) {
  test('rejects ' + name, async t => {
    const f = await fixture(t);
    await writeFile(join(f.parent, 'outside.css'), 'outside{}');
    // Standalone pages need the same guard even if absent from sitemap.
    await writeFile(join(f.path, 'terminal-demo.html'), markup);
    await assert.rejects(checkLocalStylesheets(f.dist, site), /stylesheet (?:missing href|https:)|missing or out-of-root stylesheet/);
  });
}

test('mixed quotes with an existing local href pass', async t => {
  const f = await fixture(t);
  await writeFile(join(f.path, 'guide', 'index.html'), "<link rel=\"stylesheet\" href='/_astro/real.css'>");
  assert.equal(await checkLocalStylesheets(f.dist, site), 2);
});

test('rejects directory as stylesheet and an escaping symlink', async t => {
  const f = await fixture(t);
  await writeFile(join(f.path, 'guide', 'index.html'), '<link rel=stylesheet href=/_astro/>');
  await assert.rejects(checkLocalStylesheets(f.dist, site), /stylesheet is not a file/);
  const outside = join(f.parent, 'outside.css');
  await writeFile(outside, 'outside{}');
  try {
    await symlink(outside, join(f.path, '_astro', 'escape.css'), 'file');
  } catch (error) {
    if (error.code === 'EPERM' || error.code === 'ENOSYS') return t.skip('symlink unavailable');
    throw error;
  }
  await writeFile(join(f.path, 'guide', 'index.html'), '<link rel=stylesheet href=/_astro/escape.css>');
  await assert.rejects(checkLocalStylesheets(f.dist, site), /out-of-root stylesheet/);
});


test('does not read an HTML symlink outside the generated directory', async t => {
  const f = await fixture(t);
  const outside = join(f.parent, 'outside.html');
  await writeFile(outside, '<link rel=stylesheet href=/_astro/real.css>');
  try {
    await symlink(outside, join(f.path, 'escape.html'), 'file');
  } catch (error) {
    if (error.code === 'EPERM' || error.code === 'ENOSYS') return t.skip('symlink unavailable');
    throw error;
  }
  await assert.rejects(checkLocalStylesheets(f.dist, site), /out-of-root HTML/);
});
