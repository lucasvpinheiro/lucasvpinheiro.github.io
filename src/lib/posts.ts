import { getCollection, type CollectionEntry } from 'astro:content';

export const pillarLabels: Record<CollectionEntry<'posts'>['data']['pillar'], string> = {
  'engenharia-de-dados': 'Engenharia de dados',
  'ia-estruturada': 'IA bem estruturada',
  fpa: 'FP&A',
};

/**
 * Artigos publicados, do mais recente para o mais antigo. Rascunhos ficam fora do site.
 * Agendamento: no site publicado, um artigo só aparece a partir da data do frontmatter
 * (o deploy roda todo dia de manhã para liberar os do dia). No `npm run dev`, todos aparecem.
 */
export async function getPublishedPosts() {
  const now = Date.now();
  const all = await getCollection(
    'posts',
    ({ data }) => data.status === 'publicado' && (import.meta.env.DEV || data.date.getTime() <= now),
  );
  return all.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function formatDate(date: Date) {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Tempo de leitura aproximado, a 200 palavras por minuto. */
export function readingTime(body = '') {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
