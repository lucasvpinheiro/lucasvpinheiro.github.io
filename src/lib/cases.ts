import { getCollection } from 'astro:content';

/** Cases publicados, na ordem definida no frontmatter. Rascunhos ficam fora do site. */
export async function getPublishedCases() {
  const all = await getCollection('cases', ({ data }) => data.status === 'publicado');
  return all.sort((a, b) => a.data.order - b.data.order);
}
