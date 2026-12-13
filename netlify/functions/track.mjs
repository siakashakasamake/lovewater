import { store } from '../lib/cms.mjs';
import { record } from '../lib/sales.mjs';
export default async req=>{
  if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin ||
    req.headers.get('content-type')!=='application/json') return new Response(null,{status:403});
  const body=await req.text();
  if(body.length>512)return new Response(null,{status:413});
  let event;
  try {event=JSON.parse(body)}catch{return new Response(null,{status:400})}
  return new Response(null,{status:await record(store(),event)?204:400});
};
export const config={path:'/api/track'};
