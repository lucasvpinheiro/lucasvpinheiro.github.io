import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Cada case é um arquivo .mdx em src/content/cases/.
// O frontmatter segue este esquema; o corpo segue o modelo de seções do README.
const cases = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/cases' }),
  schema: z.object({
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
  }),
});

export const collections = { cases };
