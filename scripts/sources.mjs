// Opens a source the same way for the writer and for the robot that checks it, so a quote found by one is found by the other.
import { extractText, getDocumentProxy } from 'unpdf';
const UA = 'Mozilla/5.0 (compatible; SideByMotoBot/1.0; +https://sidebymoto.com/methodology/)';
const NAMED = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', plus: '+', apos: "'", ndash: '-', mdash: '-', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', reg: '', trade: '', copy: '' };
/** Plain text on one line, with simple quotes and dashes and no trademark signs. */
export const plain = (s) => String(s).replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, k) => NAMED[k] ?? m)
  .replace(/[‘’′]/g, "'").replace(/[“”″]/g, '"').replace(/[‐-―−]/g, '-').replace(/[®™©​]/g, '').replace(/\s+/g, ' ').trim();
const kept = new Map();
/** { text, raw } of a page or a PDF. Throws when the site does not open it to robots: use another source then. */
export function open(url) {
  if (!kept.has(url)) kept.set(url, (async () => {
    if (!/^https:\/\//.test(url)) throw new Error('needs an https address');
    let r, error;
    for (const wait of [0, 3000]) { await new Promise((ok) => setTimeout(ok, wait)); try { r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/pdf,*/*' }, signal: AbortSignal.timeout(40000) }); if (r.ok) break; error = `answers ${r.status}`; } catch (e) { r = null; error = e.cause?.code ?? e.message; } }
    if (!r?.ok) throw new Error(error);
    if (/pdf/.test(r.headers.get('content-type') ?? '') || /\.pdf($|\?)/i.test(url)) { const { text } = await extractText(await getDocumentProxy(new Uint8Array(await r.arrayBuffer())), { mergePages: true }); return { text: plain(text), raw: '' }; }
    const raw = await r.text();
    return { raw, text: plain(raw.replace(/<!--.*?-->/gs, ' ').replace(/<(script|style|noscript|svg)\b.*?<\/\1>/gs, ' ').replace(/<[^>]+>/g, ' ')) };
  })());
  return kept.get(url);
}
/** Sites of the makers themselves and of the US government. */
const MAKERS = 'hondanews honda yamahamotorsports yamaha-motor yamaha-motor-europe kawasaki suzukicycles suzuki harley-davidson indianmotorcycle bmwmotorcycles bmw-motorrad bmwgroup ducati triumphmotorcycles triumph-mediakits ktm royalenfield'.split(' ');
/** The name before the ending: honda in www.honda.co.uk and in powersports.honda.com. */
const owner = (url) => { const p = new URL(url).hostname.split('.'); return p.at(['co', 'com'].includes(p.at(-2)) ? -3 : -2); };
export const maker = (url) => MAKERS.includes(owner(url));
export const official = (url) => maker(url) || /\.gov$/.test(new URL(url).hostname);
/** Studio photos also come from the image servers that the makers rent. The robot only accepts these. */
export const photoHost = (url) => maker(url) || /^(images\.ctfassets\.net|content\.presspage\.com|wieck-honda-production\.s3\.amazonaws\.com|azwecdnepstoragewebsiteuploads\.azureedge\.net|imc-website-prod-[a-z0-9]+\.z01\.azurefd\.net)$|(^|\.)(scene7\.com|cloudinary\.com)$/.test(new URL(url).hostname);

/** What a metric figure is in US units: [factor, unit as it may be written after the number]. */
const UNITS = { kW: 1.34102, PS: 0.98632, Nm: 0.737562, mm: 1 / 25.4, cm: 1 / 2.54, kg: 2.20462, L: 0.264172 };
const WRITTEN = { kW: 'kw', PS: '(?:ps|cv)', Nm: 'n[ .·-]?m', mm: 'mm', cm: 'cm', kg: 'kg', L: '(?:l|lit(?:er|re)s?)' };
/** Which unit belongs to each field, so that a weight can never prove a length. */
const FITS = { hp: ['kW', 'PS'], torque: ['Nm'], seatHeight: ['mm', 'cm'], wheelbase: ['mm', 'cm'], groundClearance: ['mm', 'cm'], frontTravel: ['mm', 'cm'], rearTravel: ['mm', 'cm'], weight: ['kg'], fuelCapacity: ['L'] };
/** Does `from` ("54 kW"), written in the quote, make `value` in the field? */
export function converts(field, value, from, quote) {
  const m = String(from ?? '').match(/^(\d+(?:\.\d+)?) (kW|PS|Nm|mm|cm|kg|L)$/); if (!m || !FITS[field]?.includes(m[2])) return false;
  const text = plain(quote).replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  if (!new RegExp(`(?<![\\d.])${m[1].replace('.', '\\.')}\\s?${WRITTEN[m[2]]}(?![a-z])`, 'i').test(text)) return false;
  const places = (String(value).split('.')[1] ?? '').length;
  return Math.abs(m[1] * UNITS[m[2]] - value) <= 0.5 / 10 ** places + 1e-6;
}
