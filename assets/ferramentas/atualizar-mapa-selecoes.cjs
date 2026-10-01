const fs = require('fs');
const manifest = JSON.parse(fs.readFileSync('ASSETS-MANIFEST.json','utf8'));
const mapa = JSON.parse(fs.readFileSync('MAPA-ASSETS.json','utf8'));
const normalize = value => value.replace(/-v\d+(?=\.png$)/,'');
const selected = new Map(manifest.jobs.map(j=>[normalize('raw/'+j.file),'raw/'+j.selectedFile]));
function refresh(value) {
  if (typeof value === 'string') return selected.get(normalize(value)) || value;
  if (Array.isArray(value)) return value.map(refresh);
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) value[key] = refresh(value[key]);
  }
  return value;
}
refresh(mapa);
mapa.snapshotUtc = new Date().toISOString();
fs.writeFileSync('MAPA-ASSETS.json',JSON.stringify(mapa,null,2));
