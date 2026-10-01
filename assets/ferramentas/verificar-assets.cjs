const fs=require('fs');
const manifest=JSON.parse(fs.readFileSync('ASSETS-MANIFEST.json','utf8'));
const results=[];
for(const job of manifest.jobs){
 const selectedFile=job.selectedFile||job.file;
 const file='raw/'+selectedFile;
 if(!fs.existsSync(file)){results.push({file:job.file,status:'pending'});continue;}
 const b=fs.readFileSync(file);
 const png=b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
 if(!png){results.push({file:job.file,status:'invalid-format'});continue;}
 const width=b.readUInt32BE(16),height=b.readUInt32BE(20);
 const size=job.prompt.match(/Output: PNG, ([^\n]+)/)?.[1]||'';
 const ratio=size.includes('5:7')?5/7:size.includes('2:3')?2/3:size.includes('3:2')?3/2:size.includes('16:9')?16/9:size.includes('9:16')?9/16:size.includes('2:1')?2:1;
 const ratioOk=Math.abs(width/height-ratio)/ratio<0.04;
 results.push({file:job.file,selectedFile,status:ratioOk?'ok':'aspect-ratio-review',width,height,bytes:b.length});
}
console.log(JSON.stringify({generated:results.filter(x=>x.status!=='pending').length,total:results.length,issues:results.filter(x=>!['ok','pending'].includes(x.status))},null,2));
