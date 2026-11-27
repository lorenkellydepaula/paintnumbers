// POST /api/submit  { title, level, K, image: "data:image/jpeg;base64,..." }
// Publica a imagem automaticamente no banco gratuito (aparece nos exemplos).
import { put, list } from '@vercel/blob';
import { randomBytes } from 'node:crypto';
import { PREFIX, LEVELS, MAX_ITEMS, toB64u, sendJson } from './_lib.js';

const MAX_BYTES = 3 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return sendJson(res, 405, { error: 'método não permitido' }); }
  try {
    let body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
    body = body || {};
    const level = String(body.level || '');
    if (!LEVELS.includes(level)) return sendJson(res, 400, { error: 'nível inválido' });
    const K = Math.max(4, Math.min(40, parseInt(body.K, 10) || 24));
    const title = String(body.title || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 60) || 'Sem título';
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.image || ''));
    if (!m) return sendJson(res, 400, { error: 'envie a imagem em JPEG' });
    const buf = Buffer.from(m[1], 'base64');
    if (buf.length < 2000 || buf.length > MAX_BYTES) return sendJson(res, 400, { error: 'imagem fora do tamanho permitido' });
    if (!(buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)) return sendJson(res, 400, { error: 'arquivo não é um JPEG' });

    const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
    if (blobs.length >= MAX_ITEMS) return sendJson(res, 429, { error: 'o banco está cheio no momento' });

    const id = randomBytes(5).toString('hex');
    const ts = Date.now();
    const pathname = `${PREFIX}${ts}_${level}_${K}_${id}_${toB64u(title)}.jpg`;
    await put(pathname, buf, { access: 'public', contentType: 'image/jpeg', addRandomSuffix: false });
    return sendJson(res, 200, { item: { id, ts, level, K, title } });
  } catch (e) {
    console.error(e);
    return sendJson(res, 500, { error: 'erro ao salvar' });
  }
}
