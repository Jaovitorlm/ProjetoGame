// Reutiliza a estrutura de 40 posições e resolve sempre as versões do inventário.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'ASSETS-MANIFEST.json'), 'utf8'));
const board = JSON.parse(fs.readFileSync(path.join(root, '../packages/shared/src/data/board.json'), 'utf8'));
const target = path.join(root, 'TABULEIRO-PREVIEW.html');
const normalize = value => value.replace(/-v\d+(?=\.png$)/, '');
const selected = new Map(manifest.jobs.map(job => [normalize(job.file), job.selectedFile || job.file]));
let html = fs.readFileSync(target, 'utf8');
html = html.replace(/raw\/[^"<>]+\.png/g, previous => {
  const file = selected.get(normalize(previous.slice(4)));
  if (!file) throw new Error(`Imagem sem correspondência no inventário: ${previous}`);
  if (!fs.existsSync(path.join(root, 'raw', file))) throw new Error(`PNG selecionado ausente: ${file}`);
  return `raw/${file}`;
});
const tiles = [...html.matchAll(/class="tile"/g)].length;
if (tiles !== board.length || board.length !== 40) throw new Error(`Cobertura inesperada: ${tiles}/${board.length}`);
html = html.replace(/Imagens escolhidas no inventário em [^<]+\./, `Imagens escolhidas no inventário em ${new Date().toISOString()}.`);
fs.writeFileSync(target, html);
console.log(`Preview atualizado: ${tiles} posições, versões selectedFile e centro selecionado.`);

