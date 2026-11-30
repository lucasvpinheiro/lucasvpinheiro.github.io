// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// Publicado no repositório `lucasvpinheiro.github.io`, que fica na raiz do domínio (sem `base`).
// Se um dia usar domínio próprio, troque `site` e adicione public/CNAME.
export default defineConfig({
  site: 'https://lucasvpinheiro.github.io',
  integrations: [mdx()],
});
