// Questions and answers of a comparison, written from the numbers of its two bikes. A question is left out when a number is missing.
import { name, range, usd, type Bike } from './specs.ts';
const num = (v: number, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
export function faq(a: Bike, b: Bike): [string, string][] {
  const out: [string, string][] = [];
  const by = (get: (c: Bike) => number | null | undefined) => { const x = get(a), y = get(b); return x == null || y == null ? null : x >= y ? { hi: a, lo: b, h: x, l: y, gap: x - y } : { hi: b, lo: a, h: y, l: x, gap: y - x }; };
  const price = by((c) => c.msrp), door = by((c) => (c.msrp && c.destination ? c.msrp + c.destination : null));
  if (price) out.push([`Which is cheaper, the ${name(a)} or the ${name(b)}?`, `${price.gap ? `The ${name(price.lo)}. It starts at ${usd(price.l)}, ${usd(price.gap)} less than the ${price.hi.model} at ${usd(price.h)}.` : `They start at the same price, ${usd(price.h)}.`}${door ? (door.gap ? ` With the freight charge, it is ${usd(door.l)} for the ${door.lo.model} and ${usd(door.h)} for the ${door.hi.model}.` : ` With the freight charge, both come to ${usd(door.h)}.`) : ' Freight, setup and dealer fees come on top.'}`]);
  const seat = by((c) => c.seatHeight);
  if (seat) out.push(['Which is easier for a shorter rider?', seat.gap >= 0.3 ? `The ${seat.lo.model} has the lower seat, ${num(seat.l, 1)} inches against ${num(seat.h, 1)} on the ${seat.hi.model}. Seat width and how far the suspension sinks also decide how much of your foot reaches the ground, so sit on both.` : `The seats are almost the same height: ${num(seat.l, 1)} inches on the ${seat.lo.model} and ${num(seat.h, 1)} on the ${seat.hi.model}. Sit on both, because the width of the seat makes a difference too.`]);
  const w = a.weightKind === b.weightKind ? by((c) => c.weight) : null;
  if (w) out.push([`Is the ${a.model} or the ${b.model} lighter?`, w.gap ? `The ${w.lo.model}, at ${num(w.l)} lb${a.weightKind === 'ready to ride' ? ' ready to ride' : ' without fuel'}. The ${w.hi.model} weighs ${num(w.h)} lb, ${num(w.gap)} lb more.` : `Neither. Both weigh ${num(w.h)} lb.`]);
  const hp = by((c) => c.hp), torque = by((c) => c.torque);
  if (hp) out.push([`Which is more powerful?`, `${hp.gap ? `The ${hp.hi.model}, with ${hp.h} hp. The ${hp.lo.model} makes ${hp.l}.` : `They match: both make ${hp.h} hp.`}${torque && torque.gap >= 0.5 ? (hp.gap && torque.hi !== hp.hi ? ` The ${torque.hi.model} has more torque, though: ${num(torque.h, 1)} lb-ft against ${num(torque.l, 1)}.` : ` The ${torque.hi.model} also has more torque, ${num(torque.h, 1)} lb-ft against ${num(torque.l, 1)}.`) : ''}`.replace('also has', hp.gap ? 'also has' : 'has')]);
  else if (torque) out.push([`Which has more torque?`, torque.gap >= 0.5 ? `The ${torque.hi.model}, with ${num(torque.h, 1)} lb-ft against ${num(torque.l, 1)} on the ${torque.lo.model}.` : `They are about even, near ${num(torque.h)} lb-ft.`]);
  const far = by(range), tank = by((c) => c.fuelCapacity);
  if (far) out.push(['Which goes farther on a tank?', `${far.gap ? `The ${far.hi.model}, by about ${far.gap} miles. ` : 'They are even. '}Using each maker's mpg estimate, a full tank lasts about ${far.h} miles on the ${far.hi.model} and ${far.l} on the ${far.lo.model}. Fast riding shortens both.`]);
  else if (tank) out.push(['Which has the bigger fuel tank?', tank.gap >= 0.1 ? `The ${tank.hi.model}, with ${num(tank.h, 1)} gallons. The ${tank.lo.model} holds ${num(tank.l, 1)}.` : `Both hold ${num(tank.h, 1)} gallons.`]);
  if (a.abs && b.abs) { const say = (c: Bike) => ({ standard: 'standard', optional: 'an option', no: 'not offered' })[c.abs!]; out.push(['Do both have ABS?', a.abs === b.abs ? (a.abs === 'standard' ? 'Yes. Antilock brakes are standard on both.' : `Antilock brakes are ${say(a)} on both.`) : `Antilock brakes are ${say(a)} on the ${a.model} and ${say(b)} on the ${b.model}.`]); }
  return out;
}
