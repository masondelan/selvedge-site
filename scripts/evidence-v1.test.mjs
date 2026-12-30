import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertReviewedEvidenceBytes, checkEvidenceAssets } from './evidence-v1.mjs';

const evidence = new URL('../public/evidence/', import.meta.url);
const src = await readFile(new URL('v1.json', evidence));
const schema = await readFile(new URL('v1.schema.json', evidence));

test('reviewed v1 JSON and schema are exact bytes', async () => {
  assert.equal(await checkEvidenceAssets(evidence), 2);
  const data = assertReviewedEvidenceBytes('v1.json', src);
  assert.equal(data.schema_version, 1);
  assert.equal(data.records.length, 4);
  assert.equal(data.records.reduce((n, r) => n + r.measurements.length, 0), 26);
  assert.equal(assertReviewedEvidenceBytes('v1.schema.json', schema).title, 'Selvedge public evidence catalog v1');
});

const altered = [
  ['swapped labels', d => {const m=d.records[1].measurements; [m[0].condition,m[1].condition]=[m[1].condition,m[0].condition];}],
  ['renamed metric', d => {d.records[0].measurements[0].name='security guarantees';}],
  ['arbitrary same-host URL', d => {d.records[0].source_receipts[0].url='https://github.com/masondelan/selvedge/issues/999';}],
  ['false producer', d => {d.records[0].producer='Independent certification body';}],
  ['false scope', d => {d.records[0].scope='All production deployments audited';}],
  ['false date', d => {d.records[0].observed_on='2027-01-01';}],
  ['contradicted limitations', d => {d.records[0].limitations=['Certified secure'];}],
  ['markup injection', d => {d.records[0].scope='<script>alert(1)</script>'; }],
  ['private path', d => {d.records[0].method='/tmp/private/project';}],
  ['URL whitespace', d => {d.records[0].source_receipts[0].url=' '+d.records[0].source_receipts[0].url;}],
  ['bidi control', d => {d.records[0].scope+='\u202e';}],
  ['lone surrogate', d => {d.records[0].scope+='\ud800';}],
  ['wrong denominator', d => {d.records[1].measurements[0].denominator=60;}],
  ['future review date', d => {d.reviewed_on='2027-01-01';}],
  ['wrong version', d => {d.records[3].versions=['0.3.22'];}],
  ['new unauthorized record', d => {d.records.push({...d.records[0],id:'hostedmcp-0-3-22'});}],
  ['removed negative result', d => {d.records[3].measurements.shift();}],
  ['incorrect result', d => {d.records[0].measurements[0].value=9;}],
  ['deleted scope limitation', d => {d.records[0].limitations.splice(1,1);}],
  ['wrong comparator', d => {d.records[3].comparator='no competitor compared';}],
];
for (const [label, mutate] of altered) test('v1 rejects '+label, () => {
  const changed=JSON.parse(src.toString('utf8')); mutate(changed);
  assert.throws(()=>assertReviewedEvidenceBytes('v1.json',Buffer.from(JSON.stringify(changed,null,2)+'\n')), /independent source review/);
});

for (const [label, literal] of [
  ['duplicate key','{"schema_version":2,"schema_version":1}'],
  ['nonfinite literal','{"value":1e999}'],
  ['invalid JSON','{'],
  ['raw control','{"value":"\u0001"}'],
]) test('v1 rejects raw '+label, () => {
  assert.throws(()=>assertReviewedEvidenceBytes('v1.json',Buffer.from(literal)),/independent source review/);
});
test('v1 rejects invalid UTF-8, whitespace-only byte changes, schema edits and unknown assets',()=>{
  for(const changed of [Buffer.concat([src,Buffer.from([0xff])]),Buffer.concat([src,Buffer.from(' ')])])
    assert.throws(()=>assertReviewedEvidenceBytes('v1.json',changed),/independent source review/);
  assert.throws(()=>assertReviewedEvidenceBytes('v1.schema.json',Buffer.concat([schema,Buffer.from('\n')])),/independent source review/);
  assert.throws(()=>assertReviewedEvidenceBytes('other.json',src),/Unknown evidence asset/);
});
