import {copyFile,cp,mkdir,readdir} from 'node:fs/promises';
await mkdir('dist/cms',{recursive:true});
for(const name of await readdir('.')){
  if(/\.(html|css|js)$/.test(name)||['logo.svg','robots.txt','sitemap.xml'].includes(name))
    await copyFile(name,'dist/'+name);
}
await copyFile('cms/defaults.json','dist/cms/defaults.json');
for(const dir of ['img','prodotti','schede'])await cp(dir,'dist/'+dir,{recursive:true});
