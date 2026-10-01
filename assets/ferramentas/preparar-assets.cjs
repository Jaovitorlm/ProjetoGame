const fs = require('fs');
const text = fs.readFileSync('PROMPTS.md', 'utf8');
const A = text.match(/\*\*Bloco A:[\s\S]*?```\r?\n([\s\S]*?)```/)[1].trim();
const B = text.match(/\*\*Bloco B:[\s\S]*?```\r?\n([\s\S]*?)```/)[1].trim();
const C = text.match(/\*\*Bloco C:[\s\S]*?```\r?\n([\s\S]*?)```/)[1].trim();
const jobs = [];
const add = (file, prompt, type, size) => jobs.push({file, prompt: `Use case: stylized-concept. Asset: ${type}. Output: PNG, ${size}.\n${prompt}`, status:'pending'});
const sections = text.split(/(?=### 4\.)/);
for (const section of sections) {
 const number = section.match(/^### (4\.\d)/)?.[1];
 if (!number) continue;
 const blocks = [...section.matchAll(/```\r?\n([\s\S]*?)```/g)];
 for (const block of blocks) {
  const before = section.slice(0,block.index);
  const head = before.slice(before.lastIndexOf('**'));
  const titleMatches = [...before.matchAll(/^\*\*([^\n]+?)\*\*[^\n]*/gm)];
  const title = titleMatches.at(-1)?.[0] || '';
  const context = before.slice(titleMatches.at(-1)?.index || 0);
  const prompt = block[1].trim();
  if (number === '4.1') {
   const files = [...context.matchAll(/assets\/raw\/peoes\/([a-z-]+)-referencia\.png/g)].map(x=>x[1]);
   for (const name of files) if (!['periquito','viola-caipira'].includes(name)) add(`peoes/${name}-referencia.png`,prompt+(name==='leo'?' For this brother use a solid burgundy shirt and a viola caipira rather than plaid shirt and guitar.':'')+'\n'+A+' No pedestal. Arms separated from torso, feet slightly apart. Simplified toy sculpting rather than realistic microtexture.', '3D character reference','square 1024x1024 or larger');
  }
  if (number === '4.2' && !prompt.startsWith('Four')) {
   const name = context.match(/construcoes\/([a-z-]+)-referencia\.png/)?.[1];
   if(name) add(`construcoes/${name}-referencia.png`,prompt+'\n'+A.replace('front view','three-quarter front view')+' No pedestal. Smooth simplified sculpting.', '3D building reference','square 1024x1024 or larger');
  }
  if (number === '4.3') {
   const names=['matinho-seco','poste-cemig','boi-rodeio','palco-sertanejo','onibus-sit','estudante'];
   const i=blocks.indexOf(block);
   add(`estacoes/${names[i]}-referencia.png`,prompt+'\n'+A.replace('no props unless described','include only props described').replace('front view',names[i]==='onibus-sit'?'side three-quarter view':'front view'), '3D seasonal prop reference','square 1024x1024 or larger');
  }
  if (number === '4.4') {
   const name = context.match(/`([a-z0-9-]+\.png)`/)?.[1];
   if(name) { const corner=/^(00|10|20|30)-/.test(name); const center=name==='centro-tabuleiro.png'; add(`casas/${name}`,prompt+'\n'+B, 'printed board illustration',corner?'square 1024x1024':center?'square 2048x2048':'portrait 2:3, 1024x1536'); }
  }
  if (number === '4.5') {
   const path = context.match(/assets\/raw\/([a-z]+\/[a-z-]+\.png)/)?.[1];
   if(path && !path.includes('nota-')) {
    let size=path.startsWith('cartas/')?'portrait 5:7, 1000x1400':path.startsWith('logo/')?'landscape 3:2, 2048 wide':'square 2048x2048';
    if(path.startsWith('telas/')) {
     add(path,prompt+'\n'+C,'game screen background','landscape 16:9, 1920x1080');
     add(path.replace('paisagem','retrato'),prompt+'\n'+C,'game screen background','portrait 9:16, 1080x1920');
    } else add(path,prompt+'\n'+C,'board game graphic',size);
   }
  }
 }
}
const extras = [
 ['seco','A tuft of dry yellow grass with a dusty rock.'],
 ['chuva','A shallow blue rain puddle with a glossy surface.'],
 ['camaru','A short string of colorful triangle bunting flags on two tiny poles.'],
 ['aulas','A small clothesline with a backpack and a t-shirt.']
];
for(const [name,prompt] of extras) add(`construcoes/kit-${name}-referencia.png`,prompt+'\n'+A,'3D season accessory reference','square 1024x1024');
const money=[['1','white and light gray','a pao de queijo'],['5','pink (#e66fb4)','a pequi fruit'],['10','yellow (#f5d327)','a yellow ipe tree'],['20','light blue (#7fd3f7)','a rufous-bellied thrush bird'],['50','orange (#f39237)','a viola caipira guitar'],['100','green (#2fa84f)','a white Nelore bull'],['500','dark blue (#2b4fa8)','a modernist acoustic shell stage']];
for(const [value,color,symbol] of money) add(`dinheiro/nota-${value}.png`,`A cartoon board game banknote, horizontal, main color ${color}, ornamental guilloche border, a triangle emblem on the left, a cute illustration of ${symbol} in an oval on the right, a large clear number "${value}" in the corners and center, small text "BANCO DO TRIÂNGULO" at the top, playful and clean.\n${C}`,'board game banknote','landscape 2:1, 1600x800');
const priority=['construcoes/casa-referencia.png','construcoes/condominio-referencia.png','casas/03-tapuirama.png','casas/24-av-afonso-pena.png','casas/29-ufu-campus-santa-monica.png','cartas/verso-sorte.png','cartas/verso-reves.png','logo/logo.png'];
jobs.sort((a,b)=>(priority.includes(a.file)?priority.indexOf(a.file):-1+priority.length+1)-(priority.includes(b.file)?priority.indexOf(b.file):-1+priority.length+1));
for(const job of jobs) fs.mkdirSync('raw/'+job.file.split('/')[0],{recursive:true});
fs.writeFileSync('ASSETS-MANIFEST.json',JSON.stringify({source:'PROMPTS.md',generator:'built-in image_gen',jobs},null,2));
console.log(JSON.stringify({count:jobs.length,files:jobs.map(x=>x.file)},null,2));
