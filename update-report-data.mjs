import { createHash } from 'node:crypto';
import { readFile, writeFile, rename } from 'node:fs/promises';

// Run from the repository root, after the existing source collectors.
const files = {
  'seoul.candidates': 'data/seoul/candidates.json',
  'seoul.meta': 'data/seoul/meta.json',
  'seoul.naver': 'data/seoul/commute_naver.json',
  'seoul.trend': 'data/seoul/trend.json',
  'seoul.childcare': 'data/seoul/childcare.json',
  'seoul.market': 'data/seoul/market.json',
  'seoul.marketHistory': 'data/seoul/market-history.json',
  'seoul.marketPeriods': 'data/seoul/market-periods.json',
  'projects.zones': 'data/projects/zones.json',
  'projects.boundaries': 'data/projects/boundaries.geojson',
  'projects.meta': 'data/projects/meta.json'
};
const file = 'data.json';
const before = await readFile(file, 'utf8');
const bundle = JSON.parse(before);
if (bundle.version !== 1 || !bundle.legacy || !bundle.seoul || !bundle.projects) throw new Error('Unsupported data.json');
bundle.sourceDigests ??= {};
for (const [field, path] of Object.entries(files)) {
  const value = JSON.parse(await readFile(path, 'utf8'));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid ' + path);
  if (field === 'seoul.candidates' && !Array.isArray(value.items)) throw new Error('Invalid candidates');
  if (field === 'projects.boundaries' && !Array.isArray(value.features)) throw new Error('Invalid project boundaries');
  const digest = createHash('sha256').update(JSON.stringify(value)).digest('hex');
  if (bundle.sourceDigests[field] === digest) continue;
  const [group, key] = field.split('.');
  bundle[group][key] = value;
  bundle.sourceDigests[field] = digest;
}
const after = JSON.stringify(bundle) + '\n';
if (after !== before) {
  await writeFile(file+'.tmp', after);
  await rename(file+'.tmp', file);
  console.log('Updated ' + file);
} else console.log(file + ' unchanged');
