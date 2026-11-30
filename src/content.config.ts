import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Cada case é um arquivo .mdx em src/content/cases/.
// O frontmatter segue este esquema; o corpo segue o modelo de seções do README.
const cases = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/cases' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    // Uma frase: problema, o que foi construído e resultado.
    summary: z.string(),
    company: z.string(),
    role: z.string(),
    period: z.string(),
    stack: z.array(z.string()),
    // Ordem nos cards da página inicial e da lista de cases.
    order: z.number(),
    // Só "publicado" aparece no site. "rascunho" fica fora do build.
    status: z.enum(['publicado', 'rascunho']).default('rascunho'),
    // Destaque na página inicial (máximo 3).
    featured: z.boolean().default(false),
    // Marca cases com conteúdo de propriedade de terceiros (exibe o aviso de confidencialidade).
    confidential: z.boolean().default(false),
    highlights: z
      .array(z.object({ value: z.string(), label: z.string() }))
      .max(4)
      .default([]),
    repo: z.string().url().optional(),
    // Imagem de fundo do card (em src/assets/cases/). Sem ela, o card mostra um espaço reservado.
    // Nunca use prints com dados reais (ver CLAUDE.md).
    cover: image().optional(),
    coverAlt: z.string().optional(),
    // Legenda exibida sobre a imagem, por exemplo o aviso de valores fictícios.
    coverCaption: z.string().optional(),
  }),
});

// Cada artigo do blog é um arquivo .mdx em src/content/posts/.
// Os artigos são a versão longa dos posts do LinkedIn e apontam para os cases.
const posts = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    // Uma ou duas frases; aparece no card, na busca e no compartilhamento.
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    // Pilar de conteúdo (mesmos temas do LinkedIn).
    pillar: z.enum(['engenharia-de-dados', 'ia-estruturada', 'fpa']),
    // Série, por exemplo "Construindo o Argos".
    series: z.string().optional(),
    tags: z.array(z.string()).default([]),
    // Slug do case relacionado, para o link "Leia o case completo".
    relatedCase: z.string().optional(),
    // Link do post correspondente no LinkedIn, quando já publicado.
    linkedin: z.string().url().optional(),
    status: z.enum(['publicado', 'rascunho']).default('rascunho'),
  }),
});

// Experimentos do Laboratório: um arquivo .mdx por experimento em src/content/lab/.
// Menores que um case: uma pergunta, um teste e o que foi aprendido. Sempre com dados fictícios.
const lab = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/lab' }),
  schema: z.object({
    title: z.string(),
    // A pergunta que o experimento quer responder, em uma frase.
    question: z.string(),
    summary: z.string(),
    pillar: z.enum(['engenharia-de-dados', 'ia-estruturada', 'fpa']),
    // planejado → em-andamento → concluido
    stage: z.enum(['planejado', 'em-andamento', 'concluido']).default('planejado'),
    stack: z.array(z.string()).default([]),
    repo: z.string().url().optional(),
    demo: z.string().url().optional(),
    // Artigo do blog que conta o experimento, quando existir.
    relatedPost: z.string().optional(),
    order: z.number(),
    status: z.enum(['publicado', 'rascunho']).default('publicado'),
  }),
});

export const collections = { cases, posts, lab };
