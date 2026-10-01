const fs=require('fs');
const path=require('path');
const manifest=JSON.parse(fs.readFileSync('ASSETS-MANIFEST.json','utf8'));
for(const initial of [
 {file:'peoes/periquito-referencia-v2.png',prompt:'Official UEC Periquitão adapted into a full-body square toy reference. Final prompt and official source in raw/peoes/PERiquitao-v2.md.',approvedByUser:true},
 {file:'peoes/viola-caipira-referencia.png',prompt:'Anthropomorphic ten-string viola caipira toy, square PNG. Initial and edit prompts in raw/peoes/PROMPTS-GERADOS.md.'}
]) if(!manifest.jobs.some(x=>x.file===initial.file)) manifest.jobs.push(initial);
const existing=[];
for(const dir of ['peoes','construcoes','estacoes','casas','cartas','pecas','dinheiro','logo','telas']) {
 if(!fs.existsSync('raw/'+dir)) continue;
 for(const file of fs.readdirSync('raw/'+dir)) if(file.endsWith('.png')) existing.push(dir+'/'+file);
}
for(const job of manifest.jobs) {
 const escaped=job.file.replace(/\.png$/,'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const versions=existing.filter(file=>new RegExp('^'+escaped+'-v\\d+\\.png$').test(file));
 versions.sort((a,b)=>Number(b.match(/-v(\d+)\.png$/)[1])-Number(a.match(/-v(\d+)\.png$/)[1]));
 job.selectedFile=versions[0]||job.file;
 if(existing.includes(job.selectedFile)) job.status='generated';
}
manifest.generated=manifest.jobs.filter(x=>x.status==='generated').length;
manifest.total=manifest.jobs.length;
fs.writeFileSync('ASSETS-MANIFEST.json',JSON.stringify(manifest,null,2));
const selected=new Set(manifest.jobs.filter(job=>existing.includes(job.selectedFile)).map(job=>job.selectedFile));
const cards=existing.sort((a,b)=>Number(!selected.has(a))-Number(!selected.has(b))||a.localeCompare(b)).map(file=>`<article data-category="${file.split('/')[0]}" data-old="${!selected.has(file)}" ${!selected.has(file)?'hidden':''}><a href="raw/${file}" target="_blank"><img src="raw/${file}" loading="lazy" alt="${file}"></a><p>${file}${!selected.has(file)?' (conceito anterior)':''}${manifest.jobs.find(j=>j.selectedFile===file)?.reviewState==='rejected-awaiting-reference'?' <strong style="color:#ffbe63">Revisão pendente: conceito rejeitado, aguardando referência.</strong>':''}</p></article>`).join('');
fs.writeFileSync('GALERIA.html',`<!doctype html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Assets: Banco Imobiliário Uberlândia</title><style>body{margin:0;background:#141821;color:#fbf5e6;font:16px system-ui}header{padding:28px;max-width:1000px;margin:auto}h1{color:#f4a83a}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px;padding:24px}article{background:#242a35;padding:12px;border-radius:14px}article[hidden]{display:none}img{width:100%;height:270px;object-fit:contain;background:#fbf5e6;border-radius:8px}p{font-size:13px;overflow-wrap:anywhere}a{color:#7fd3f7}select{margin:12px;padding:8px;background:#242a35;color:#fbf5e6;border:1px solid #7fd3f7;border-radius:8px}</style><header><h1>Banco Imobiliário Uberlândia</h1><p>Galeria de arte original. Clique nas imagens para abrir o PNG.</p><p>${manifest.generated} de ${manifest.total} assets gerados. Referências 3D ainda precisam de conversão em GLB no Tripo.</p><p>Periquitão aprovado. Victor & Léo juntos num único peão. Estudante: menino nerdzinho. As revisões mais recentes aparecem primeiro.</p><label>Categoria<select id="category"><option value="all">Todas</option>${['peoes','construcoes','estacoes','casas','cartas','pecas','dinheiro','logo','telas'].map(dir=>'<option value="'+dir+'">'+dir+'</option>').join('')}</select></label><label><input id="old" type="checkbox"> Mostrar conceitos anteriores</label></header><main>${cards}</main><script>const category=document.getElementById('category'),old=document.getElementById('old');function filter(){document.querySelectorAll('article').forEach(card=>card.hidden=(category.value!=='all'&&category.value!==card.dataset.category)||(!old.checked&&card.dataset.old==='true'));}category.onchange=filter;old.onchange=filter;</script></html>`);
console.log(`${manifest.generated}/${manifest.total} novos assets; ${existing.length} PNGs na galeria.`);
