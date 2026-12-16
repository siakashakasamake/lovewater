import { createHash } from 'node:crypto';

export const states = ['Nuovo', 'In lavorazione', 'Preventivo inviato', 'Concluso', 'Perso'];
export const forms = ['contatti','preventivo','assistenza'];
export const day = (date = new Date()) => new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(date);
export const validMonth = m => typeof m === 'string' && /^20\d\d-(0[1-9]|1[012])$/.test(m);
export function shift(month, delta) {
  const [y,m] = month.split('-').map(Number);
  return new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);
}
export const hash = value => createHash('sha256').update(value).digest('hex');
export const read = (s,k) => s.get(k,{type:'json'});

// Confronta la versione di ogni record per non perdere scritture concorrenti.
export async function change(s,key,apply) {
  for (let i=0;i<8;i++) {
    const prev = await s.getWithMetadata(key,{type:'json'});
    const next = apply(prev?.data);
    if (!next) return false;
    const result = await s.setJSON(key,next,prev ? {onlyIfMatch:prev.etag} : {onlyIfNew:true});
    if (result.modified) return true;
  }
  throw new Error('Aggiornamento concorrente');
}

export async function record(s,event,date=new Date()) {
  const {kind,id,item} = event || {};
  if (!['visit','product','pdf','phone','whatsapp'].includes(kind) ||
      typeof id!=='string' || !/^[a-f0-9-]{36}$/.test(id)) return false;
  const breakdown = kind==='pdf'||kind==='product';
  if (breakdown && (typeof item!=='string'|| !/^[a-z0-9][a-z0-9-]{0,119}$/.test(item))) return false;
  const stamp=day(date), visitor=hash(stamp.slice(0,7)+id).slice(0,24);
  await change(s,'metrics-'+stamp,old=>{
    const row=old||{visitors:{},phone:0,whatsapp:0,pdf:{},product:{}};
    if (row.visitors[visitor] && kind==='visit') return;
    row.visitors[visitor]=1;
    if (breakdown) {
      const bucket=row[kind], key=Object.hasOwn(bucket,item)||Object.keys(bucket).length<250?item:'altri';
      bucket[key]=(Object.hasOwn(bucket,key)?bucket[key]:0)+1;
    } else if (kind!=='visit') row[kind]++;
    return row;
  });
  return true;
}

export async function submission(s,p) {
  const data=p?.data||{}, type=p?.form_name||data['form-name'];
  if (!forms.includes(type)||!p.id||data['bot-field']) return false;
  const created=new Date(p.created_at||Date.now()).toISOString();
  const id=hash(String(p.id)), month=day(new Date(created)).slice(0,7);
  const fields={};
  for (const k of ['nome','azienda','email','telefono','comune','ambito','soluzione','provenienza','utenze','marca_modello','messaggio','descrizione']) {
    if (typeof data[k]==='string' && data[k].trim()) fields[k]=data[k].trim().slice(0,4000);
  }
  const result=await s.setJSON('leads-'+month+'-'+id,{id,created,type,fields,status:states[0]}, {onlyIfNew:true});
  return result.modified;
}
export async function leads(s,month) {
  const {blobs}=await s.list({prefix:'leads-'+month+'-'});
  const rows=[];
  for(let i=0;i<blobs.length;i+=12) {
    rows.push(...await Promise.all(blobs.slice(i,i+12).map(b=>read(s,b.key))));
  }
  return rows.filter(Boolean).sort((a,b)=>b.created.localeCompare(a.created));
}
export async function summarize(s,month,contacts) {
  const [year,m]=month.split('-').map(Number);
  const length=new Date(Date.UTC(year,m,0)).getUTCDate();
  const days=Array.from({length},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
  const all=new Set(), totals={month,visitors:0,phone:0,whatsapp:0,pdf:{},product:{},daily:[],contatti:0,preventivo:0,assistenza:0};
  const rows=await Promise.all(days.map(d=>read(s,'metrics-'+d)));
  rows.forEach((row,i)=>{
    const ids=Object.keys(row?.visitors||{});
    ids.forEach(id=>all.add(id));
    totals.daily.push({date:days[i],count:ids.length});
    if(!row)return;
    totals.phone+=row.phone;
    totals.whatsapp+=row.whatsapp;
    for(const kind of ['pdf','product']) for(const [k,v] of Object.entries(row[kind])) {
      const map=totals[kind];
      map[k]=(Object.hasOwn(map,k)?map[k]:0)+v;
    }
  });
  totals.visitors=all.size;
  for(const entry of contacts) totals[entry.type]++;
  return totals;
}
