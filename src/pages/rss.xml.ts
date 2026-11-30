import type { APIRoute } from 'astro';
import { getPublishedPosts } from '../lib/posts';

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Feed RSS gerado no build, sem dependência extra.
export const GET: APIRoute = async ({ site }) => {
  const base = new URL(import.meta.env.BASE_URL, site);
  const posts = await getPublishedPosts();
  const items = posts
    .map((p) => {
      const url = new URL(`blog/${p.id}/`, base).href;
      return `<item><title>${escape(p.data.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${p.data.date.toUTCString()}</pubDate><description>${escape(p.data.description)}</description></item>`;
    })
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Blog · Lucas Vicente</title><link>${base.href}</link><description>Dados, IA bem estruturada e FP&amp;A na prática.</description><language>pt-BR</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
