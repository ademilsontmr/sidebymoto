// The daily routine (docs/daily.md): two bikes, one news story, one guide and one correction. Used by the writer and by .github/workflows/daily.yml.
//   today              the job of this run and what came out today
//   next               the page to correct
//   read <url> [words] the text of a source exactly as the checker sees it, around the words
//   photo <url>        checks a studio photo and saves it as daily/photo.png
//   check              prints OK or every problem of the files in daily/ (exit 1)
//   register           puts them into the site and writes daily/log.json
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { opinions } from './opinion.mjs';
import { check as checkAbout, texts as abouts } from './check-about.mjs';
import { strange } from './pair-numbers.mjs';
import { box } from './photo-box.mjs';
import { converts, maker, official, open, photoHost, plain } from './sources.mjs';

const root = new URL('..', import.meta.url).pathname, at = (f) => root + f;
const json = (f) => JSON.parse(readFileSync(at(f), 'utf8')), save = (f, v) => writeFileSync(at(f), JSON.stringify(v, null, 1) + '\n');
const NY = (o) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York', ...o }).format(process.env.NOW ? new Date(process.env.NOW) : new Date());
export const PLAN = [['06', 'bike'], ['07', 'bike'], ['08', 'news'], ['09', 'guide'], ['10', 'fix']];
const GROUPS = ['Sport bikes', 'Naked bikes', 'Cruisers', 'Adventure bikes', 'Touring bikes'];
const NUMBERS = ['msrp', 'destination', 'cc', 'cylinders', 'hp', 'torque', 'seatHeight', 'weight', 'fuelCapacity', 'mpg', 'wheelbase', 'groundClearance', 'frontTravel', 'rearTravel'];
const OFFERED = ['abs', 'tractionControl', 'cruise', 'quickshifter'], WORDS = ['version', 'engine', 'cooling', 'hpFrom', 'transmission', 'finalDrive', 'mpgFrom', 'frontTire', 'rearTire', 'frontBrake', 'display', 'warranty'];
const REQUIRED = ['id', 'year', 'make', 'model', 'version', 'group', 'power', 'msrp', 'engine', 'cc', 'cylinders', 'cooling', 'transmission', 'finalDrive', 'seatHeight', 'weight', 'weightKind', 'fuelCapacity', 'wheelbase', 'frontTire', 'rearTire', 'frontBrake', 'abs', 'warranty', 'photo'];
const KEYS = new Set([...REQUIRED, ...NUMBERS, ...OFFERED, ...WORDS, 'notes', 'sources', 'photoYear', 'photoBox']);

