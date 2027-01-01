// One definition of every row, shared by the static pages, the interactive tool and the tests.
type Has = 'standard' | 'optional' | 'no' | null;
export interface Bike {
  id: string; make: string; model: string; group: string; year: number; version: string; power: 'gas' | 'electric';
  photo: string | null; photoYear: number | null; photoBox: number[] | null;
  msrp: number | null; destination: number | null;
  engine: string | null; cc: number | null; cylinders: number | null; cooling: string | null; hp: number | null; hpFrom: string | null; torque: number | null; transmission: string | null; finalDrive: string | null;
  seatHeight: number | null; weight: number | null; weightKind: 'ready to ride' | 'no fuel' | null; wheelbase: number | null; groundClearance: number | null;
  fuelCapacity: number | null; mpg: number | null; mpgFrom: string | null;
  frontTravel: number | null; rearTravel: number | null; frontTire: string | null; rearTire: string | null; frontBrake: string | null;
  abs: Has; tractionControl: Has; cruise: Has; quickshifter: Has; display: string | null; warranty: string | null;
  notes: string[]; sources: Record<string, string>;
}
export interface Row { key: string; label: string; get: (c: Bike) => number | string | null; show?: (v: number, c: Bike) => string; better?: 'high' | 'low'; }

const n = (d = 0) => (v: number) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const usd = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
const unit = (u: string, d = 0) => (v: number) => `${n(d)(v)} ${u}`;
export const GROUPS = ['Sport bikes', 'Naked bikes', 'Cruisers', 'Adventure bikes', 'Touring bikes'];
export const name = (c: Pick<Bike, 'make' | 'model'>) => `${c.make} ${c.model}`;
const has = (v: Has) => (v ? { standard: 'Standard', optional: 'Available', no: 'Not offered' }[v] : null);
/** Miles on a full tank, by the maker's own mpg estimate. */
export const range = (c: Bike) => (c.mpg && c.fuelCapacity ? Math.round((c.mpg * c.fuelCapacity) / 5) * 5 : null);
/** Pounds each horsepower has to move. Only for bikes weighed with their fluids. */
export const lbPerHp = (c: Bike) => (c.hp && c.weight && c.weightKind === 'ready to ride' ? c.weight / c.hp : null);

export const SECTIONS: { id: string; title: string; rows: Row[] }[] = [
  { id: 'price', title: 'Price', rows: [
    { key: 'msrp', label: 'Starting MSRP', get: (c) => c.msrp, show: usd, better: 'low' },
    { key: 'destination', label: 'Freight charge', get: (c) => c.destination, show: usd, better: 'low' },
    { key: 'total', label: 'MSRP plus freight', get: (c) => (c.msrp && c.destination ? c.msrp + c.destination : null), show: usd, better: 'low' },
  ] },
  { id: 'fit', title: 'Fit and size', rows: [
    { key: 'seatHeight', label: 'Seat height', get: (c) => c.seatHeight, show: unit('in', 1) },
    { key: 'weight', label: 'Weight', get: (c) => c.weight, show: (v, c) => `${n()(v)} lb${c.weightKind === 'no fuel' ? ' (without fuel)' : ''}`, better: 'low' },
    { key: 'wheelbase', label: 'Wheelbase', get: (c) => c.wheelbase, show: unit('in', 1) },
    { key: 'groundClearance', label: 'Ground clearance', get: (c) => c.groundClearance, show: unit('in', 1) },
  ] },
  { id: 'engine', title: 'Engine', rows: [
    { key: 'engine', label: 'Engine', get: (c) => c.engine },
    { key: 'cc', label: 'Displacement', get: (c) => c.cc, show: unit('cc') },
    { key: 'hp', label: 'Horsepower', get: (c) => c.hp, show: unit('hp'), better: 'high' },
    { key: 'torque', label: 'Torque', get: (c) => c.torque, show: unit('lb-ft', 1), better: 'high' },
    { key: 'lbPerHp', label: 'Weight per horsepower', get: lbPerHp, show: unit('lb', 1), better: 'low' },
    { key: 'transmission', label: 'Transmission', get: (c) => c.transmission },
    { key: 'finalDrive', label: 'Final drive', get: (c) => c.finalDrive },
  ] },
  { id: 'fuel', title: 'Fuel and range', rows: [
    { key: 'fuelCapacity', label: 'Fuel tank', get: (c) => c.fuelCapacity, show: unit('gal', 1), better: 'high' },
    { key: 'mpg', label: 'Fuel economy (maker)', get: (c) => c.mpg, show: unit('mpg'), better: 'high' },
    { key: 'range', label: 'Range on a tank (estimate)', get: range, show: (v) => `about ${v} mi`, better: 'high' },
  ] },
  { id: 'safety', title: 'Brakes and electronics', rows: [
    { key: 'abs', label: 'Antilock brakes (ABS)', get: (c) => has(c.abs) },
    { key: 'tractionControl', label: 'Traction control', get: (c) => has(c.tractionControl) },
    { key: 'cruise', label: 'Cruise control', get: (c) => has(c.cruise) },
    { key: 'quickshifter', label: 'Quickshifter', get: (c) => has(c.quickshifter) },
    { key: 'display', label: 'Display', get: (c) => c.display },
    { key: 'frontBrake', label: 'Front brake', get: (c) => c.frontBrake },
  ] },
  { id: 'chassis', title: 'Suspension and tires', rows: [
    { key: 'frontTravel', label: 'Front suspension travel', get: (c) => c.frontTravel, show: unit('in', 1) },
    { key: 'rearTravel', label: 'Rear suspension travel', get: (c) => c.rearTravel, show: unit('in', 1) },
    { key: 'frontTire', label: 'Front tire', get: (c) => c.frontTire },
    { key: 'rearTire', label: 'Rear tire', get: (c) => c.rearTire },
  ] },
  { id: 'warranty', title: 'Warranty', rows: [{ key: 'warranty', label: 'Factory warranty', get: (c) => c.warranty }] },
];

