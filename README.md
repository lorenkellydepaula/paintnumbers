# Pinte por Números

O site pronto é o `index.html` da raiz (arquivo único, com CSS, JS e imagens dentro). Existe uma cópia idêntica em `dist/index.html`.
Os fontes ficam em `src/`. Para gerar de novo depois de editar:

    npm install
    npm run bundle

## Publicar no Vercel
Sem build: o Vercel só serve os arquivos. Não crie `vercel.json` e deixe "Build Command" e "Output Directory" vazios (sem override).

## Banco de imagens da comunidade (opcional)
1. No projeto do Vercel: *Storage* → *Create* → **Blob** → conecte ao projeto (cria `BLOB_READ_WRITE_TOKEN`).
2. Em *Settings → Environment Variables*, crie `ADMIN_KEY` com uma senha sua.
3. *Redeploy*.
Sem isso o site funciona normalmente; o botão "Publicar nos exemplos" cai no envio por e-mail.
