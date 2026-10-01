const fs = require('fs');
const manifest = JSON.parse(fs.readFileSync('ASSETS-MANIFEST.json','utf8'));
for (const job of manifest.jobs) {
  if (/casas\/(06-|08-|09-|10-|11-|14-|15-|16-|18-|20-|21-|23-|27-|35-|36-|centro-tabuleiro)/.test(job.file) && job.selectedFile !== job.file) job.reviewState = 'revised-from-real-reference';
  if (/casas\/13-/.test(job.file)) {
    const revised = job.selectedFile !== job.file;
    job.reviewState = revised ? 'revised-from-real-reference' : 'rejected-awaiting-reference';
    job.reviewNote = revised ? 'Revisão baseada em fotografia identificada de comércio do bairro.' : 'Dono rejeitou semelhança. Nova referência de Pacaembu necessária; fotos oficiais identificadas bloqueadas.';
  }
}
fs.writeFileSync('ASSETS-MANIFEST.json', JSON.stringify(manifest,null,2));
