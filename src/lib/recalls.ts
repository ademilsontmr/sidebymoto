// Recalls from the government, brought up to date every week by scripts/recalls.mjs.
import data from '../data/recalls.json';
export interface Recall { id: string; date: string; what: string; risk: string; stop?: boolean; }
/** Undefined for a bike added after the last check. */
export const recallsOf = (id: string) => (data.bikes as Record<string, Recall[]>)[id] as Recall[] | undefined;
export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const CHECKED = day(data.checked);
export const recallUrl = (id: string) => `https://www.nhtsa.gov/recalls?nhtsaId=${id}`;
export const many = (n: number) => (n === 0 ? 'no recalls' : n === 1 ? 'one recall' : `${n} recalls`);

