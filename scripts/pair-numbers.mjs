// The numbers a comparison says that are not in the records of its two bikes. The tests of the site and the daily check use this same rule,
// so the writer hears about a problem before sending, not after.
const nums = (t) => (t.match(/\d[\d,]*(\.\d+)?/g) ?? []).map((x) => +x.replace(/,/g, ''));
export function strange(p, bikes) {
  const two = [p.a, p.b].map((id) => bikes.find((c) => c.id === id)), ok = new Set(two.flatMap((c) => nums(JSON.stringify({ ...c, photo: '', sources: '', photoBox: '' }))));
  for (const k of Object.keys(two[0])) if (typeof two[0][k] === 'number' && typeof two[1][k] === 'number') ok.add(+Math.abs(two[0][k] - two[1][k]).toFixed(1));
  // The gap between two prices of the records, such as two versions with ABS, and what a note of the same brand says.
  const big = [...ok].filter((n) => n > 4000); for (const x of big) for (const y of big) ok.add(Math.abs(x - y));
  for (const c of bikes) if (two.some((x) => x.make === c.make)) nums(c.notes.join(' ')).forEach((n) => ok.add(n));
  const t = [p.summary, ...p.pickA, ...p.pickB, ...p.text.flat()].join(' ').replace(/(under|a little over) \$?[\d,]+/g, '').replace(/MT-\d+|R\d\b|E-Clutch|ZX-6R|Z\d+|[A-Z]+\d+\w*|\b(390|990|400|500|650|1100|350|450|117|112|900|1300|1250|600s)\b/g, '');
  return nums(t).filter((n) => !ok.has(n) && n > 4);
}
