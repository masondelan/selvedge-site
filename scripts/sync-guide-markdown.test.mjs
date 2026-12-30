import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { contentPages } from './site-content.mjs';
import { absoluteSiteLinks } from './sync-llms.mjs';
import { guideSource, guideAsset, guideUrl, renderGuideMarkdown, syncGuideMarkdown } from './sync-guide-markdown.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

// The build runs npm test before Astro; this is a drift gate, not a generator
// that silently overwrites a reviewed artifact in the build environment.
test('published Markdown is exactly the canonical guide export, including every code fence', async () => {
  const source = await read(guideSource);
  const asset = await read(guideAsset);
  assert.equal(await syncGuideMarkdown({ check: true }), false, 'Run node scripts/sync-guide-markdown.mjs');
  assert.equal(asset, renderGuideMarkdown(source));
  const body = source.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n([\s\S]*)$/)[1].trim();
  const title = source.match(/^title: (.*)$/m)[1];
  assert.equal(asset, `# ${title}\n\nCanonical HTML: ${guideUrl}\n\n${absoluteSiteLinks(body, guideUrl)}\n`);
  const fences = value => [...value.matchAll(/^```[^\n]*\n[\s\S]*?^```$/gm)].map(m => m[0]);
  assert.deepEqual(fences(asset), fences(source));
  assert(fences(asset).length >= 4, 'the runnable Lab commands and expected checker remain present');
  for (const marker of ['0.3.22', '0ee3fb29f8220cb5c904f66a6639738c68566cb2', 'equal_decision_facts: true', 'supersede_link_verified: true', 'does not test an agent', 'should also exit `1`', 'does not establish', 'does **not** show an advantage']) {
    assert(asset.includes(marker), `Missing evidence limit or reproducibility marker: ${marker}`);
  }
  assert(!asset.startsWith('---'), 'raw Starlight frontmatter must not be served as article content');
});

test('plain text export preserves inline and fenced literals and resolves website links', () => {
  const source = ['---', 'title: Evaluate decisions', 'head:', '  - tag: link', '---', '',
    '[Quickstart](/start/quickstart/#install) [This section](#example) [Other](https://example.org/)',
    '`[Literal](/not-a-link/)`', '```sh', 'echo "[Literal](/not-a-link/)"', '```', ''].join('\n');
  assert.equal(renderGuideMarkdown(source), [
    '# Evaluate decisions', '', `Canonical HTML: ${guideUrl}`, '',
    '[Quickstart](https://selvedge.sh/start/quickstart/#install) [This section](https://selvedge.sh/guides/evaluate-decision-memory/#example) [Other](https://example.org/)',
    '`[Literal](/not-a-link/)`', '```sh', 'echo "[Literal](/not-a-link/)"', '```', '',
  ].join('\n'));
  assert.throws(() => renderGuideMarkdown('no frontmatter'), /plain Markdown/);
  assert.throws(() => renderGuideMarkdown('---\ntitle: |\n---\nBody'), /single-line scalar/);
  assert.throws(() => renderGuideMarkdown('---\ntitle: Empty body\n---\n'), /must not be empty/);
});

test('source changes and missing exports fail check mode and an explicit regenerate repairs them', async t => {
  const root = await mkdtemp(join(tmpdir(), 'selvedge-guide-md-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const sourcePath = join(root, guideSource);
  const out = join(root, guideAsset);
  await mkdir(dirname(sourcePath), { recursive: true });
  const source = await read(guideSource);
  await writeFile(sourcePath, source);
  assert.equal(await syncGuideMarkdown({ root, check: true }), true);
  await assert.rejects(readFile(out), { code: 'ENOENT' });
  assert.equal(await syncGuideMarkdown({ root }), true);
  const before = await readFile(out, 'utf8');
  await writeFile(sourcePath, source + '\nNew [evidence](/reference/mcp-tools/).\n');
  assert.equal(await syncGuideMarkdown({ root, check: true }), true);
  assert.equal(await readFile(out, 'utf8'), before);
  assert.equal(await syncGuideMarkdown({ root }), true);
  assert.match(await readFile(out, 'utf8'), /New \[evidence\]\(https:\/\/selvedge\.sh\/reference\/mcp-tools\/\)\./);
  assert.equal(await syncGuideMarkdown({ root, check: true }), false);
});

test('the alternate is discoverable, has a narrowly scoped noindex header, and is not a documentation route', async () => {
  const source = await read(guideSource);
  const headers = await read('public/_headers');
  assert.match(source, /- tag: link\n    attrs:\n      rel: alternate\n      type: text\/markdown\n      href: \/guides\/evaluate-decision-memory\.md/);
  assert(source.includes('[Read this guide as Markdown](/guides/evaluate-decision-memory.md)'));
  assert.match(headers, /^\/guides\/evaluate-decision-memory\.md\n  Content-Type: text\/markdown; charset=utf-8\n  X-Robots-Tag: noindex\n  Cache-Control: public, max-age=0, must-revalidate$/m);
  const pages = await contentPages();
  assert.equal(pages.filter(page => page.path === new URL(guideUrl).pathname).length, 1);
  assert(!pages.some(page => page.path.endsWith('.md') || page.path.endsWith('.md/')));
  assert.match(await read('public/robots.txt'), /Allow: \//, 'do not block direct retrieval of this alternate');
});
