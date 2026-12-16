// Statistiche facoltative. Nessun campo dei moduli viene letto qui.
(function(){
  const key='lw-stats-v1', visitor='lw-browser-v1';
  const box=document.createElement('section');
  box.id='lwPrefs';
  box.setAttribute('aria-label','Preferenze cookie');
  box.innerHTML='<strong>Statistiche facoltative</strong><p>Possiamo contare le visite, i prodotti consultati e i click su schede PDF, telefono e WhatsApp? Usiamo un codice casuale mensile. Puoi cambiare scelta in fondo alla pagina. <a href="/privacy.html">Privacy e cookie</a></p><button type="button">Rifiuta</button><button type="button">Accetta</button>';
  document.body.append(box);
  const prefs=document.getElementById('cookiePrefs');
  function choice(){
    try{
      const data=JSON.parse(localStorage.getItem(key));
      if(data?.until>Date.now())return data.allowed;
      localStorage.removeItem(visitor);
    }catch{}
    return null;
  }
  function send(kind,item){
    if(choice()!==true)return;
    try{
      const month=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).slice(0,7);
      let token=JSON.parse(localStorage.getItem(visitor));
      if(token?.month!==month){
        token={month,id:crypto.randomUUID()};
        localStorage.setItem(visitor,JSON.stringify(token));
      }
      fetch('/api/track',{method:'POST',keepalive:true,credentials:'omit',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,item,id:token.id})}).catch(()=>{});
    }catch{}
  }
  let counted=false;
  function count(){
    if(counted||choice()!==true)return;
    const slug=location.pathname.match(/\/prodotti-([a-z0-9-]+)(?:\.html)?\/?$/)?.[1];
    const id=slug||(document.body.hasAttribute('data-generic')?new URLSearchParams(location.search).get('id'):null);
    if(id)send('product',id);else send('visit');
    counted=true;
  }
  box.hidden=choice()!==null;
  prefs?.addEventListener('click',e=>{e.preventDefault();box.hidden=false;box.querySelector('button').focus()});
  box.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
    try{
      localStorage.setItem(key,JSON.stringify({allowed:i===1,until:Date.now()+180*86400000}));
      if(!i)localStorage.removeItem(visitor);
    }catch{}
    box.hidden=true;
    count();
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a)return;
    if(a.protocol==='tel:')send('phone');
    else if(a.hostname==='wa.me')send('whatsapp');
    else if(a.origin===location.origin&&a.pathname.startsWith('/schede/')&&a.pathname.endsWith('.pdf'))send('pdf',a.pathname.split('/').pop().slice(0,-4));
  },true);
  count();
})();
