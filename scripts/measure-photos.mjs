// Measures the photo of every bike again (scripts/photo-box.mjs). Run by hand after changing photos in bikes.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { box } from './photo-box.mjs';
const file = new URL('../src/data/bikes.json', import.meta.url), bikes = JSON.parse(readFileSync(file));
for (const c of bikes) { if (!c.photo) { c.photoBox = null; continue; } try { c.photoBox = (await box(c.photo)).box; console.log(c.id, c.photoBox.join(' ')); } catch (e) { console.log('KEPT AS IT WAS', c.id, e.message); } }
writeFileSync(file, JSON.stringify(bikes, null, 1));
