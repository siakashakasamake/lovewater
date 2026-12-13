import ExcelJS from 'exceljs';
export async function workbook(r,contacts) {
  const book=new ExcelJS.Workbook();
  function sheet(title,headers,rows) {
    const ws=book.addWorksheet(title,{views:[{state:'frozen',ySplit:1}]});
    ws.addRow(headers);
    ws.addRows(rows);
    ws.columns.forEach((column,i)=>{column.width=i===0?32:25});
    ws.getRow(1).eachCell(c=>{
      c.font={bold:true,color:{argb:'FFFFFFFF'}};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF074278'}};
    });
    ws.autoFilter={from:{row:1,column:1},to:{row:1,column:headers.length}};
  }
  sheet('Riepilogo',['Indicatore',r.month],[
    ['Browser unici con consenso',r.visitors],['Preventivi',r.preventivo],
    ['Assistenza',r.assistenza],['Contatti generici',r.contatti],
    ['Click telefono',r.phone],['Click WhatsApp',r.whatsapp],
    ['Click PDF',Object.values(r.pdf).reduce((a,b)=>a+b,0)]
  ]);
  sheet('Visite',['Data','Browser unici'],r.daily.map(d=>[d.date,d.count]));
  for(const [key,name] of [['product','Prodotti'],['pdf','Schede PDF']])
    sheet(name,['Scheda',key==='pdf'?'Click':'Visualizzazioni'],Object.entries(r[key]).sort((a,b)=>b[1]-a[1]));
  const fields=['nome','azienda','email','telefono','comune','ambito','soluzione','provenienza','utenze','marca_modello','messaggio','descrizione'];
  sheet('Richieste',['Data e ora italiana','Tipo','Stato',...fields],contacts.map(c=>[
    new Date(c.created).toLocaleString('it-IT',{timeZone:'Europe/Rome'}),c.type,c.status,
    ...fields.map(k=>String(c.fields[k]||''))
  ]));
  return book.xlsx.writeBuffer();
}
