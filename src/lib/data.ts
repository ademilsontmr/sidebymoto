import raw from '../data/bikes.json';
import pairsRaw from '../data/pairs.json';
import { GROUPS, makeSlug, name, type Bike } from './specs.ts';
export { GROUPS, makeSlug };
export const bikes = raw as unknown as Bike[];
export const byId = (id: string) => { const c = bikes.find((x) => x.id === id); if (!c) throw new Error(`Unknown bike: ${id}`); return c; };
export interface Pair { a: string; b: string; summary: string; pickA: string[]; pickB: string[]; text: [string, string][]; }
// Pages show the first ones first.
export const pairs = pairsRaw as unknown as Pair[];
export const slug = (p: Pick<Pair, 'a' | 'b'>) => `${p.a}-vs-${p.b}`;
/** "2026 A vs B", or no year when the two model years differ. */
export const yearTitle = (p: Pair) => (byId(p.a).year === byId(p.b).year ? `${byId(p.a).year} ` : '') + title(p);
export const title = (p: Pair) => `${name(byId(p.a))} vs ${name(byId(p.b))}`;
export interface Type { path: string; name: string; short: string; group: string; one: string; icon: string; title: string; intro: string; }
export const TYPES: Type[] = [
  { path: '/sport-bikes/', name: 'Sport bikes', short: 'Sport', group: 'Sport bikes', one: 'sport bike', icon: 'sport', title: 'Compare Sport Bikes: Prices, Power and Weight', intro: 'From first sport bikes to track-ready machines. A low, forward riding position and full fairings.' },
  { path: '/naked-bikes/', name: 'Naked bikes', short: 'Naked', group: 'Naked bikes', one: 'naked bike', icon: 'naked', title: 'Compare Naked Bikes: Prices, Seat Height and Power', intro: 'An upright riding position and no fairing. This group includes modern streetfighters and classic roadsters.' },
  { path: '/cruisers/', name: 'Cruisers', short: 'Cruisers', group: 'Cruisers', one: 'cruiser', icon: 'cruiser', title: 'Compare Cruisers: Prices, Weight and Seat Height', intro: 'Low seats, relaxed riding positions and strong low-speed torque.' },
  { path: '/adventure-bikes/', name: 'Adventure bikes', short: 'Adventure', group: 'Adventure bikes', one: 'adventure bike', icon: 'adventure', title: 'Compare Adventure Bikes: Seat Height, Weight and Price', intro: 'Tall bikes with long suspension travel, for paved roads and dirt. Seat heights vary a lot.' },
  { path: '/touring-bikes/', name: 'Touring bikes', short: 'Touring', group: 'Touring bikes', one: 'touring bike', icon: 'touring', title: 'Compare Touring Bikes: Prices, Weight and Range', intro: 'Wind protection, luggage and big tanks for days on the highway.' },
];
export const typeOf = (c: Bike) => TYPES.find((t) => t.group === c.group)!;
/** The brands that have a bike here. A brand gets its page, /honda/, with its first bike. */
export const MAKES = [...new Set(bikes.map((c) => c.make))].sort((a, b) => a.localeCompare(b)).map((make) => ({ make, path: `/${makeSlug(make)}/`, bikes: bikes.filter((c) => c.make === make).sort((a, b) => a.msrp! - b.msrp!) }));
export type Make = (typeof MAKES)[number];
/** Keeps names such as MT-07 and CB1000 Hornet on one line where it matters. */
export const unbroken = (t: string) => t.replace(/[\w]+-[\w]+/g, '<span class="nw">$&</span>');
/** The pairs that take turns at the top of the home page: written comparisons where both bikes have a photo. */
export const HERO = pairs.map((p) => [byId(p.a), byId(p.b)] as [Bike, Bike]).filter((p) => p.every((c) => c.photo)).slice(0, 12);
