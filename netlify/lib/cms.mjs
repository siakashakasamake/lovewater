import { getStore } from '@netlify/blobs';
export const store = () => getStore({ name: 'lovewater-cms', consistency: 'strong' });
const PASS = () => (globalThis.Netlify?.env?.get('ADMIN_PASSWORD')) || process.env.ADMIN_PASSWORD || '';
export function authed(req) {
  const p = PASS(); const k = req.headers.get('x-admin-key') || '';
  return !!p && k.length === p.length && k === p;
}
export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
export const deny = () => json({ error: 'Password non valida' }, 401);
const MAX_VERSIONS = 40;
export async function saveVersion(s, content, label, previous) {
  const index = (await s.get('hist/index', { type: 'json' })) || [];
  if (!index.length) {
    const initial = 'initial-' + crypto.randomUUID();
    await s.setJSON('hist/' + initial, previous || {});
    index.push({ id: initial, ts: previous?.updated || new Date().toISOString(),
      label: previous ? 'Prima della modifica' : 'Contenuti originali' });
  }
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  await s.setJSON('hist/' + id, content || {});
  index.unshift({ id, ts: new Date().toISOString(), label: String(label || 'Modifica').slice(0, 80) });
  for (const old of index.splice(MAX_VERSIONS)) await s.delete('hist/' + old.id);
  await s.setJSON('hist/index', index);
  return id;
}
// Confronta la revisione caricata dal pannello e usa una scrittura condizionale.
export async function publish(s,next,expected,label) {
  const prior=await s.getWithMetadata('content',{type:'json'});
  const conflict=()=>json({error:'Il sito è cambiato. Copia le modifiche e ricarica prima di salvare.'},409);
  if((prior?.data?.updated||null)!==(expected||null))return conflict();
  next=normalizeBrand(next);
  next.updated=new Date(Math.max(Date.now(),(Date.parse(expected)||0)+1)).toISOString();
  const result=await s.setJSON('content',next,prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true});
  if(!result.modified)return conflict();
  let history=true;
  try {await saveVersion(s,next,label,prior?.data)}catch{history=false}
  return json({ok:true,updated:next.updated,content:next,history});
}

// Aggiorna i testi delle versioni precedenti senza toccare indirizzi o URL.
export function normalizeBrand(content) {
  return JSON.parse(JSON.stringify(content), (key, value) => {
    if(typeof value !== 'string'||/^(https?:|data:|mailto:|tel:)/i.test(value))return value;
    return value.replace(/\bwe(?:\s|&nbsp;|<\/?(?:strong|b|em)>)+love(?:\s|&nbsp;|<\/?(?:strong|b|em)>)+water\b/gi,
      match=>match.replace(/^we(?:\s|&nbsp;)*/i,'').replace(/love/i,'Love').replace(/water/i,'Water'));
  });
}
