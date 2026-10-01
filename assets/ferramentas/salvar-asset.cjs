const fs=require('fs');
const path=require('path');
const [file,source]=process.argv.slice(2);
if(!file||!source) throw Error('Uso: node salvar-asset.cjs caminho-relativo fonte.png');
const root=path.resolve('raw');
const target=path.resolve(root,file);
if(!target.startsWith(root+path.sep)) throw Error('Destino fora de raw/');
if(fs.existsSync(target)) throw Error('Asset existente: use um nome versionado para revisão.');
fs.mkdirSync(path.dirname(target),{recursive:true});
fs.copyFileSync(source,target);
const manifest=JSON.parse(fs.readFileSync('ASSETS-MANIFEST.json','utf8'));
const job=manifest.jobs.find(x=>x.file===file);
if(job){job.status='generated';job.sourceFile=source;job.bytes=fs.statSync(target).size;}
fs.writeFileSync('ASSETS-MANIFEST.json',JSON.stringify(manifest,null,2));
require('./atualizar-galeria.cjs');
