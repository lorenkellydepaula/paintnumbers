// GET    /api/bank            -> lista as imagens da comunidade
// GET    /api/bank?img=ID     -> devolve a imagem (mesma origem, sem problema de CORS)
// DELETE /api/bank?id=ID&key=ADMIN_KEY -> remove uma imagem (só você, com a chave)
import { list, del } from '@vercel/blob';
import { PREFIX, parseBlob, sendJson } from './_lib.js';

async function allItems() {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  return blobs.map(parseBlob).filter(Boolean).sort((a, b) => b.ts - a.ts);
}

export default async function handler(req, res) {
  try {
    const q = req.query || {};
    if (req.method === 'GET' && q.img) {
      const id = String(q.img).replace(/[^a-f0-9]/g, '');
      const item = (await allItems()).find((i) => i.id === id);
      if (!item) return sendJson(res, 404, { error: 'não encontrada' });
      const r = await fetch(item.url);
      if (!r.ok) return sendJson(res, 502, { error: 'falha ao ler a imagem' });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    if (req.method === 'GET') {
      const items = (await allItems()).map(({ url, ...rest }) => rest);
      return sendJson(res, 200, { items }, 'public, s-maxage=30, stale-while-revalidate=120');
    }
    if (req.method === 'DELETE') {
      const key = process.env.ADMIN_KEY;
      if (!key || q.key !== key) return sendJson(res, 403, { error: 'não autorizado' });
      const id = String(q.id || '').replace(/[^a-f0-9]/g, '');
      const item = (await allItems()).find((i) => i.id === id);
      if (!item) return sendJson(res, 404, { error: 'não encontrada' });
      await del(item.url);
      return sendJson(res, 200, { ok: true });
    }
    res.setHeader('Allow', 'GET, DELETE');
    return sendJson(res, 405, { error: 'método não permitido' });
  } catch (e) {
    console.error(e);
    return sendJson(res, 500, { error: 'erro no servidor' });
  }
}
