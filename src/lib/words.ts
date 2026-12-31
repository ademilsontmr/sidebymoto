// The search for a bike, shared by the list of all bikes and by the window that picks one. "crv", "CR-V" and "cr v" find the same bike.
import type { Bike } from './specs.ts';
export const plain = (t: string) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').trim();
const ALSO: Record<string, string> = { 'Harley-Davidson': 'harley davidson hd', 'Royal Enfield': 'enfield re', Kawasaki: 'kawi', Triumph: 'tri' };
const KIND: Record<string, string> = { 'Sport bikes': 'sport sportbike', 'Naked bikes': 'naked standard roadster', Cruisers: 'cruiser', 'Adventure bikes': 'adventure adv dual sport', 'Touring bikes': 'touring bagger tourer' };
/** What can be typed to find a bike. The first word is the model in one piece. */
export const wordsOf = (c: Pick<Bike, 'make' | 'model' | 'group' | 'power' | 'year' | 'version' | 'cc'>) => {
  const one = (t: string) => t.replace(/[- ]/g, '');
  return plain(`${one(c.model)} ${one(c.make + c.model)} ${c.make} ${c.make.replace('-', ' ')} ${c.model} ${c.model.replace(/-/g, ' ')} ${ALSO[c.make] ?? ''} ${KIND[c.group] ?? ''} ${c.power === 'electric' ? 'electric' : ''} ${c.cc ? `${c.cc}cc` : ''} ${c.year} ${c.version}`).replace(/\s+/g, ' ');
};
/** How well a bike matches: 0 is best, -1 is no match. One or two letters must start a word, or "gt" would find every bike with those letters inside. */
export function match(words: string, q: string): number {
  const t = plain(q); if (!t) return 0;
  const one = t.replace(/ /g, ''), [model, full] = words.split(' '), all = ` ${words}`;
  if (model === one || full === one) return 0;
  if (model.startsWith(one) || full.startsWith(one)) return 1;
  if (t.split(/\s+/).every((w) => all.includes(` ${w}`))) return 2;
  return (one.length > 2 && full.includes(one)) || t.split(/\s+/).every((w) => (w.length > 2 ? words.includes(w) : all.includes(` ${w}`))) ? 3 : -1;
}
