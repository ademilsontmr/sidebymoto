// The recalls of every bike on the site, from the government (NHTSA). Runs every week in .github/workflows/recalls.yml.
// Two files: the one NHTSA publishes every day with each recall by make, model and year, and the Department of Transportation's, which has a short title for each.
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createInterface } from 'node:readline';
const FILE = 'https://static.nhtsa.gov/odi/ffdd/rcl/FLAT_RCL_POST_2010.zip';
/** Names the government uses that are not the model's: Harley-Davidson files its bikes by code, and some brands by version. */
const ALSO = {
  'harley-davidson-nightster': ['RH975'], 'harley-davidson-sportster-s': ['RH1250S'], 'harley-davidson-street-bob': ['FXBB'], 'harley-davidson-low-rider-s': ['FXLRS'], 'harley-davidson-fat-boy': ['FLFB'],
  'harley-davidson-heritage-classic': ['FLHC'], 'harley-davidson-street-glide': ['FLHX'], 'harley-davidson-road-glide': ['FLTRX'], 'harley-davidson-pan-america-1250': ['RA1250S'],
  'honda-africa-twin': ['CRF1100L', 'CRF1100', 'CRF1100A', 'AFRICA TWIN'], 'honda-gold-wing': ['GL1800', 'GL1800B', 'GOLD WING', 'GOLDWING'], 'honda-rebel-500': ['CMX500', 'CMX500A'], 'honda-rebel-1100': ['CMX1100', 'CMX1100A'],
  'honda-xl750-transalp': ['XL750', 'TRANSALP'], 'honda-cb1000-hornet-sp': ['CB1000', 'CB1000 HORNET', 'CB1000SP'], 'honda-cbr600rr': ['CBR600', 'CBR600RA'], 'honda-cbr500r': ['CBR500RA'], 'honda-cb650r': ['CB650', 'CB650RA'], 'honda-nx500': ['NX500A'],
  'suzuki-hayabusa': ['GSX1300R', 'GSX1300RR', 'GSX-1300R'], 'suzuki-v-strom-800': ['DL800', 'V-STROM 800DE'], 'ktm-390-adventure': ['390 ADVENTURE X'], 'triumph-street-triple': ['STREET TRIPLE 765 RS', 'STREET TRIPLE RS', 'STREET TRIPLE 765'], 'triumph-tiger-900': ['TIGER 900 GT PRO', 'TIGER 900 GT'],
  'yamaha-bolt-r-spec': ['BOLT'], 'yamaha-yzf-r3': ['YZFR3'], 'yamaha-yzf-r7': ['YZFR7'], 'yamaha-yzf-r9': ['YZFR9'], 'ducati-monster': ['MONSTER+'], 'royal-enfield-himalayan-450': ['HIMALAYAN'],
};
/** The names one of our bikes can have there. The version counts too, and spaces and hyphens change from one recall to the next. */
export const names = (c) => [...new Set([c.model, ...(ALSO[c.id] ?? [])].flatMap((m) => [m, `${m} ABS`, m.replaceAll('-', ' '), m.replaceAll(' ', ''), m.replace(/^([A-Z]) (\d)/, '$1$2')]).map((x) => x.toUpperCase()))];
export const plain = (s) => s.replace(/\s*\/?\s*FMVSS.*$/i, '').replace(/^do not drive:\s*/i, '').trim().toLowerCase().replace(/^./, (x) => x.toUpperCase()).replace(/\babs\b/i, 'ABS');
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
  if (!wanted.length) throw new Error(`No recall for any bike: the file must have changed`);
  const where = encodeURIComponent(`nhtsa_id in (${wanted.map((x) => `'${x}'`).join(',')})`);
  const r = await fetch(`https://data.transportation.gov/resource/6axg-epim.json?$limit=5000&$where=${where}`, { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`Titles: answers ${r.status}`);
  const info = new Map((await r.json()).map((x) => [x.nhtsa_id, x])), lost = wanted.filter((x) => !info.has(x));
  if (lost.length) throw new Error(`No title for ${lost.join(', ')}`);
  const out = Object.fromEntries(bikes.map((c) => [c.id, [...ids[c.id]].map((x) => { const i = info.get(x); return { id: x, date: i.report_received_date.slice(0, 10), what: plain(i.subject), risk: i.consequence_summary, ...(i.do_not_drive === 'Yes' && { stop: true }) }; }).sort((a, b) => b.date.localeCompare(a.date))]));
  writeFileSync(new URL('../src/data/recalls.json', import.meta.url), `${JSON.stringify({ checked: new Date().toISOString().slice(0, 10), bikes: out }, null, 1)}\n`);
  console.log(`recalls: ${wanted.length} for ${bikes.length} bikes, ${bikes.filter((c) => !out[c.id].length).length} bikes without one`);
}