export const text = (r: Row, c: Bike) => { const v = r.get(c); return v == null ? null : typeof v === 'number' ? r.show!(v, c) : v; };

/** Indexes of the bikes that win a row. Nobody wins a tie of everyone, or a row where a value is missing. */
export function winners(r: Row, bikes: Bike[]): number[] {
  if (!r.better || bikes.length < 2) return [];
  const v = bikes.map((c) => r.get(c));
  if (v.some((x) => typeof x !== 'number')) return [];
  // This weight leaves out the fuel, so it is never ranked against a full one.
  if (r.key === 'weight' && new Set(bikes.map((c) => c.weightKind)).size > 1) return [];
  // Two numbers that look the same in the table are a tie.
  const seen = (v as number[]).map((x, i) => r.show!(x, bikes[i])), best = Math[r.better === 'high' ? 'max' : 'min'](...(v as number[])), top = seen[v.indexOf(best)];
  const won = seen.flatMap((x, i) => (x === top ? [i] : []));
  return won.length === bikes.length ? [] : won;
}

export const esc = (s: string) => s.replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]!);
export const makeSlug = (make: string) => make.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** The brands with a drawing in public/makes/. */
export const LOGOS = ['bmw', 'ducati', 'harley-davidson', 'honda', 'indian', 'kawasaki', 'ktm', 'royal-enfield', 'suzuki', 'triumph', 'yamaha'];
/** The brand's small logo in the top left corner of every photo. A brand without a file in public/makes/ shows none. */
const cornerHtml = (make: string) => LOGOS.includes(makeSlug(make)) ? `<img class="corner" src="/makes/${makeSlug(make)}.svg" alt="" width="32" height="32" loading="lazy" decoding="async" onerror="this.remove()">` : '';

