# Pinte por Números

Site (HTML + CSS + JS puro) com conversão feita no navegador e um pequeno banco de imagens da comunidade (funções em `api/`).

## Publicar no Vercel
1. Suba esta pasta para o GitHub e importe o repositório no Vercel (Framework: Other). O `vercel.json` manda servir a pasta `dist/` (já pronta, sem build).
2. **Ative o banco de imagens:** no projeto do Vercel, aba *Storage* → *Create* → **Blob** → conecte ao projeto. Isso cria sozinho a variável `BLOB_READ_WRITE_TOKEN`.
3. (Recomendado) Em *Settings → Environment Variables*, crie `ADMIN_KEY` com uma senha sua, para poder apagar imagens.
4. Faça um novo deploy (*Redeploy*).

Sem o passo 2 o site funciona normalmente; só o botão "Publicar nos exemplos" cai no plano B (envio por e-mail).

## Remover uma imagem do banco
Abra no navegador (troque ID e SENHA; o ID aparece na URL da imagem em `/api/bank?img=ID`):

    https://SEU-SITE.vercel.app/api/bank?id=ID&key=SENHA   (método DELETE)

Ou apague direto em *Storage → Blob*, na pasta `bank/`.

## Desenvolvimento
    npm install
    npm run bundle     # gera dist/index.html (arquivo único). O Vercel NÃO roda isso: ele serve o dist/ que está no repositório.
Fontes: `index.html`, `css/style.css`, `js/*.js`. Níveis em `js/core.js` (`LEVELS`).
