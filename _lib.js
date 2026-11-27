// Utilidades do banco de imagens da comunidade (Vercel Blob).
// Cada imagem fica em: bank/{timestamp}_{nivel}_{K}_{id}_{titulo-em-base64url}.jpg
export const PREFIX = 'bank/';
export const LEVELS = ['basico', 'medio', 'dificil', 'detalhado'];
export const MAX_ITEMS = 400;

export const toB64u = (s) => Buffer.from(String(s), 'utf8').toString('base64url');
export const fromB64u = (s) => { try { return Buffer.from(s, 'base64url').toString('utf8'); } catch { return ''; } };

const RE = /^bank\/(\d+)_(basico|medio|dificil|detalhado)_(\d+)_([a-f0-9]+)_([A-Za-z0-9_-]*)\.jpg$/;
export function parseBlob(b) {
  const m = RE.exec(b.pathname);
  if (!m) return null;
  return { id: m[4], ts: Number(m[1]), level: m[2], K: Number(m[3]), title: fromB64u(m[5]), url: b.url };
}

export function sendJson(res, status, body, cache) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (cache) res.setHeader('Cache-Control', cache);
  res.end(JSON.stringify(body));
}
