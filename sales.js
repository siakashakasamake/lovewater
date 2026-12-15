window.showSales = async function(root,api,esc,month,demo,products) {
  const panel=document.createElement('section');
  panel.className='sales';
  root.replaceChildren(panel);
  const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  month=month||local.slice(0,7);
  const url='/api/sales?month='+encodeURIComponent(month);
  panel.innerHTML='<div class="sTools"><label>Mese <input type="month" min="2020-01" max="'+local.slice(0,7)+'" value="'+month+'"></label><button class="btn gh">Aggiorna</button></div><div class="results" role="status">Caricamento…</div>';
  const again=()=>showSales(root,api,esc,panel.querySelector('input').value,demo,products);
  panel.querySelector('input').onchange=again;
  panel.querySelector('button').onclick=again;
  const results=panel.querySelector('.results');
  if(demo){results.textContent='I dati commerciali sono disponibili solo nel pannello autenticato.';return}
  try {
    const {report:r,contacts,states,today}=await api(url);
    if(!panel.isConnected)return;
    const tools=panel.querySelector('.sTools');
    const excel=document.createElement('button');
    excel.className='btn';excel.textContent='Scarica Excel';
    tools.append(excel);
    excel.onclick=async()=>{
      excel.disabled=true;
      try{
        const file=await api(url+'&format=xlsx',{binary:true});
        const a=document.createElement('a');a.href=URL.createObjectURL(file);
        a.download='Love_Water-'+month+'.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }catch{alert('Esportazione non riuscita. Riprova.')}
      finally{excel.disabled=false}
    };
    const number=n=>n.toLocaleString('it-IT');
    const date=iso=>new Date(iso).toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Rome'});
    const days=r.daily.filter(d=>d.date<=today);
    const peak=Math.max(1,...days.map(d=>d.count));
    const metrics=[['Visitatori unici',r.visitors],['Preventivi',r.preventivo],['Assistenza',r.assistenza],['Contatti generici',r.contatti],
      ['Click WhatsApp',r.whatsapp],['Click telefono',r.phone],['Click su PDF',Object.values(r.pdf).reduce((a,b)=>a+b,0)],['Visite ai prodotti',Object.values(r.product).reduce((a,b)=>a+b,0)]];
    function ranking(title,map){
      const rows=Object.entries(map).sort((a,b)=>b[1]-a[1]);
      return '<div class="card"><h3>'+title+'</h3>'+(rows.map(([key,n])=>{
        const label=products.find(p=>p.id===key)?.name||key.replaceAll('-',' ');
        return '<div class="sRank"><span>'+esc(label)+'</span><b>'+number(n)+'</b><i style="width:'+100*n/rows[0][1]+'%"></i></div>';
      }).join('')||'<p class="muted">Nessun dato registrato.</p>')+'</div>';
    }
    results.innerHTML='<p class="muted">'+(r.generated?'Report mensile generato il '+date(r.generated):'Dati disponibili per il mese selezionato')+'</p>'+
      '<div class="sTiles">'+metrics.map(([label,n])=>'<div class="card stat"><span>'+label+'</span><b>'+number(n)+'</b></div>').join('')+'</div>'+
      '<div class="card"><h3>Visitatori per giorno</h3><div class="sChart">'+days.map(({date,count})=>'<div title="'+date+' · '+count+'"><b>'+number(count)+'</b><i style="height:'+Math.max(1,100*count/peak)+'px"></i>'+date.slice(-2)+'</div>').join('')+'</div><p class="hint">Browser unici con consenso. Chi torna in giorni diversi conta una volta nel mese. I click sui PDF indicano aperture richieste.</p></div>'+
      '<div class="sPair">'+ranking('Prodotti più consultati',r.product)+ranking('Schede tecniche',r.pdf)+'</div>'+
      '<h2 class="sub">Richieste ricevute</h2><div class="sTools"><input type="search" aria-label="Cerca contatto" placeholder="Nome, email, telefono…"><select aria-label="Filtra per stato"><option value="">Tutti gli stati</option>'+states.map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></div><div class="inbox"></div>';
    const search=results.querySelector('input'), filter=results.querySelector('select'), inbox=results.querySelector('.inbox');
    function list(){
      inbox.replaceChildren();
      for(const c of contacts){
        if(filter.value&&filter.value!==c.status)continue;
        if(!Object.values(c.fields).join(' ').toLowerCase().includes(search.value.trim().toLowerCase()))continue;
        const row=document.createElement('div');row.className='card sLead';
        row.innerHTML='<details><summary><strong>'+esc(c.fields.nome||'Senza nome')+'</strong> · '+esc(c.type)+'<br><small>'+date(c.created)+'</small></summary>'+
          Object.entries(c.fields).map(([k,v])=>'<p><b>'+esc(k.replaceAll('_',' '))+'</b> '+esc(v)+'</p>').join('')+'</details>'+
          '<select aria-label="Stato della richiesta di '+esc(c.fields.nome)+'">'+states.map(s=>'<option '+(s===c.status?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select>';
        const select=row.querySelector('select');
        select.onchange=async()=>{
          select.disabled=true;
          try{
            await api(url,{method:'PATCH',body:JSON.stringify({id:c.id,status:select.value,previous:c.status})});
            c.status=select.value;
            if(filter.value&&filter.value!==c.status)list();
          }catch(e){select.value=c.status;alert(e.message)}
          finally{select.disabled=false}
        };
        inbox.append(row);
      }
      if(!inbox.children.length)inbox.textContent='Nessuna richiesta per questa selezione.';
    }
    search.oninput=filter.onchange=list;list();
  } catch(e){results.textContent='Dati non disponibili. '+e.message}
};
