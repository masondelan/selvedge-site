#!/usr/bin/env node
// One plain-Markdown documentation pilot. Do not export raw MDX components or
// duplicate the site's curated llms indexes. npm test checks this asset for drift.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { absoluteSiteLinks } from './sync-llms.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const guideSource = 'src/content/docs/guides/evaluate-decision-memory.md';
export const guideAsset = 'public/guides/evaluate-decision-memory.md';
export const guideUrl = 'https://selvedge.sh/guides/evaluate-decision-memory/';

export function renderGuideMarkdown(source) {
  const parts = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!parts) throw new Error('Decision guide must be plain Markdown with frontmatter');
  // This page uses a single-line plain scalar title. Fail closed if its
  // format changes rather than mistaking nested metadata for visible content.
  const value = parts[1].match(/^title: ([^\r\n]+)$/m)?.[1]?.trim();
  if (!value || !/^[A-Za-z0-9][A-Za-z0-9 ,.'?()/-]*$/.test(value)) {
    throw new Error('Decision guide title must be a plain single-line scalar');
  }
  const body = parts[2].trim();
  if (!body) throw new Error('Decision guide body must not be empty');
  return `# ${value}\n\nCanonical HTML: ${guideUrl}\n\n${absoluteSiteLinks(body, guideUrl)}\n`;
}

/** Return true when the generated copy differs. Check mode never writes. */
export async function syncGuideMarkdown({ root = ROOT, check = false } = {}) {
  const expected = renderGuideMarkdown(await readFile(join(root, guideSource), 'utf8'));
  const out = join(root, guideAsset);
  const current = await readFile(out, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (current === expected) return false;
  if (!check) {
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, expected);
  }
  return true;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.slice(2).some(arg => arg !== '--check')) {
      throw new Error('Usage: node scripts/sync-guide-markdown.mjs [--check]');
    }
    const check = process.argv.includes('--check');
    const changed = await syncGuideMarkdown({ check });
    if (check && changed) {
      console.error('Stale Markdown alternate. Run node scripts/sync-guide-markdown.mjs.');
      process.exitCode = 1;
    } else {
      console.log(changed ? 'Updated the Markdown alternate.' : 'Markdown alternate is synchronized.');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
