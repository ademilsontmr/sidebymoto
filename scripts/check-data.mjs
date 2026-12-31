// Stops the build when a bike or a comparison holds something that cannot be right.
import { readFileSync } from 'node:fs';
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url)));
const bikes = read('bikes.json'), pairs = read('pairs.json'), bad = [];
const range = { msrp: [2500, 60000], destination: [200, 1500], cc: [100, 2500], cylinders: [1, 6], hp: [8, 240], torque: [7, 180], seatHeight: [24, 39], weight: [220, 950], fuelCapacity: [1.5, 9], mpg: [25, 120], wheelbase: [48, 72], groundClearance: [3, 13], frontTravel: [2, 13], rearTravel: [1.5, 13] };
const groups = ['Sport bikes', 'Naked bikes', 'Cruisers', 'Adventure bikes', 'Touring bikes'], proof = JSON.parse(readFileSync(new URL('../data/proof.json', import.meta.url)));
const ids = new Set();
for (const c of bikes) {
  if (ids.has(c.id)) bad.push(`${c.id}: repeated`); ids.add(c.id);
  if (/TEST/.test(JSON.stringify(c))) bad.push(`${c.id}: test data`);
  for (const [k, [lo, hi]] of Object.entries(range)) if (c[k] != null && !(typeof c[k] === 'number' && c[k] >= lo && c[k] <= hi)) bad.push(`${c.id}: ${k} = ${c[k]}`);
  for (const k of ['make', 'model', 'version', 'year', 'group', 'engine', 'cc', 'weight', 'weightKind', 'seatHeight', 'msrp']) if (c[k] == null) bad.push(`${c.id}: no ${k}`);
  if (!groups.includes(c.group)) bad.push(`${c.id}: unknown type ${c.group}`);
  // No number without the passage it was read from.
  for (const k of Object.keys(range)) if (c[k] != null && !proof[c.id]?.[k]) bad.push(`${c.id}: no proof for ${k}`);
  for (const u of Object.values(c.sources)) if (!/^https:\/\//.test(u)) bad.push(`${c.id}: source ${u}`);
}
const seen = new Set();
for (const p of pairs) { for (const k of ['a', 'b']) if (!ids.has(p[k])) bad.push(`pair: unknown ${p[k]}`); const key = [p.a, p.b].sort().join(); if (seen.has(key)) bad.push(`pair repeated: ${key}`); seen.add(key); if (p.summary.length > 165) bad.push(`${key}: summary ${p.summary.length} characters`); }
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`data ok: ${bikes.length} bikes, ${pairs.length} comparisons`);
