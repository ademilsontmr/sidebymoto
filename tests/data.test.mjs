import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
registerHooks({ load: (url, ctx, next) => (url.endsWith('.json') ? { format: 'json', source: readFileSync(new URL(url)), shortCircuit: true } : next(url, ctx)) });
const { bikes, byId, pairs, HERO } = await import('../src/lib/data.ts');
const { LOGOS, SECTIONS, tableHtml, winners } = await import('../src/lib/specs.ts');
const { FILTERS, counts, matches } = await import('../src/lib/find.ts');
const { faq } = await import('../src/lib/faq.ts');
const { match, wordsOf } = await import('../src/lib/words.ts');
const row = (k) => SECTIONS.flatMap((s) => s.rows).find((r) => r.key === k), bike = (o) => ({ id: 'x', make: 'M', model: 'X', year: 2026, version: 'V', weightKind: 'ready to ride', ...o });
const nums = (t) => (t.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((x) => +x.replace(/,/g, ''));
test('every number in a comparison comes from the records of its two bikes', () => {
  const bad = [];
  for (const p of pairs) {
    const two = [byId(p.a), byId(p.b)], ok = new Set(two.flatMap((c) => nums(JSON.stringify({ ...c, photo: '', sources: '', photoBox: '' }))));
    for (const k of Object.keys(two[0])) if (typeof two[0][k] === 'number' && typeof two[1][k] === 'number') ok.add(+Math.abs(two[0][k] - two[1][k]).toFixed(1));
    // The gap between two prices of the records, such as two versions with ABS, and what a note of the same brand says.
    const big = [...ok].filter((n) => n > 4000); for (const x of big) for (const y of big) ok.add(Math.abs(x - y));
    for (const c of bikes) if (two.some((x) => x.make === c.make)) nums(c.notes.join(' ')).forEach((n) => ok.add(n));
    const t = [p.summary, ...p.pickA, ...p.pickB, ...p.text.flat()].join(' ').replace(/(under|a little over) \$?[\d,]+/g, '').replace(/MT-\d+|R\d\b|E-Clutch|ZX-6R|Z\d+|[A-Z]+\d+\w*|\b(390|990|400|500|650|1100|350|450|117|112|900|1300|1250|600s)\b/g, '');
    for (const n of nums(t)) if (!ok.has(n) && n > 4) bad.push(`${p.a} vs ${p.b}: ${n}`);
  }
  assert.deepEqual(bad, []);
});
test('a weight without fuel is never ranked against a full one', () => { assert.deepEqual(winners(row('weight'), [bike({ weight: 400 }), bike({ weight: 380, weightKind: 'no fuel' })]), []); assert.deepEqual(winners(row('weight'), [bike({ weight: 400 }), bike({ weight: 380 })]), [1]); });
test('a seat height never wins', () => assert.deepEqual(winners(row('seatHeight'), [bike({ seatHeight: 30 }), bike({ seatHeight: 34 })]), []));
test('a missing number has no winner, and text is escaped', () => { assert.deepEqual(winners(row('hp'), [bike({ hp: 90 }), bike({ hp: null })]), []); assert.ok(!tableHtml([bike({ engine: '<b>x' })]).includes('<b>x')); });
test('every bike falls in one option of price, type, seat, engine and weight', () => { for (const k of ['price', 'type', 'seat', 'engine', 'weight']) { const f = FILTERS.find((x) => x.key === k); for (const c of bikes) assert.equal(f.options.filter(([, , fits]) => fits(c)).length, 1, `${k}: ${c.id}`); } });
test('the count of an option is what choosing it gives', () => { const chosen = { type: 'Cruisers', price: '7' }; for (const x of FILTERS) counts(bikes, chosen, x).forEach((n, i) => assert.equal(matches(bikes, { ...chosen, [x.key]: x.options[i][0] }).length, n)); });
test('questions have no gaps', () => { for (const p of pairs) for (const [q, a] of faq(byId(p.a), byId(p.b))) assert.ok(!/undefined|null|NaN|  /.test(q + a), q + a); });
const find = (q) => bikes.map((c) => [match(wordsOf(c), q), c]).filter(([n]) => n >= 0).sort((a, b) => a[0] - b[0]).map(([, c]) => c.id);
test('ways of typing a bike', () => { for (const [q, id] of [['mt07', 'yamaha-mt-07'], ['MT 07', 'yamaha-mt-07'], ['r7', 'yamaha-yzf-r7'], ['rebel 500', 'honda-rebel-500'], ['ninja 500', 'kawasaki-ninja-500'], ['gs 1300', 'bmw-r-1300-gs'], ['zx6r', 'kawasaki-ninja-zx-6r'], ['harley street glide', 'harley-davidson-street-glide'], ['tenere', 'yamaha-tenere-700']]) assert.equal(find(q)[0], id, `${q}: ${find(q).slice(0, 3)}`); for (const c of bikes) assert.equal(find(`${c.make} ${c.model}`)[0], c.id); });
test('the list of logos matches the files', () => assert.deepEqual([...LOGOS].sort(), readdirSync(new URL('../public/makes', import.meta.url)).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).sort()));
