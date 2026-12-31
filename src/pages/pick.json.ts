// The bikes for the window that picks one (src/lib/pick.ts). It is downloaded only when someone opens it.
import { existsSync } from 'node:fs';
import { bikes, MAKES, makeSlug, pairs } from '../lib/data.ts';
import { wordsOf } from '../lib/words.ts';
/** The bikes of the written comparisons, in their order. */
const sold = [...new Set(pairs.flatMap((p) => [p.a, p.b]))], place = (id: string) => sold.indexOf(id) + 1 || 999;
/** The bikes we compare it with in writing, then the same kind of bike with the closest price. */
const rivals = (c: (typeof bikes)[number]) => [...new Set([...pairs.filter((p) => p.a === c.id || p.b === c.id).map((p) => (p.a === c.id ? p.b : p.a)), ...bikes.filter((x) => x !== c && x.group === c.group).sort((a, b) => Math.abs(a.msrp! - c.msrp!) - Math.abs(b.msrp! - c.msrp!)).map((x) => x.id)])].slice(0, 8);
export const GET = () => new Response(JSON.stringify({
  makes: MAKES.map((m) => ({ make: m.make, logo: existsSync(`public/makes/${makeSlug(m.make)}.svg`) ? `/makes/${makeSlug(m.make)}.svg` : null })),
  popular: sold.filter((id) => bikes.some((c) => c.id === id)).slice(0, 12),
  bikes: [...bikes].sort((a, b) => place(a.id) - place(b.id)).map((c) => ({ id: c.id, make: c.make, model: c.model, msrp: c.msrp, group: c.group, photo: c.photo, photoBox: c.photoBox, words: wordsOf(c), rivals: rivals(c) })),
}), { headers: { 'Content-Type': 'application/json' } });