/** Makers that also serve a narrower copy of the same photo. The lists use it, so a phone does not download a poster. */
export function narrow(url: string): string {
  return url.replace(/(kawasaki\.com.*[?&]w=)1400\b/, '$1700').replace(/(yamahamotorsports\.com.*)\/1200px\//, '$1/800px/').replace(/(harley-davidson\.com.*[?&]rw=)1280\b/, '$1640').replace(/(triumphmotorcycles.*\/f_auto)\//, '$1,w_700/').replace(/(images\.ctfassets\.net.*\?fm=webp)$/, '$1&w=600');
}

/** The maker's studio photo. If it stops loading, a plain label takes its place. */
export function photoHtml(c: Pick<Bike, 'photo' | 'photoBox' | 'make' | 'model'>, eager = false): string {
  if (!c.photo) return '<span class="ph"><span class="nophoto">Photo not available</span></span>';
  return `<span class="ph"><img src="${esc(eager ? c.photo : narrow(c.photo))}" alt="${esc(name(c))}" style="${fit(c.photoBox)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;nophoto&quot;>Photo not available</span>'">${cornerHtml(c.make)}</span>`;
}

/** The brand's logo for the corner of a photo. The name of the bike is always beside it, so it says nothing to a screen reader. */
export const logoHtml = (make: string, file?: string) => `<span class="badge" aria-hidden="true">${file ? `<img src="${esc(file)}" alt="" width="40" height="40" decoding="async">` : esc(make)}</span>`;

/** Places the photo in a 3:2 frame so every bike has the same size and stands on the same line. */
export function fit(box: number[] | null): string {
  if (!box) return 'width:100%;height:100%;object-fit:contain';
  const [x0, y0, x1, y1, ratio] = box;
  const width = Math.min(0.9 / (x1 - x0), (0.56 * ratio) / (y1 - y0));
  const height = (width / ratio) * 1.5;
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
  return `width:${pct(width)};height:${pct(height)};left:${pct(0.5 - width * ((x0 + x1) / 2))};top:${pct(0.94 - height * y1)}`;
}

/** A number and its unit stay on the same line. */
export const tight = (s: string) => s.replace(/(\d) (lb-ft|mpg|gal|lb|in|hp|cc|ft|mi)(?![a-z])/g, '$1\u00a0$2');
/** A short model name, such as MT-07 or CR-V, never breaks at its hyphen. */
export const whole = (s: string) => esc(s).replace(/\b\w{1,4}-\w{1,5}\b/g, '<span class="nw">$&</span>');
/** The names bar that stays in view above a long table. */
export const namesHtml = (bikes: Bike[]) => `<div class="row"><div class="cols c${bikes.length}"><span></span>${bikes.map((c) => `<span>${photoHtml(c)}<b>${whole(name(c))}</b></span>`).join('')}</div></div>`;

export function tableHtml(bikes: Bike[], link = true): string {
  const head = bikes.map((c, i) => `<th scope="col" class="c${i}">${bikes.length > 1 ? photoHtml(c) : ''}${link ? `<a href="/bikes/${c.id}/">${whole(name(c))}</a>` : esc(name(c))}<small>${c.year} ${esc(c.version)}</small></th>`).join('');
  const body = SECTIONS.map((s) => {
    const rows = s.rows.map((r) => {
      const t = bikes.map((c) => text(r, c));
      if (t.every((x) => x == null)) return '';
      const w = winners(r, bikes);
      const same = bikes.length > 1 && t.every((x) => x === t[0]);
      return `<tr${same ? ' class="same"' : ''}><th scope="row">${r.label}</th>${t.map((x, i) => `<td class="c${i}${w.includes(i) ? ' win' : ''}">${x == null ? '<span class="na">Not published</span>' : esc(x)}${w.includes(i) ? '<span class="sr"> (better)</span>' : ''}</td>`).join('')}</tr>`;
    }).join('');
    return rows ? `<tbody id="${s.id}"><tr class="sec"><th colspan="${bikes.length + 1}" scope="rowgroup"><span>${s.title}</span></th></tr>${rows}</tbody>` : '';
  }).join('');
  return `<table class="cmp n${bikes.length}"><thead><tr><th scope="col"><span class="sr">Spec</span></th>${head}</tr></thead>${body}</table>`;
}
/** Where a horsepower figure comes from when the maker's US site has none. */
export const powerNote = (bikes: Bike[]) => bikes.filter((c) => c.hp && c.hpFrom).map((c) => `${c.model} horsepower: ${c.hpFrom!.replace(/\.$/, '')}.`).join(' ');

/** The leaders of a list for one number, ties included. */
export const lead = (list: Bike[], get: (c: Bike) => number | null | undefined, low = false) => { const v = list.filter((c) => get(c) != null), best = Math[low ? 'min' : 'max'](...v.map((c) => get(c)!)); return { best, who: v.filter((c) => get(c) === best), of: v.length }; };
/** "A, B and C" */
export const and = (l: string[]) => (l.length < 3 ? l.join(' and ') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);

/** Three quick facts for each of two bikes, with the better one marked. A seat height is never better or worse. */
export function duelFacts(a: Bike, b: Bike): [string, string] {
  const two = [a, b], rows = ([['msrp', 'Price'], ['weight', 'Weight'], ['seatHeight', 'Seat']] as const).map(([k, label]) => ({ r: SECTIONS.flatMap((s) => s.rows).find((x) => x.key === k)!, label }));
  return two.map((c, i) => rows.map(({ r, label }) => { const win = winners(r, two).includes(i); return `<div${win ? ' class="win"' : ''}><dt>${label}</dt><dd>${text(r, c) ?? 'Not listed'}${win ? '<span class="sr"> (better)</span>' : ''}</dd></div>`; }).join('')) as [string, string];
}

/** One or two sentences on how two bikes differ in price and in weight or power, only from their records. */
export function versus(a: Bike, b: Bike): string {
  const [low, high] = a.msrp! <= b.msrp! ? [a, b] : [b, a], gap = high.msrp! - low.msrp!;
  const price = gap ? `The ${low.model} starts ${usd(gap)} lower.` : `Both start at ${usd(a.msrp!)}.`;
  if (a.weight && b.weight && a.weightKind === b.weightKind && a.weight !== b.weight) { const [x, y] = a.weight < b.weight ? [a, b] : [b, a]; return `${price} The ${x.model} weighs ${x.weight} lb, against ${y.weight}.`; }
  if (a.seatHeight && b.seatHeight) return `${price} Seat heights are ${a.seatHeight} and ${b.seatHeight} inches.`;
  return price;
}
