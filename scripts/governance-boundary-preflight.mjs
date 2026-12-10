import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const reviewed = await readFile(new URL('../base44/functions/getReviewedKnowledge/entry.ts', import.meta.url), 'utf8');
const clinical = await readFile(new URL('../base44/functions/getClinicalEvidence/entry.ts', import.meta.url), 'utf8');
const governed = await readFile(new URL('../base44/functions/getGovernedKnowledge/entry.ts', import.meta.url), 'utf8');
const analysis = await readFile(new URL('../src/lib/generateAnalysis.js', import.meta.url), 'utf8');

assert.doesNotMatch(reviewed, /KnowledgeEntry\.list/);
assert.doesNotMatch(clinical, /KnowledgeEntry\.list/);
assert.match(reviewed, /entries:\s*\[\]/);
assert.match(clinical, /entries:\s*\[\]/);
assert.match(clinical, /ClinicalEntry\.list/);
assert.match(clinical, /buildClinicalMetadataOptions\(legacyEntries(?: as any\[\])?\)/);
assert.match(governed, /hasCurrentVerifiedApproval\(/);
assert.match(governed, /hasTraceableClaim\(claim, source\)/);
assert.match(analysis, /No reviewed clinical evidence is available for this selection\./);
assert.match(analysis, /kind:\s*"insufficient_evidence"/);

console.log('Governance boundary preflight passed.');
console.log('- Legacy KnowledgeEntry is withheld by both clinical endpoints.');
console.log('- ClinicalEntry remains selector-label data only.');
console.log('- KnowledgeClaim retrieval remains behind the credential/evidence gate.');
console.log('- Personalized analysis stops before the LLM without reviewed clinical rows.');
