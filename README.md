# Pinte por Números

Site estático (HTML + CSS + JavaScript puro). Toda a conversão acontece no navegador.

## Abrir / publicar
- **Só abrir:** dê duplo clique em `dist/index.html` (arquivo único, funciona sem servidor).
- **Vercel:** publique a pasta `dist` (Framework: Other, sem build).

## Editar e gerar de novo
Os fontes ficam em `index.html`, `css/style.css` e `js/*.js`. Depois de editar:
```bash
npm i esbuild && node build.mjs   # gera dist/index.html
```
(O `build.mjs` usa o caminho da pasta; ajuste a variável `root` se mover o projeto.)

## Adicionar desenhos
Em `js/presets.js`, adicione um item em `PRESETS` (`id`, `level`, `title`, `w`, `h`, `K`, `draw(ctx)`).

## Níveis
`basico`, `medio`, `dificil` e `detalhado` (estilo kit comercial: 24 cores, contorno suave, números miúdos). Ajustes em `js/core.js` (`LEVELS`).