/** The numbers written in a text, without thousands separators: "$30,920 and 1.5L" -> 30920, 1.5 */
export const numbers = (s) => [...plain(s).replace(/(\d),(?=\d{3}(?!\d))/g, '$1').matchAll(/\d+(?:\.\d+)?/g)].map(([n]) => String(+n));
const words = (s) => plain(s).toLowerCase().match(/[a-z0-9$%.']+/g) ?? [];
const runs = (s, n) => { const w = words(s); return new Set(w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' '))); };
const prose = (md) => md.replace(/^---.*?\n---\n/s, '').replace(/\]\([^)]*\)/g, ']').replace(/[#|*[\]>-]/g, ' ');
const pairText = (p) => [p.summary, ...p.pickA, ...p.pickB, ...p.text.flat()].join('\n');
const slugOf = (p) => `${p.a}-vs-${p.b}`;
const articles = () => ['news', 'guides'].flatMap((k) => readdirSync(at(`src/content/${k}`)).filter((f) => f.endsWith('.md')).map((f) => { const md = readFileSync(at(`src/content/${k}/${f}`), 'utf8'); return { kind: k, slug: f.slice(0, -3), path: `/${k}/${f.slice(0, -3)}/`, md, head: parse(md.split(/^---$/m)[1]) }; }));
const values = (c) => new Set(numbers(JSON.stringify({ ...c, sources: null, photo: null, photoBox: null, photoYear: null })).concat(c.msrp && c.destination ? [String(c.msrp + c.destination)] : [], c.mpg && c.fuelCapacity ? [String(Math.round((c.mpg * c.fuelCapacity) / 5) * 5)] : []));
const FILES = ['bike.json', 'news.json', 'news.md', 'guide.json', 'guide.md', 'fix.json', 'fix.md', 'about.md'];

/** What came out today and the job of this run. */
export function plan(log, date = NY({ dateStyle: 'short' }), hour = NY({ hour: '2-digit' }).slice(0, 2)) {
  const done = log.filter((x) => x.date === date), left = PLAN.map(([h, kind]) => ({ h, kind }));
  for (const x of done) { const i = left.findIndex((s) => s.kind === x.kind); if (i >= 0) left.splice(i, 1); }
  const mine = PLAN.find(([h]) => h === hour);
  if (mine) return { done, job: left.some((s) => s.h === hour) || (mine[1] === 'bike' && left.some((s) => s.kind === 'bike')) ? mine[1] : null };
  return { done, job: left[0]?.kind ?? null }; // the last run of the day makes up for one that failed
}
/** The page to correct: two bikes for each article, the ones never checked first, and among them the weakest sources. */
export function nextFix(log, bikes, reads) {
  const fixes = log.filter((x) => x.kind === 'fix'), last = (p) => log.filter((x) => x.path === p).at(-1)?.date ?? '';
  const weak = (c) => Object.values(c.sources).filter((u) => !official(u)).length;
  const list = fixes.length % 3 === 2 ? reads.map((a) => ({ path: a.path, last: last(a.path) || a.head.date, w: 0 })) : bikes.map((c) => ({ path: `/bikes/${c.id}/`, last: last(`/bikes/${c.id}/`), w: weak(c) }));
  return list.sort((a, b) => a.last.localeCompare(b.last) || b.w - a.w)[0].path;
}

/** Opens every source again and looks for each quote in it. Returns the numbers that are proven. */
async function prove(proof, bad) {
  const proven = new Map(), texts = [], good = [];
  if (!Array.isArray(proof) || !proof.length) { bad.push('no proof'); return { proven, texts, good }; }
  await Promise.all(proof.map(async (p, i) => {
    const q = plain(p.quote ?? '');
    if (q.length < 8 || q.length > 400) return bad.push(`proof ${i + 1}: the quote needs 8 to 400 characters`);
    let page; try { page = await open(p.url); } catch (e) { return bad.push(`proof ${i + 1}: ${p.url} did not open (${e.message}). Use another source`); }
    texts.push(page);
    if (!page.text.toLowerCase().includes(q.toLowerCase())) return bad.push(`proof ${i + 1}: this is not in ${p.url}: "${q.slice(0, 120)}"`);
    good.push(p);
    for (const n of numbers(q)) (proven.get(n) ?? proven.set(n, []).get(n)).push(p);
  }));
  return { proven, texts, good };
}
/** Sums that the text may use: "36445 - 34540 = 1905", with both numbers proven. */
function sums(list, known, bad) {
  for (const s of list ?? []) {
    const m = String(s).match(/^([\d.]+) ([-+*/]) ([\d.]+) = ([\d.]+)$/); if (!m) { bad.push(`math: write "a - b = c", not "${s}"`); continue; }
    const [, a, o, b, c] = m, r = { '-': a - b, '+': +a + +b, '*': a * b, '/': a / b }[o], places = (c.split('.')[1] ?? '').length;
    if (!known.has(String(+a)) || !(known.has(String(+b)) || (['*', '/'].includes(o) && [100, 1000, 12].includes(+b)))) bad.push(`math: a number of "${s}" is not proven`);
    else if (Math.abs(r - c) > 0.5 / 10 ** places + 1e-9) bad.push(`math: "${s}" is wrong`); else known.add(String(+c));
  }
}
const free = (n) => /^20(2[4-9]|3\d)$/.test(n) || (Number.isInteger(+n) && +n <= 10); // years and small counts
const missing = (text, known) => [...new Set(numbers(text))].filter((n) => !known.has(n) && !free(n));

const STOCK = /\b(delve|game[- ]changer|in today's|look no further|when it comes to|it's worth noting|in conclusion|whether you're|elevate your|navigate the|unlock|seamless|cutting-edge|boasts|testament to|bustling|ever-evolving|buckle up)\b/i;
function style(name, text, bad) {
  if (/[—–]/.test(text)) bad.push(`${name}: no long dashes`);
  const m = text.match(STOCK); if (m) bad.push(`${name}: stock phrase "${m[0]}"`);
  if (/\b(as an ai|language model|i cannot|lorem)\b/i.test(text) || /\b(TODO|TEST)\b/.test(text)) bad.push(`${name}: text that does not belong on the site`);
}
const MIN_WORDS = 900;
/** Signs of a text that does not read like a person talking to another. */
export function natural(body, bad) {
  const parts = body.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !/^(#|\||[-*] |\d+\. )/.test(p)), sentences = parts.flatMap((p) => prose(p).split(/(?<=[.?!])\s+(?=[A-Z"$])/)).filter((s) => words(s).length);
  for (const p of parts) if (words(prose(p)).length > 85) bad.push(`tone: paragraph of ${words(prose(p)).length} words, split it: "${p.slice(0, 60)}"`);
  for (const s of sentences) if (words(s).length > 38) bad.push(`tone: sentence of ${words(s).length} words: "${s.slice(0, 80)}"`);
  sentences.forEach((s, i) => { const w = words(s)[0]; if (i > 1 && w === words(sentences[i - 1])[0] && w === words(sentences[i - 2])[0]) bad.push(`tone: three sentences in a row start with "${w}": "${s.slice(0, 60)}"`); });
  const bullets = (body.match(/^\s*([-*]|\d+\.) .*$/gm) ?? []).join(' '); if (words(bullets).length > words(prose(body)).length * 0.35) bad.push('tone: too much in lists, write it as text');
  const heads = [...body.matchAll(/^## (.*)$/gm)].map(([, h]) => h); if (heads.some((h) => /^(introduction|overview|conclusion|summary|final thoughts|key takeaways|the bottom line)$/i.test(h.trim()))) bad.push('tone: a heading must say what its section answers');
}
/** No sentence of ours twice, and nothing copied from a source. */
function original(name, text, others, texts, bad) {
  const mine = runs(text, 9);
  for (const o of others) { const hit = [...runs(o.text, 9)].find((r) => mine.has(r)); if (hit) bad.push(`${name}: also in ${o.name}: "${hit}"`); }
  const long = runs(text, 11);
  for (const { text: t } of texts) { const hit = [...runs(t, 11)].find((r) => long.has(r) && (r.match(/[a-z]{3,}/g) ?? []).length > 6); if (hit) bad.push(`${name}: copied from a source: "${hit}"`); }
}

const COUNT = { 1: 'single|one-cylinder|1-cylinder', 2: 'twins?|two-cylinder|2-cylinder|boxer', 3: 'triple|three-cylinder|3-cylinder', 4: 'four|four-cylinder|4-cylinder', 6: 'six|six-cylinder|6-cylinder' };
/** The proofs of one field that really show its value: as it is, converted from a metric unit, or, for cylinders, in words. */
export const shows = (proof, k, v) => (proof ?? []).filter((p) => p.fields?.includes(k) && (numbers(p.quote).includes(String(v)) || converts(k, v, p.from?.[k], p.quote) || (k === 'cylinders' && COUNT[v] && new RegExp(`\\b(?:v-|v|inline[- ]?|flat[- ]?|parallel[- ]?)?(?:${COUNT[v]})\\b`, 'i').test(plain(p.quote)))));

async function checkBike(d, S, bad, old) {
  const c = d.bike, { proven, texts, good } = await prove(d.proof, bad), loose = new Set(old ? d.unconfirmed ?? [] : []), hitsOf = (k) => shows(good, k, c[k]);
  for (const k of Object.keys(c)) if (!KEYS.has(k)) bad.push(`bike: unknown field ${k}`);
  for (const k of REQUIRED) if (c[k] == null && !(old && old[k] == null)) bad.push(`bike: no ${k}`);
  if (!old) {
    if (S.bikes.some((x) => x.id === c.id || (x.make === c.make && x.model === c.model))) bad.push(`bike: ${c.id} is already on the site`);
    if (c.id !== `${c.make} ${c.model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) bad.push('bike: the id must be make-model');
    if (!S.bikes.some((x) => x.make === c.make)) bad.push(`bike: the site has no page for the brand ${c.make}`);
    const has = NUMBERS.filter((k) => c[k] != null).length; if (has < 10) bad.push(`bike: only ${has} numbers. Choose a bike with more published data`);
  }
  if (!GROUPS.includes(c.group)) bad.push(`bike: group must be one of ${GROUPS.join(', ')}`);
  if (c.power !== 'gas') bad.push('bike: power is gas');
  if (!['ready to ride', 'no fuel'].includes(c.weightKind)) bad.push('bike: weightKind is "ready to ride" or "no fuel"');
  for (const k of OFFERED) if (c[k] != null && !['standard', 'optional', 'no'].includes(c[k])) bad.push(`bike: ${k} is standard, optional, no or null`);
  if (!old) for (const k of OFFERED) if (c[k] != null && !good.some((p) => p.fields?.includes(k))) bad.push(`${k} = ${c[k]}: no proof with "${k}" in its fields. If no source says it, use null`);
  if (c.year < 2026 || c.year > 2028) bad.push('bike: year');
  for (const k of NUMBERS) {
    if (c[k] == null) continue;
    const hits = hitsOf(k);
    if (loose.has(k)) { if (c[k] !== old[k]) bad.push(`${k}: a changed number cannot be unconfirmed`); continue; }
    if (!hits.length) bad.push(`${k} = ${c[k]}: no proof with this number and "${k}" in its fields (for a metric figure, add "from": { "${k}": "54 kW" })`);
    else if (['msrp', 'destination'].includes(k) && !hits.some((p) => maker(p.url)) && new Set(hits.map((p) => new URL(p.url).hostname)).size < 2) bad.push(`${k}: needs the maker's own page, or two different sites that agree`);
  }
  // Horsepower measured or converted outside the maker's US site is shown with a note that says so.
  if (c.hp != null && !c.hpFrom && !loose.has('hp') && !hitsOf('hp').some((p) => maker(p.url) && /\.com$/.test(new URL(p.url).hostname) && numbers(p.quote).includes(String(c.hp)))) bad.push('hpFrom: say where the horsepower comes from, such as "Yamaha Europe, converted from 54 kW"');
  if (c.mpg != null && !c.mpgFrom) bad.push('mpgFrom: say whose estimate it is');
  const own = new Set([...proven.keys(), ...NUMBERS.map((k) => String(c[k]))]), known = new Set([...proven.keys(), ...values(c)]);
  if (!Array.isArray(c.notes) || c.notes.length > 4) bad.push('notes: a list of up to 4');
  const said = [...WORDS.map((k) => c[k]), ...(c.notes ?? [])].filter((t) => t && !(old && JSON.stringify(old).includes(JSON.stringify(t)))).join('\n');
  for (const n of missing(said, own)) bad.push(`bike: ${n} in the texts of the record is not in any quote`);
  style('bike', said, bad);
  const src = Object.entries(c.sources ?? {}), quoted = new Set(d.proof?.map((p) => p.url));
  for (const k of ['price', 'specs']) if (!c.sources?.[k]) bad.push(`sources: no ${k}`);
  for (const [k, u] of src) if (!quoted.has(u) && !(old && loose.size)) bad.push(`sources.${k}: no proof comes from ${u}`);
  if (c.photo && c.photo !== old?.photo) { if (!photoHost(c.photo)) bad.push('photo: it must come from the maker'); else try { c.photoBox = (await box(c.photo)).box; } catch (e) { bad.push(`photo: ${e.message}`); } }
  // data/proof.json keeps, for every number, the address and the words it was read from.
  const kept = Object.fromEntries(NUMBERS.filter((k) => c[k] != null && !loose.has(k)).flatMap((k) => { const h = hitsOf(k), p = h.find((x) => maker(x.url)) ?? h[0]; return p ? [[k, [p.url, plain(p.quote)]]] : []; }));
  return { known, texts, kept, facts: Object.keys(kept).length };
}
function checkPair(p, S, bikes, bad, others, texts = [], was = null) {
  const name = `pair ${slugOf(p)}`, a = bikes.find((c) => c.id === p.a), b = bikes.find((c) => c.id === p.b);
  if (!a || !b || a === b) return bad.push(`${name}: unknown bike`);
  if ((p.summary?.length ?? 999) > 160 || p.pickA?.length !== 3 || p.pickB?.length !== 3 || !(p.text?.length >= Math.min(3, was?.text.length ?? 3))) return bad.push(`${name}: summary up to 160 characters, 3 facts for each bike and 3 sections or more`);
  const t = pairText(p), va = values(a), vb = values(b), known = new Set([...va, ...vb]);
  for (const k of NUMBERS) if (a[k] != null && b[k] != null) known.add(String(+Math.abs(a[k] - b[k]).toFixed(1)));
  known.add(String(Math.abs(a.msrp + (a.destination ?? NaN) - b.msrp - b.destination)));
  for (const n of missing(t, known)) bad.push(`${name}: ${n} is not in the records of the two bikes`);
  for (const n of strange(p, bikes)) bad.push(`${name}: the test of the site refuses ${n}, because no record of the two bikes has it. Say it with the numbers of the records`);
  if (words(t).length < Math.min(130, was ? words(pairText(was)).length * 0.9 : 130)) bad.push(`${name}: too short`);
  for (const o of new Set(opinions(t))) bad.push(`${name}: opinion: "${o}"`);
  style(name, t, bad); original(name, t, others, texts, bad);
}
const DATES = (d) => { const x = new Date(`${d}T12:00:00Z`), f = (o) => x.toLocaleDateString('en-US', { timeZone: 'UTC', ...o }), y = d.slice(0, 4), day = +d.slice(8); return [d, `${f({ month: 'long' })} ${day}, ${y}`, `${f({ month: 'short' })} ${day}, ${y}`, `${f({ month: 'short' })}. ${day}, ${y}`, `${day} ${f({ month: 'long' })} ${y}`, `${+d.slice(5, 7)}/${day}/${y}`, `${d.slice(5, 7)}/${d.slice(8)}/${y}`, d.replaceAll('-', '')]; };
async function checkArticle(kind, d, md, S, bad, old) {
  const m = md.match(/^---\n(.*?)\n---\n(.+)$/s); if (!m) { bad.push('article: no front matter'); return { facts: 0 }; }
  let head; try { head = parse(m[1]); } catch (e) { bad.push(`front matter: ${e.message}`); return { facts: 0 }; }
  const { proven, texts } = await prove(d.proof, bad), known = new Set(proven.keys()), body = m[2];
  if (!old) {
    if (!/^[a-z0-9]+(-[a-z0-9]+){2,9}$/.test(d.slug ?? '')) bad.push('slug: 3 to 10 words');
    if (S.reads.some((a) => a.slug === d.slug)) bad.push('slug: this article exists');
    const key = (s) => new Set(words(s).filter((w) => w.length > 3)), t = key(head.title ?? '');
    for (const a of S.reads) { const o = key(a.head.title), same = [...t].filter((w) => o.has(w)).length; if (same / Math.min(t.size, o.size) > 0.7) bad.push(`title: too close to ${a.path}`); }
  }
  if (!(head.title?.length <= 60) || !(head.description?.length >= 90 && head.description.length <= 155)) bad.push('title up to 60 characters, description 90 to 155');
  if (!(head.short?.length >= 2 && head.short.length <= 4)) bad.push('short: 2 to 4 lines');
  for (const id of head.bikes ?? []) { const c = S.bikes.find((x) => x.id === id); if (!c) bad.push(`bikes: unknown ${id}`); else values(c).forEach((v) => known.add(v)); }
  if (!head.bikes?.length) bad.push('bikes: at least one');
  if (/^# |<[a-z]/im.test(body)) bad.push('body: Markdown only, without the title and without HTML');
  sums(d.math, known, bad);
  const all = [head.title, head.description, ...(head.short ?? []), prose(md)].join('\n');
  for (const n of missing(all, known)) bad.push(`${n} is in the text but not in any quote`);
  const src = (head.sources ?? []).map((s) => s.url), quoted = new Set(d.proof?.map((p) => p.url));
  for (const u of src) if (!quoted.has(u)) bad.push(`sources: no proof comes from ${u}`);
  for (const u of quoted) if (!src.includes(u)) bad.push(`sources: ${u} is used but not listed`);
  const hosts = new Set(src.map((u) => new URL(u).hostname.split('.').slice(-2).join('.')));
  if (!src.some(official) && hosts.size < 2) bad.push('sources: one official source, or two different sites');
  const n = words(prose(body)).length, floor = old ? Math.min(MIN_WORDS, words(prose(old.md)).length * 0.9) : MIN_WORDS, h2 = (body.match(/^## /gm) ?? []).length, links = (body.match(/\]\(\//g) ?? []).length;
  if (n < floor) bad.push(`body: ${n} words, and it needs ${Math.ceil(floor)}. Add facts that help the reader, never padding`);
  if (!old && h2 < 4) bad.push(`body: ${h2} headings, and it needs 4`);
  if (!old) natural(body, bad);
  if (links < 2) bad.push('body: at least 2 links to our pages');
  if (/\]\(\/[^)]*[^/)]\)/.test(body.replace(/\]\(\/compare\/\?[^)]*\)/g, ']'))) bad.push('body: internal links end with a slash');
  if (kind === 'news' && !old) {
    const age = (Date.parse(NY({ dateStyle: 'short' })) - Date.parse(d.happened)) / 864e5;
    if (!(age >= 0 && age <= 21)) bad.push('happened: the day of the news, up to 21 days ago');
    else if (!texts.some((p) => DATES(d.happened).some((x) => p.text.includes(x) || p.raw.includes(x)))) bad.push(`happened: no source shows the date ${d.happened}`);
  }
  style('article', all, bad);
  original('article', prose(md), [...S.reads.filter((a) => a.path !== old?.path).map((a) => ({ name: a.path, text: prose(a.md) })), ...S.pairs.map((p) => ({ name: slugOf(p), text: pairText(p) }))], texts, bad);
  return { head, facts: d.proof?.length ?? 0 };
}

const keep = (id, v) => save('data/proof.json', { ...json('data/proof.json'), [id]: v });
const have = (f) => existsSync(at(`daily/${f}`));
const putAbout = (list) => list.forEach((x) => writeFileSync(at(`src/content/about/${x.id}.md`), x.md));
/** The texts of the product pages after this job. Returns the ones that are new or edited. */
function aboutAfter(d, items, bad, fresh) {
  const now = abouts(), next = now.map((x) => ({ ...x }));
  if (fresh) { if (!have('about.md')) bad.push('about: daily/about.md is missing'); else next.push({ id: fresh, md: readFileSync(at('daily/about.md'), 'utf8') }); }
  for (const e of d.about ?? []) {
    const x = next.find((y) => y.id === e.id), n = x ? x.md.split(e.old).length - 1 : 0;
    if (n !== 1) bad.push(`about: the "old" words must be in the text of ${e.id} exactly once, and they are there ${n} times`); else x.md = x.md.replace(e.old, () => e.new);
  }
  for (const b of checkAbout(next, items)) bad.push(`about: ${b}`);
  return next.filter((x) => x.md !== now.find((y) => y.id === x.id)?.md);
}
/** Checks what is in daily/. Returns the job, ready to be put into the site. */
async function check() {
  const S = { bikes: json('src/data/bikes.json'), pairs: json('src/data/pairs.json'), reads: articles(), log: json('daily/log.json') }, bad = [], warn = [];
  const kinds = ['bike', 'news', 'guide', 'fix'].filter((k) => have(`${k}.json`)); let job = {};
  if (kinds.length !== 1) return { bad: [`daily/ must hold exactly one job, and it holds: ${kinds.join(', ') || 'nothing'}`] };
  const kind = kinds[0]; let d; try { d = json(`daily/${kind}.json`); } catch (e) { return { bad: [`daily/${kind}.json: ${e.message}`] }; }
  const prior = S.pairs.map((p) => ({ name: slugOf(p), text: pairText(p) }));
  if (kind === 'bike') {
    const { facts, texts, kept } = await checkBike(d, S, bad), bikes = [...S.bikes, d.bike];
    if (!d.pairs?.length || d.pairs.length > 2) bad.push('pairs: one or two comparisons with bikes of the site');
    for (const p of d.pairs ?? []) { if (![p.a, p.b].includes(d.bike.id)) bad.push('pairs: the new bike must be in it'); checkPair(p, S, bikes, bad, prior, texts); }
    const about = aboutAfter(d, bikes, bad, d.bike.id);
    job = { kind, facts, path: `/bikes/${d.bike.id}/`, title: `${d.bike.year} ${d.bike.make} ${d.bike.model}`, proof: d.proof, changed: true, new: true, what: [`${d.bike.version}, comparada com ${(d.pairs ?? []).map((p) => S.bikes.find((c) => c.id === (p.a === d.bike.id ? p.b : p.a))).map((c) => c && `${c.make} ${c.model}`).join(' e ')}`], images: [d.bike.id, ...(d.pairs ?? []).map(slugOf)],
      put() { save('src/data/bikes.json', bikes); save('src/data/pairs.json', [...S.pairs, ...d.pairs]); putAbout(about); keep(d.bike.id, kept); } };
  } else if (kind !== 'fix') {
    if (!have(`${kind}.md`)) return { bad: [`no daily/${kind}.md`] };
    const md = readFileSync(at(`daily/${kind}.md`), 'utf8'), dir = kind === 'news' ? 'news' : 'guides', { head, facts } = await checkArticle(kind, d, md, S, bad);
    job = { kind, facts, path: `/${dir}/${d.slug}/`, title: head?.title, proof: d.proof, changed: true, new: true, what: [], images: [`${dir}-${d.slug}`],
      put() { const day = NY({ dateStyle: 'short' }); writeFileSync(at(`src/content/${dir}/${d.slug}.md`), md.replace(/^---\n(.*?)\n---\n/s, (_, h) => `---\n${h.split('\n').filter((l) => !/^(date|updated|order):/.test(l)).join('\n')}\ndate: "${day}"\n---\n`)); } };
  } else {
    const want = nextFix(S.log, S.bikes, S.reads);
    if (d.path !== want) return { bad: [`fix: the page of today is ${want}`] };
    if (!Array.isArray(d.what) || (!d.what.length && d.changed)) bad.push('what: one short line in Portuguese for each correction');
    const bike = S.bikes.find((c) => `/bikes/${c.id}/` === d.path);
    if (bike) {
      const next = { ...bike, ...d.set }; if (next.id !== bike.id) return { bad: ['fix: the id cannot change'] };
      const { facts, texts, kept } = await checkBike({ ...d, bike: next }, S, bad, bike), bikes = S.bikes.map((c) => (c === bike ? next : c));
      const changes = Object.keys(next).filter((k) => !['photoBox', 'sources'].includes(k) && JSON.stringify(next[k]) !== JSON.stringify(bike[k]));
      if (Boolean(d.changed) !== changes.length > 0) bad.push(`fix: "changed" says ${d.changed}, but the fields that changed are: ${changes.join(', ') || 'none'}`);
      const pairs = S.pairs.map((p) => d.pairs?.find((x) => slugOf(x) === slugOf(p)) ?? p);
      const gone = [...values(bike)].filter((v) => !values(next).has(v) && !free(v));
      for (const p of pairs.filter((x) => [x.a, x.b].includes(bike.id))) {
        if (d.pairs?.some((x) => x === p)) checkPair(p, S, bikes, bad, prior.filter((o) => o.name !== slugOf(p)), texts, S.pairs.find((x) => slugOf(x) === slugOf(p)));
        else { const stale = numbers(pairText(p)).filter((n) => gone.includes(n)); if (stale.length) bad.push(`fix: the comparison ${slugOf(p)} still says ${stale.join(', ')}. Send it corrected in "pairs"`); }
      }
      for (const a of S.reads.filter((x) => x.head.bikes.includes(bike.id))) { const stale = numbers(prose(a.md)).filter((n) => gone.includes(n) && +n > 999); if (stale.length) warn.push(`${a.path} mentions ${stale.join(', ')}`); }
      const about = aboutAfter(d, bikes, bad);
      const shown = (v) => (v == null ? 'vazio' : typeof v === 'object' ? JSON.stringify(v) : v);
      job = { kind, facts, path: d.path, title: `${next.year} ${next.make} ${next.model}`, proof: d.proof, changed: changes.length > 0, what: [...d.what ?? [], ...changes.filter((k) => k !== 'photo' && k !== 'notes').map((k) => `${k}: ${shown(bike[k])} → ${shown(next[k])}`)], open: d.unconfirmed ?? [], images: [], put() { save('src/data/bikes.json', bikes); save('src/data/pairs.json', pairs); putAbout(about); keep(bike.id, { ...json('data/proof.json')[bike.id], ...kept }); } };
    } else {
      const a = S.reads.find((x) => x.path === d.path), md = have('fix.md') ? readFileSync(at('daily/fix.md'), 'utf8') : a.md, changed = prose(md).trim() !== prose(a.md).trim() || JSON.stringify(parse(md.split(/^---$/m)[1])?.short) !== JSON.stringify(a.head.short);
      const { head, facts } = await checkArticle(a.kind === 'news' ? 'news' : 'guide', d, md, S, bad, a);
      if (Boolean(d.changed) !== changed) bad.push(`fix: "changed" says ${d.changed}, but the text ${changed ? 'changed' : 'is the same'}`);
      job = { kind, facts, path: d.path, title: head?.title, proof: d.proof, changed, what: d.what ?? [], images: head?.title !== a.head.title ? [`${a.kind}-${a.slug}`] : [],
        put() { if (!changed) return; const day = NY({ dateStyle: 'short' }), keep = a.md.match(/^(date|order):.*$/gm); writeFileSync(at(`src/content/${a.kind}/${a.slug}.md`), md.replace(/^---\n(.*?)\n---\n/s, (_, h) => `---\n${h.split('\n').filter((l) => !/^(date|updated|order):/.test(l)).join('\n')}\n${keep.join('\n')}\n${day > a.head.date ? `updated: "${day}"\n` : ''}---\n`)); } };
    }
  }
  return { bad: [...new Set(bad)], warn, job, log: S.log };
}

const [cmd, ...args] = process.argv[1]?.endsWith('daily.mjs') ? process.argv.slice(2) : [];
if (cmd === 'today') { const p = plan(json('daily/log.json')); console.log(`New York: ${NY({ dateStyle: 'short', timeStyle: 'short' })}`); p.done.forEach((x) => console.log(`done: ${x.kind} ${x.path}`)); console.log(p.job ? `JOB OF THIS RUN: ${p.job}` : 'NOTHING TO DO: this run is already covered'); }
else if (cmd === 'next') console.log(nextFix(json('daily/log.json'), json('src/data/bikes.json'), articles()));
else if (cmd === 'read') { const { text } = await open(args[0]); console.log(`${text.length} characters`); if (args.length < 2) console.log(text.slice(0, 6000)); for (const w of args.slice(1)) { let i = -1, n = 0; while ((i = text.toLowerCase().indexOf(w.toLowerCase(), i + 1)) >= 0 && n++ < 6) console.log(`[${w}] ...${text.slice(Math.max(0, i - 160), i + 240)}...`); if (!n) console.log(`[${w}] not on the page`); } }
else if (cmd === 'photo') { if (!photoHost(args[0])) throw new Error('This is not a site of a maker'); const r = await box(args[0]); writeFileSync(at('daily/photo.png'), r.png); console.log(`${r.width}x${r.height}, box ${r.box.join(' ')}. Now look at daily/photo.png: right bike, right year, whole bike, plain background?`); }
else if (cmd === 'check' || cmd === 'register') {
  const { bad, warn = [], job, log } = await check(); warn.forEach((w) => console.log(`warning: ${w}`));
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
  if (cmd === 'check') console.log(`OK: ${job.kind} ${job.path}, ${job.facts} facts confirmed at the source`);
  else {
    job.put(); const now = new Date();
    save('daily/log.json', [...log, { t: now.toISOString(), date: NY({ dateStyle: 'short' }), kind: job.kind, path: job.path, title: job.title, new: Boolean(job.new), changed: job.changed, facts: job.facts, what: job.what, ...(job.open?.length && { open: job.open }), sources: [...new Set(job.proof.map((p) => p.url))] }]);
    FILES.forEach((f) => rmSync(at(`daily/${f}`), { force: true })); writeFileSync(at('daily/images.txt'), job.images.join('\n')); console.log(job.path);
  }
}
