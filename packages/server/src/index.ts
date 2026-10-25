// Ponto de entrada: sobe o servidor e mostra no terminal os endereços e o QR code para os celulares.
import QRCode from 'qrcode';
import { senhaDoJogo } from './acesso';
import { urlPublica } from './enderecos';
import { iniciarServidor } from './servidor';

async function main() {
  let servidor;
  try {
    servidor = await iniciarServidor();
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    if (err.code === 'EADDRINUSE') {
      console.error(`\nA porta ${process.env.PORT || 3000} já está em uso. Feche a outra janela do servidor ou use outra porta (ex.: set PORT=3001).\n`);
    } else {
      console.error('\nNão foi possível iniciar o servidor:', err);
    }
    process.exit(1);
  }

  const urls = servidor.urls();
  const principal = servidor.urlEntrada();
  const linha = '='.repeat(60);
  let qr = '';
  try {
    qr = await QRCode.toString(principal, { type: 'terminal', small: true });
  } catch {
    /* sem QR no terminal, segue */
  }

  console.log('');
  console.log(linha);
  console.log('  BANCO IMOBILIÁRIO UBERLÂNDIA: servidor no ar!');
  console.log(linha);
  console.log('');
  console.log(urlPublica() ? '  No celular, abra:' : '  No celular (mesmo Wi-Fi), abra:');
  console.log('');
  console.log(`      >>>  ${principal}  <<<`);
  console.log('');
  if (urls.length > 1) {
    console.log('  Se não abrir, tente um destes:');
    for (const u of urls.slice(1)) console.log(`      ${u}`);
    console.log('');
  }
  if (!urlPublica()) console.log(`  Neste PC: http://localhost:${servidor.porta}`);
  console.log(`  Tela principal (TV, notebook): ${principal}tela`);
  console.log('');
  if (qr) {
    console.log('  Ou aponte a câmera do celular para o QR code:');
    console.log(qr);
  }
  if (servidor.salasCarregadas > 0) {
    console.log(`  Partidas salvas recuperadas: ${servidor.salasCarregadas}`);
  }
  console.log(`  Salvamentos em: ${servidor.persistencia.armazem.descricao}`);
  console.log(senhaDoJogo() ? '  Entrada protegida por senha (SENHA_DO_JOGO).' : '  Entrada sem senha (só para a rede de casa).');
  if (!urlPublica()) console.log('  Celular não conecta? Veja docs/FIREWALL.md (liberar a porta no firewall).');
  console.log('  Para desligar: Ctrl+C');
  console.log(linha);
  console.log('');

  let desligando = false;
  const desligar = async () => {
    if (desligando) return;
    desligando = true;
    console.log('\nDesligando o servidor e salvando as partidas...');
    const forcar = setTimeout(() => process.exit(0), 3000);
    forcar.unref();
    await servidor.fechar().catch(() => {});
    process.exit(0);
  };
  process.on('SIGINT', desligar);
  process.on('SIGTERM', desligar);
}

main();
