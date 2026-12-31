import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAN, natural, nextFix, numbers, plan, shows } from '../scripts/daily.mjs';
import { converts, maker, photoHost } from '../scripts/sources.mjs';

test('each hour has its job, and the last run makes up for one that failed', () => {
  const d = '2027-01-05', x = (kind) => ({ date: d, kind });
  assert.equal(plan([], d, '12').job, 'bike');
  assert.equal(plan([x('bike')], d, '13').job, 'bike');
  assert.equal(plan([x('bike'), x('bike')], d, '13').job, null);
  assert.equal(plan([x('bike'), x('bike'), x('guide'), x('fix')], d, '17').job, 'news');
  assert.equal(plan(PLAN.map(([, k]) => x(k)), d, '17').job, null);
});
test('a metric figure proves only its own field and only the right value', () => {
  assert.ok(converts('hp', 72, '54 kW', 'Maximum power 54.0 kW @ 8,750 rpm') === false); // written as 54.0, so from must say 54.0
  assert.ok(converts('hp', 72, '54.0 kW', 'Maximum power 54.0 kW @ 8,750 rpm'));
  assert.ok(!converts('hp', 74, '54 kW', 'Maximum power 54 kW'));
  assert.ok(!converts('hp', 72, '54 kW', 'Maximum power 154 kW'));
  assert.ok(converts('seatHeight', 31.7, '805 mm', 'Seat height 805mm'));
  assert.ok(converts('wheelbase', 55.1, '1400 mm', 'Wheelbase 1,400 mm'));
  assert.ok(!converts('weight', 31.7, '805 mm', 'Seat height 805mm'));
  assert.ok(converts('torque', 49.4, '67 Nm', 'Torque 67 N·m'));
});
test('a number needs a quote with that number and that field', () => {
  const p = [{ fields: ['cylinders'], quote: '689cc parallel twin' }, { fields: ['msrp'], quote: 'Starting at $7,999 MSRP' }];
  assert.equal(shows(p, 'cylinders', 2).length, 1); assert.equal(shows(p, 'cylinders', 4).length, 0);
  assert.equal(shows(p, 'msrp', 7999).length, 1); assert.equal(shows(p, 'destination', 7999).length, 0);
  assert.deepEqual(numbers('$7,999 and 5.1-in'), ['7999', '5.1']);
});
test('only sites of the makers are official', () => {
  for (const u of ['https://www.honda.co.uk/x', 'https://powersports.honda.com/x', 'https://www.yamaha-motor.eu/gb/', 'https://media.triumphmotorcycles.co.uk/x']) assert.ok(maker(u), u);
  for (const u of ['https://honda.example.com/x', 'https://www.motorcycle.com/x', 'https://honda.com.example.org/']) assert.ok(!maker(u), u);
  assert.ok(photoHost('https://images.ctfassets.net/a.png')); assert.ok(!photoHost('https://example.com/a.png'));
});
test('two bikes for each article in the corrections, and signs of a stiff text', () => {
  const bikes = [{ id: 'a', sources: {} }], reads = [{ path: '/news/x/', head: { date: '2026-12-01' } }], f = { kind: 'fix', path: '/bikes/a/', date: '2027-01-01' };
  assert.equal(nextFix([], bikes, reads), '/bikes/a/'); assert.equal(nextFix([f, f], bikes, reads), '/news/x/');
  const bad = []; natural('It is one. It is two. It is three.', bad); assert.equal(bad.length, 1);
});
