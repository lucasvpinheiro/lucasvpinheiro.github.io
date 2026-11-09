// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// Ajuste `site` (e `base`, se publicar em usuario.github.io/repositorio) antes do deploy.
export default defineConfig({
  site: 'https://lucasvicente.dev',
  integrations: [mdx()],
});
