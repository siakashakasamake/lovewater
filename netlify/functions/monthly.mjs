import { store } from '../lib/cms.mjs';
import { day, shift, summarize, leads } from '../lib/sales.mjs';

export default async ()=>{
  const s=store(), current=day().slice(0,7), month=shift(current,-1);
  const report=await summarize(s,month,await leads(s,month));
  await s.setJSON('reports-'+month,{...report,generated:new Date().toISOString()});
  // I report non contengono recapiti né identificativi dei visitatori.
  for(const [prefix,age] of [['metrics-',2],['leads-',12],['reports-',24]]) {
    const cutoff=prefix+shift(current,-age);
    const expired=(await s.list({prefix})).blobs.filter(b=>b.key<cutoff);
    for(let i=0;i<expired.length;i+=12)await Promise.all(expired.slice(i,i+12).map(b=>s.delete(b.key)));
  }
};
export const config={schedule:'15 4 1 * *'};
