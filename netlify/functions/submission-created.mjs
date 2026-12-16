import { store } from '../lib/cms.mjs';
import { submission } from '../lib/sales.mjs';

// Evento verificato da Netlify Forms. Gli allegati restano nel servizio di origine.
export default async req => {
  const {payload}=await req.json();
  await submission(store(),payload);
  return new Response(null,{status:204});
};
