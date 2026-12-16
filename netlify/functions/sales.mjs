import { store,authed,deny,json } from '../lib/cms.mjs';
import { states,forms,read,validMonth,change,leads,summarize,day } from '../lib/sales.mjs';

export default async req=>{
  if(!authed(req))return deny();
  const s=store(), url=new URL(req.url), month=url.searchParams.get('month')||day().slice(0,7);
  if(!validMonth(month))return json({error:'Mese non valido'},400);
  if(req.method==='PATCH'){
    const {id,status,previous}=await req.json().catch(()=>null)||{};
    if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||!states.includes(status))return json({error:'Dati non validi'},400);
    const ok=await change(s,'leads-'+month+'-'+id,row=>row&&row.status===previous?{...row,status}:null);
    return ok?json({ok}):json({error:'Contatto aggiornato o rimosso. Ricarica i dati.'},409);
  }
  if(req.method!=='GET')return json({error:'Metodo non consentito'},405);
  const contacts=await leads(s,month);
  const saved=await read(s,'reports-'+month);
  const report=saved||await summarize(s,month,contacts);
  // Le richieste verificate in ritardo devono comparire anche nei totali.
  // Dopo la scadenza dei dettagli conserva i conteggi aggregati.
  if(saved){
    for(const type of forms){
      const count=contacts.filter(lead=>lead.type===type).length;
      report[type]=Math.max(report[type]||0,count);
    }
  }
  if(url.searchParams.get('format')==='xlsx'){
    const {workbook}=await import('../lib/export.mjs');
    return new Response(await workbook(report,contacts),{headers:{
      'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':'attachment; filename="Love_Water-'+month+'.xlsx"',
      'Cache-Control':'private, no-store'
    }});
  }
  return json({report,contacts,states,today:day()});
};
export const config={path:'/api/sales'};
