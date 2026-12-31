// The filters of the comparison tool. Every one reads the version of the bike that we compare.
import { GROUPS, type Bike } from './specs.ts';
type Option = [value: string, label: string, fits: (c: Bike) => boolean];
export interface Filter { key: string; label: string; any: string; options: Option[]; }
const between = (get: (c: Bike) => number | null, lo: number, hi = Infinity) => (c: Bike) => { const v = get(c); return v != null && v >= lo && v < hi; };
const price = (c: Bike) => c.msrp, cc = (c: Bike) => c.cc, seat = (c: Bike) => c.seatHeight, weight = (c: Bike) => c.weight;
export const FILTERS: Filter[] = [
  { key: 'price', label: 'Price', any: 'Any price', options: [['0', 'Under $7,000', between(price, 0, 7000)], ['7', '$7,000 to $9,999', between(price, 7000, 10000)], ['10', '$10,000 to $14,999', between(price, 10000, 15000)], ['15', '$15,000 to $19,999', between(price, 15000, 20000)], ['20', '$20,000 and up', between(price, 20000)]] },
  { key: 'type', label: 'Type', any: 'Any type', options: GROUPS.map((g): Option => [g, g, (c) => c.group === g]) },
  { key: 'seat', label: 'Seat height', any: 'Any height', options: [['0', 'Under 28 in', between(seat, 0, 28)], ['28', '28 to 30.9 in', between(seat, 28, 31)], ['31', '31 to 32.9 in', between(seat, 31, 33)], ['33', '33 in and up', between(seat, 33)]] },
  { key: 'engine', label: 'Engine size', any: 'Any size', options: [['0', 'Up to 500cc', between(cc, 1, 501)], ['501', '501 to 800cc', between(cc, 501, 801)], ['801', '801 to 1,200cc', between(cc, 801, 1201)], ['1201', 'Over 1,200cc', between(cc, 1201)]] },
  { key: 'weight', label: 'Weight', any: 'Any weight', options: [['0', 'Under 400 lb', between(weight, 0, 400)], ['400', '400 to 499 lb', between(weight, 400, 500)], ['500', '500 to 649 lb', between(weight, 500, 650)], ['650', '650 lb and up', between(weight, 650)]] },
  { key: 'abs', label: 'ABS', any: 'With or without', options: [['standard', 'Standard', (c) => c.abs === 'standard'], ['any', 'Standard or available', (c) => c.abs === 'standard' || c.abs === 'optional']] },
];
export type Chosen = Record<string, string>;
/** The bikes that fit every filter in use. An empty value means any. */
export const matches = (bikes: Bike[], chosen: Chosen) => bikes.filter((c) => FILTERS.every((f) => { const o = chosen[f.key] && f.options.find(([v]) => v === chosen[f.key]); return !o || o[2](c); }));
/** How many bikes each option of a filter would leave, with the other filters as they are. */
export const counts = (bikes: Bike[], chosen: Chosen, f: Filter) => { const rest = matches(bikes, { ...chosen, [f.key]: '' }); return f.options.map(([, , fits]) => rest.filter(fits).length); };
// A bike without a number goes last.
const low = (get: (c: Bike) => number | null) => (a: Bike, b: Bike) => (get(a) ?? 1e9) - (get(b) ?? 1e9);
export const SORTS: [string, string, (a: Bike, b: Bike) => number][] = [['price', 'Lowest price', low(price)], ['seat', 'Lowest seat', low(seat)], ['weight', 'Lightest', low(weight)], ['hp', 'Most power', (a, b) => (b.hp ?? 0) - (a.hp ?? 0)]];
