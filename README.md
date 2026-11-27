# Pinte por Números

Site estático (HTML + JavaScript puro, sem build e sem servidor) que gera pinturas numeradas.
Toda a conversão acontece no navegador; nenhuma imagem é enviada a servidor.

## Publicar no Vercel

**Opção A: CLI**
```bash
npm i -g vercel
cd pintura-numerada
vercel        # primeira vez: responda as perguntas (Framework: Other)
vercel --prod
```

**Opção B: GitHub**
1. Crie um repositório e envie esta pasta.
2. No Vercel: *Add New → Project → Import* o repositório.
3. Framework Preset: **Other**. Build command e Output directory: deixe vazio. *Deploy*.

## Estrutura
- `index.html`, `css/style.css`: página e estilos
- `js/core.js`: k-means em Lab, simplificação de regiões, posição dos números
- `js/render.js`: desenho numerado e resultado colorido (canvas)
- `js/paints.js`: catálogos (tinta comum, Acrilex, guache) e sugestão de cor/mistura
- `js/presets.js`: desenhos do banco gratuito (básico, médio, difícil)
- `js/app.js`: interface, rotas, impressão
- `assets/pix-qr.jpg`: QR Code do Pix

## Adicionar desenhos ao banco
Em `js/presets.js`, adicione um item em `PRESETS` com `id`, `level` (`basico`, `medio`, `dificil`), `title`, `w`, `h`, `K` (nº de cores) e uma função `draw(ctx)` que pinta o desenho com cores chapadas.

## Ajustar a dificuldade
Em `js/core.js`, o objeto `LEVELS` controla número de cores (`K`), resolução (`side`), tamanho mínimo das regiões (`rMin`, `minArea`) e suavização.

## Avisos
- Os HEX dos catálogos de tintas são aproximações visuais, não a cartela oficial das marcas.
- Imagens sugeridas por e-mail: peça confirmação de autoria/direitos antes de publicar.
