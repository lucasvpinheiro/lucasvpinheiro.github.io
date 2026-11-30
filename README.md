# Portfólio — Lucas Vicente

Site de cases de dados e IA aplicada, feito com [Astro](https://astro.build) e MDX.

## Rodar

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # gera dist/
npm run preview  # serve o build
```

Requer Node 22 ou mais recente.

## Estrutura

```
src/
  content.config.ts        esquema dos cases (frontmatter)
  content/cases/*.mdx      um arquivo por case
  components/
    CaseCard.astro         card usado na home e na lista
    ArgosDiagram.astro     diagrama de arquitetura (SVG, sem dados internos)
  layouts/Base.astro       cabeçalho, navegação e rodapé
  pages/
    index.astro            início: posicionamento + 3 cases em destaque
    cases/index.astro      lista de cases
    cases/[slug].astro     página do case (modelo único)
    laboratorio.astro      experimentos menores
    sobre.astro, contato.astro, 404.astro
  styles/global.css        tokens de design (cores, tipografia, espaços)
```

## Como adicionar um case

1. Crie `src/content/cases/<slug>.mdx` copiando um case existente.
2. Preencha o frontmatter. `status: 'rascunho'` deixa o case fora do site; `featured: true` coloca na home (máximo 3).
3. Siga as seções do modelo: Contexto e problema · O que eu construí · Meu papel e o papel da IA · Decisões difíceis · Resultado · O que eu faria diferente.

## Design

As cores, fontes e espaçamentos ficam só em `src/styles/global.css`. Para aplicar o esboço do Figma, troque os tokens ali e ajuste os componentes.

## Publicar no GitHub Pages

1. Crie um repositório e envie o projeto para a branch `main`.
2. Em *Settings › Pages*, escolha **GitHub Actions** como fonte. O workflow em `.github/workflows/deploy.yml` publica a cada push.
3. Ajuste `site` em `astro.config.mjs`. Se publicar em `usuario.github.io/repositorio`, adicione também `base: '/repositorio'`.

## Antes de publicar

Veja as regras de confidencialidade em `CLAUDE.md`.

## Currículo

Salve o PDF como `public/curriculo/curriculo-lucas-vicente.pdf`. O botão "Currículo (PDF)" da página de contato só aparece quando esse arquivo existe. Para atualizar, substitua o arquivo com o mesmo nome.

## Windows com Controle de Aplicativos

Se o `npm run dev` ou o `npm run build` falhar com "An Application Control policy has blocked this file", rode `npm run fix:windows` depois do `npm install`. O script instala as versões WebAssembly dos dois binários que o Windows bloqueia. No GitHub Actions isso não é necessário.
