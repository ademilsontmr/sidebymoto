import { bikes, MAKES, pairs, slug, TYPES } from '../lib/data.ts';
import { list, path } from '../lib/articles.ts';
import dates from '../data/lastmod.json';
const mod = dates as Record<string, { date: string }>;
const reads = [...(await list('news')), ...(await list('guides'))].map(path);
export const GET = () => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/compare/', '/bikes/', '/contact/', '/terms/', '/disclaimer/', '/advertising-disclosure/', '/about/', '/methodology/', '/privacy/', '/news/', '/guides/', ...reads, ...TYPES.map((t) => t.path), ...MAKES.map((m) => m.path), ...pairs.map((p) => `/compare/${slug(p)}/`), ...bikes.map((c) => `/bikes/${c.id}/`)].map((u) => `<url><loc>https://sidebymoto.com${u}</loc>${mod[u] ? `<lastmod>${mod[u].date}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
