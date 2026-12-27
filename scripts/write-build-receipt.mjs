import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';

// A static build-chain receipt, not a signed attestation or runtime health check.
// The package build clears old output, then emits this only after every gate exits 0.
const dist = new URL('../dist/client/', import.meta.url);
const dir = new URL('.well-known/', dist);
const marker = new URL('selvedge-build-check.json', dir);
if (process.argv[2] === '--clear') {
  await rm(marker, { force: true });
} else {
  // Workers Builds documents this as the public source commit SHA:
  // https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#default-variables
  // Never serialize the environment or emit an unvalidated variable.
  const sha = process.env.WORKERS_CI_COMMIT_SHA;
  const sourceCommit = typeof sha === 'string' && /^[a-f0-9]{40}$/.test(sha) ? sha : null;
  if (process.env.WORKERS_CI === '1' && !sourceCommit) {
    throw new Error('Workers build did not provide a valid source commit SHA');
  }
  const sha256 = async url => createHash('sha256').update(await readFile(url)).digest('hex');
  const receipt = {
    schema: 1,
    sourceCommit,
    passed: [
      'npm test',
      'node scripts/sync-llms.mjs --check',
      'astro build',
      'node scripts/update-sitemap.mjs',
      'node scripts/check-site.mjs',
    ],
    packageSha256: await sha256(new URL('../package.json', import.meta.url)),
    sitemapIndexSha256: await sha256(new URL('sitemap-index.xml', dist)),
  };
  await mkdir(dir, { recursive: true });
  await writeFile(marker, JSON.stringify(receipt, null, 2) + '\n', { flag: 'wx' });
}
