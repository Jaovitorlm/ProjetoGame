// Descobre os endereços IPv4 da rede local (para o QR code e para mostrar no terminal).
import os from 'node:os';

interface Candidato {
  ip: string;
  interfaceNome: string;
  pontos: number;
}

const VIRTUAIS = /vethernet|virtual|vmware|vbox|virtualbox|hyper-v|wsl|docker|loopback|tailscale|zerotier|hamachi|bluetooth|vpn|tap|tun/i;
const FISICAS = /wi-?fi|wlan|wireless|ethernet|eth\d|en\d|wl/i;

function pontuar(ip: string, nome: string): number {
  let p = 0;
  if (ip.startsWith('192.168.')) p += 30;
  else if (ip.startsWith('10.')) p += 20;
  else if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) p += 10;
  if (FISICAS.test(nome)) p += 15;
  if (VIRTUAIS.test(nome)) p -= 50;
  // Faixa padrão do VirtualBox (host-only).
  if (ip.startsWith('192.168.56.')) p -= 40;
  // Link-local (sem DHCP): quase nunca é o endereço certo.
  if (ip.startsWith('169.254.')) p -= 60;
  return p;
}

/** IPv4 não internos, do mais provável (Wi-Fi/Ethernet da casa) ao menos provável. */
export function ipsLocais(): string[] {
  const candidatos: Candidato[] = [];
  const interfaces = os.networkInterfaces();
  for (const [nome, lista] of Object.entries(interfaces)) {
    for (const info of lista ?? []) {
      const familia = info.family as string | number;
      if ((familia !== 'IPv4' && familia !== 4) || info.internal) continue;
      candidatos.push({ ip: info.address, interfaceNome: nome, pontos: pontuar(info.address, nome) });
    }
  }
  candidatos.sort((a, b) => b.pontos - a.pontos);
  const vistos = new Set<string>();
  return candidatos.map((c) => c.ip).filter((ip) => (vistos.has(ip) ? false : (vistos.add(ip), true)));
}

/** IP principal para o QR code. Pode ser forçado com a variável de ambiente HOST_PUBLICO. */
export function ipPrincipal(): string {
  const forcado = process.env.HOST_PUBLICO?.trim();
  if (forcado) return forcado;
  return ipsLocais()[0] ?? 'localhost';
}

/**
 * Endereço público do servidor online, sem barra no fim (ex.: https://uaipoly.onrender.com).
 * O Render preenche RENDER_EXTERNAL_URL sozinho; URL_PUBLICA serve para outro serviço ou domínio próprio.
 */
export function urlPublica(): string | undefined {
  const url = (process.env.URL_PUBLICA || process.env.RENDER_EXTERNAL_URL)?.trim();
  return url ? url.replace(/\/+$/, '') : undefined;
}

/** Endereços completos para mostrar ao dono: o público quando online, senão http://ip:porta da rede local. */
export function urlsLocais(porta: number): string[] {
  const publica = urlPublica();
  if (publica) return [publica];
  const principal = ipPrincipal();
  const ips = [principal, ...ipsLocais().filter((ip) => ip !== principal)];
  return ips.map((ip) => `http://${ip}:${porta}`);
}

/** Origem permitida no CORS: localhost, IPs privados, nomes .local, o próprio HOST_PUBLICO ou o endereço público. */
export function origemDaRedeLocal(origem: string | undefined): boolean {
  if (!origem) return true;
  let host: string;
  try {
    host = new URL(origem).hostname;
  } catch {
    return false;
  }
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1') return true;
  if (host.endsWith('.local')) return true;
  if (/^192\.168\./.test(host) || /^10\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  const forcado = process.env.HOST_PUBLICO?.trim();
  if (forcado && host === forcado) return true;
  const publica = urlPublica();
  if (publica && host === new URL(publica).hostname) return true;
  return false;
}
