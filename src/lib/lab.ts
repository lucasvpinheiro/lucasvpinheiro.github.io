import { getCollection, type CollectionEntry } from 'astro:content';

type Stage = CollectionEntry<'lab'>['data']['stage'];

export const stageLabels: Record<Stage, string> = {
  planejado: 'Planejado',
  'em-andamento': 'Em andamento',
  concluido: 'Concluído',
};

/** Ordem das seções na página: o que já tem resultado aparece primeiro. */
export const stageOrder: Stage[] = ['concluido', 'em-andamento', 'planejado'];

/** Experimentos publicados, na ordem do frontmatter. */
export async function getPublishedLab() {
  const all = await getCollection('lab', ({ data }) => data.status === 'publicado');
  return all.sort((a, b) => a.data.order - b.data.order);
}
