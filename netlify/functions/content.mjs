import { store, authed, json, deny, publish, normalizeBrand } from '../lib/cms.mjs';
// GET: contenuti pubblici del sito · POST: salvataggio dal pannello
export default async (req) => {
  const s = store();
  if (req.method === 'GET') {
    const c = (await s.get('content', { type: 'json' })) || {};
    return json(normalizeBrand(c), 200, { 'cache-control': 'public, max-age=0, must-revalidate' });
  }
  if (req.method !== 'POST') return json({ error: 'Metodo non consentito' }, 405);
  if (!authed(req)) return deny();
  let body; try { body = await req.json(); } catch { return json({ error: 'Dati non validi' }, 400); }
  const next = body && body.content;
  if (!next || Array.isArray(next) || typeof next !== 'object') return json({ error: 'Dati non validi' }, 400);
  if (JSON.stringify(next).length > 2_000_000) return json({ error: 'Contenuto troppo grande' }, 413);
  return publish(s,next,next.updated,body.label);
};
export const config = { path: '/api/content' };
