// The recalls of every bike on the site, from the government (NHTSA). Runs every week in .github/workflows/recalls.yml.
// Two files: the one NHTSA publishes every day with each recall by make, model and year, and the Department of Transportation's, which has a short title for each.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
const FILE = 'https://static.nhtsa.gov/odi/ffdd/rcl/FLAT_RCL_POST_2010.zip';
/** Bikes the government files under the engine or body, not the model. */
const ALSO = {
  'bmw-3-series': ['330i'], 'bmw-4-series': ['430i'], 'bmw-5-series': ['530i'], 'bmw-i4': ['i4 eDrive40'],
  'mercedes-benz-c-class': ['C 300'], 'mercedes-benz-e-class': ['E 350'], 'mercedes-benz-cla': ['CLA 250+ (EV)'], 'mercedes-benz-gla': ['GLA 250'],
  'mercedes-benz-glc': ['GLC 300'], 'mercedes-benz-gle': ['GLE 350 4MATIC'], 'mercedes-benz-gls': ['GLS 450 4MATIC'],
  'volvo-xc40': ['XC40MHEV'], 'volvo-xc60': ['XC60MHEV'], 'volvo-xc90': ['XC90MHEV', 'redundant XC90MHEV'],
  'gmc-hummer-ev': ['Hummer EV Pickup'], 'gmc-sierra-2500hd': ['Sierra 2500'], 'mini-countryman': ['Countryman S ALL4'], 'mini-countryman-electric': ['Countryman SE ALL4'],
};
/** The names one of our bikes can have there. A hybrid has a name of its own, so a gas bike does not get the hybrid's recalls. Some names lose the hyphen ("Mustang Mach E"). */
export const names = (c) => [c.model, ...(ALSO[c.id] ?? []), ...(c.model.includes('-') ? [c.model.replaceAll('-', ' ')] : []), ...(/gas|electric/.test(c.powertrain) ? [] : [`${c.model} Hybrid`])].flatMap((m) => ['', ' Sedan', ' 4DR', ' Gas', ' Crew Cab'].map((x) => (m + x).toUpperCase()));
export const plain = (s) => s.replace(/\s*\/?\s*FMVSS.*$/i, '').replace(/^do not drive:\s*/i, '').trim().toLowerCase().replace(/^./, (x) => x.toUpperCase());
if (import.meta.main) {
  const bikes = JSON.parse(readFileSync(new URL('../src/data/bikes.json', import.meta.url))), dir = mkdtempSync(`${tmpdir()}/recalls-`), ids = Object.fromEntries(bikes.map((c) => [c.id, new Set()]));
  try {
    execFileSync('curl', ['-sSfL', '--retry', '3', '--max-time', '240', '-o', `${dir}/r.zip`, FILE]);
    const mine = new Map(); for (const c of bikes) for (const m of names(c)) mine.set(`${c.make.toUpperCase()}|${m}|${c.year}`, c.id);
    let lines = 0; const zip = spawn('unzip', ['-p', `${dir}/r.zip`]);
    for await (const l of createInterface({ input: zip.stdout })) { lines++; const f = l.split('\t'), id = mine.get(`${f[2]}|${f[3]}|${f[4]}`); if (id && /^\d\dV/.test(f[1])) ids[id].add(f[1]); }
    if (lines < 200000) throw new Error(`The file has only ${lines} lines`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const wanted = [...new Set(Object.values(ids).flatMap((s) => [...s]))];
  if (wanted.length < 30) throw new Error(`Only ${wanted.length} recalls for all bikes: the file must have changed`);
  const where = encodeURIComponent(`nhtsa_id in (${wanted.map((x) => `'${x}'`).join(',')})`);
  const r = await fetch(`https://data.transportation.gov/resource/6axg-epim.json?$limit=5000&$where=${where}`, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`Titles: answers ${r.status}`);
  const info = new Map((await r.json()).map((x) => [x.nhtsa_id, x])), lost = wanted.filter((x) => !info.has(x));
  if (lost.length) throw new Error(`No title for ${lost.join(', ')}`);
  const out = Object.fromEntries(bikes.map((c) => [c.id, [...ids[c.id]].map((x) => { const i = info.get(x); return { id: x, date: i.report_received_date.slice(0, 10), what: plain(i.subject), risk: i.consequence_summary, ...(i.do_not_drive === 'Yes' && { stop: true }) }; }).sort((a, b) => b.date.localeCompare(a.date))]));
  writeFileSync(new URL('../src/data/recalls.json', import.meta.url), `${JSON.stringify({ checked: new Date().toISOString().slice(0, 10), bikes: out }, null, 1)}\n`);
  console.log(`recalls: ${wanted.length} for ${bikes.length} bikes, ${bikes.filter((c) => !out[c.id].length).length} bikes without one`);
}
