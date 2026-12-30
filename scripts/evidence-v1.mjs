// Byte-pinned, immutable public evidence snapshot. Changing any byte in v1,
// including a source URL, qualifier or label, requires independent explicit
// review/approval. Do not silently refresh either pin or treat it as automatic
// factual verification: the reviewed source records remain authoritative.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export const EVIDENCE_PINS = Object.freeze({
  'v1.json': '07aa93f485bf9e94cecff9c2965091f02c1462e9c792d63254ffd2f3683cb606',
  'v1.schema.json': '964d25903e874d298b59a19d641e0f1dc2ae3fa555949be6afa2337de3f47b20',
});

export function assertReviewedEvidenceBytes(name, bytes) {
  assert(Object.hasOwn(EVIDENCE_PINS, name), 'Unknown evidence asset');
  assert(Buffer.isBuffer(bytes), 'Evidence gate requires original bytes');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), EVIDENCE_PINS[name],
    'Evidence snapshot bytes changed; independent source review and explicit approval required');
  // Parse only after the exact-byte approval gate. Any duplicate key, altered
  // number, control, markup or other changed content fails that gate before parse.
  // Do not render any evidence field as HTML.
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

export async function checkEvidenceAssets(directory) {
  const files = Object.keys(EVIDENCE_PINS);
  for (const name of files) {
    assertReviewedEvidenceBytes(name, await readFile(new URL(name, directory)));
  }
  return files.length;
}
