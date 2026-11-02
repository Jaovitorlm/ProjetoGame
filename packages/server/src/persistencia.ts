// Salvamento das salas (e dos pedidos de peão) em JSON: no disco (PC, Termux) ou no Upstash Redis (servidor online, cujo disco é apagado ao dormir).
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LISTA_PEOES, REGRAS_PADRAO, ehPeaoExtra, ehPeaoFixo, type Peao } from '@bi/shared';
import { codigoValido, type SalaSalva } from './salas';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

/** Pasta padrão: `saves/` na raiz do projeto (pode ser trocada com SAVES_DIR). */
export function pastaSavesPadrao(): string {
  return process.env.SAVES_DIR?.trim() || path.resolve(AQUI, '../../../saves');
}

/** Diz se a chave pode virar nome de arquivo ou campo do Redis (as lidas fora do padrão são ignoradas). */
export type ChaveValida = (chave: string) => boolean;

/** Onde as salas ficam guardadas. Recebe só códigos já validados. */
export interface Armazem {
  /** Para mostrar no terminal ao subir o servidor. */
  readonly descricao: string;
  gravar(codigo: string, conteudo: string): Promise<void>;
  apagar(codigo: string): Promise<void>;
  lerTodas(): Promise<{ codigo: string; conteudo: string }[]>;
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Um arquivo `<CODIGO>.json` por sala, com escrita atômica (arquivo temporário + rename). */
export class ArmazemEmDisco implements Armazem {
  constructor(
    readonly pasta: string = pastaSavesPadrao(),
    private readonly valida: ChaveValida = codigoValido,
  ) {}

  get descricao(): string {
    return this.pasta;
  }

  private arquivo(codigo: string): string {
    return path.join(this.pasta, `${codigo}.json`);
  }

  async gravar(codigo: string, conteudo: string): Promise<void> {
    const destino = this.arquivo(codigo);
    await fs.mkdir(this.pasta, { recursive: true });
    const temp = `${destino}.${process.pid}.tmp`;
    await fs.writeFile(temp, conteudo, 'utf8');
    // No Windows o rename pode falhar por alguns milissegundos se o antivírus estiver lendo o arquivo.
    for (let tentativa = 0; ; tentativa++) {
      try {
        await fs.rename(temp, destino);
        return;
      } catch (e) {
        const codigoErro = (e as NodeJS.ErrnoException).code;
        if (tentativa < 5 && (codigoErro === 'EPERM' || codigoErro === 'EBUSY' || codigoErro === 'EACCES')) {
          await espera(50 * (tentativa + 1));
          continue;
        }
        await fs.rm(temp, { force: true }).catch(() => {});
        throw e;
      }
    }
  }

  async apagar(codigo: string): Promise<void> {
    await fs.rm(this.arquivo(codigo), { force: true });
  }

  async lerTodas(): Promise<{ codigo: string; conteudo: string }[]> {
    await fs.mkdir(this.pasta, { recursive: true });
    const lidas: { codigo: string; conteudo: string }[] = [];
    for (const nome of await fs.readdir(this.pasta)) {
      if (!nome.endsWith('.json')) continue;
      const codigo = nome.slice(0, -'.json'.length);
      if (!this.valida(codigo)) continue;
      lidas.push({ codigo, conteudo: await fs.readFile(path.join(this.pasta, nome), 'utf8') });
    }
    return lidas;
  }
}

/** Todas as salas num único hash do Upstash Redis, pela API REST (sem pacote extra). */
export class ArmazemUpstash implements Armazem {
  static readonly CHAVE = 'bi:salas';

  constructor(
    private readonly url: string,
    private readonly token: string,
    private readonly buscar: typeof fetch = fetch,
    private readonly hash: string = ArmazemUpstash.CHAVE,
    private readonly valida: ChaveValida = codigoValido,
  ) {}

  get descricao(): string {
    return `Upstash (${new URL(this.url).hostname})`;
  }

  private async comando(...partes: string[]): Promise<unknown> {
    const resposta = await this.buscar(this.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(partes),
    });
    const corpo = (await resposta.json().catch(() => ({}))) as { result?: unknown; error?: string };
    if (!resposta.ok || corpo.error) {
      throw new Error(`Upstash respondeu ${resposta.status}: ${corpo.error ?? 'sem detalhe'}`);
    }
    return corpo.result;
  }

  async gravar(codigo: string, conteudo: string): Promise<void> {
    await this.comando('HSET', this.hash, codigo, conteudo);
  }

  async apagar(codigo: string): Promise<void> {
    await this.comando('HDEL', this.hash, codigo);
  }

  async lerTodas(): Promise<{ codigo: string; conteudo: string }[]> {
    // HGETALL devolve uma lista achatada: [campo1, valor1, campo2, valor2, ...].
    const lista = await this.comando('HGETALL', this.hash);
    if (!Array.isArray(lista)) return [];
    const lidas: { codigo: string; conteudo: string }[] = [];
    for (let i = 0; i + 1 < lista.length; i += 2) {
      const codigo = lista[i];
      const conteudo = lista[i + 1];
      if (typeof codigo === 'string' && typeof conteudo === 'string' && this.valida(codigo)) {
        lidas.push({ codigo, conteudo });
      }
    }
    return lidas;
  }
}

/** Upstash quando as duas variáveis de ambiente existem (servidor online); senão, a pasta de saves. */
export function armazemPadrao(): Armazem {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (url && token) return new ArmazemUpstash(url, token);
  return new ArmazemEmDisco();
}

/** Pedidos de peão: hash `bi:peoes` no Upstash, ou `saves/peoes/` no disco. */
export function armazemDePeoes(pastaSaves?: string): Armazem {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!pastaSaves && url && token) return new ArmazemUpstash(url, token, fetch, 'bi:peoes', ehPeaoExtra);
  return new ArmazemEmDisco(path.join(pastaSaves ?? pastaSavesPadrao(), 'peoes'), ehPeaoExtra);
}

/** Métricas de uso: hash `bi:metricas` no Upstash, ou `saves/metricas/` no disco. */
export function armazemDeMetricas(valida: ChaveValida, pastaSaves?: string): Armazem {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!pastaSaves && url && token) return new ArmazemUpstash(url, token, fetch, 'bi:metricas', valida);
  return new ArmazemEmDisco(path.join(pastaSaves ?? pastaSavesPadrao(), 'metricas'), valida);
}

export class Persistencia {
  /** Uma fila por sala: as escritas da mesma sala nunca se sobrepõem. */
  private filas = new Map<string, Promise<void>>();
  /** Último conteúdo pedido por sala (escritas em sequência só gravam o mais novo). */
  private pendentes = new Map<string, string | null>();

  constructor(readonly armazem: Armazem = armazemPadrao()) {}

  /** O código vira nome de arquivo ou campo do Redis: só 4 letras maiúsculas, para nunca escrever fora do lugar. */
  private conferir(codigo: string): void {
    if (!codigoValido(codigo)) throw new Error(`Código de sala inválido para salvar: ${JSON.stringify(codigo)}`);
  }

  /** Agenda o salvamento. Devolve uma promessa que resolve quando o armazém estiver atualizado. */
  salvar(sala: SalaSalva): Promise<void> {
    this.conferir(sala.codigo);
    this.pendentes.set(sala.codigo, JSON.stringify(sala, null, 1));
    return this.enfileirar(sala.codigo);
  }

  /** Agenda a remoção da sala. */
  apagar(codigo: string): Promise<void> {
    this.conferir(codigo);
    this.pendentes.set(codigo, null);
    return this.enfileirar(codigo);
  }

  /** Espera todas as escritas pendentes (usado ao desligar e nos testes). */
  async esperarTudo(): Promise<void> {
    await Promise.all([...this.filas.values()]);
  }

  private enfileirar(codigo: string): Promise<void> {
    const anterior = this.filas.get(codigo) ?? Promise.resolve();
    const proxima = anterior.then(() => this.gravarPendente(codigo)).catch((e) => {
      console.error(`[salvamento] erro ao salvar a sala ${codigo}:`, e);
    });
    this.filas.set(codigo, proxima);
    proxima.then(() => {
      if (this.filas.get(codigo) === proxima) this.filas.delete(codigo);
    });
    return proxima;
  }

  private async gravarPendente(codigo: string): Promise<void> {
    if (!this.pendentes.has(codigo)) return; // já gravado por uma escrita anterior da fila
    const conteudo = this.pendentes.get(codigo)!;
    this.pendentes.delete(codigo);
    if (conteudo === null) await this.armazem.apagar(codigo);
    else await this.armazem.gravar(codigo, conteudo);
  }

  /** Lê todas as salas salvas. Salas corrompidas são ignoradas (com aviso no terminal). */
  async carregarTodas(): Promise<SalaSalva[]> {
    const salas: SalaSalva[] = [];
    for (const { codigo, conteudo } of await this.armazem.lerTodas()) {
      try {
        const dados = JSON.parse(conteudo) as SalaSalva;
        if (!dados || typeof dados.codigo !== 'string' || !Array.isArray(dados.jogadores)) {
          throw new Error('formato inesperado');
        }
        migrarPeoesRemovidos(dados);
        migrarRegras(dados);
        salas.push(dados);
      } catch (e) {
        console.warn(`[salvamento] ignorando a sala ${codigo}: ${(e as Error).message}`);
      }
    }
    return salas;
  }
}

/**
 * Saves antigos podem ter um peão fixo que saiu do jogo (o Sabiá, em 03/10/2026): troca por um peão livre da sala.
 * Peão extra fica como está, mesmo se o admin tirar ele depois: a mesa mostra um boneco simples no lugar.
 */
function migrarPeoesRemovidos(sala: SalaSalva): void {
  const usados = new Set(sala.jogadores.map((j) => j.peao as string));
  const trocas = new Map<string, Peao>();
  for (const j of sala.jogadores) {
    if (ehPeaoFixo(j.peao) || ehPeaoExtra(j.peao)) continue;
    const livre = LISTA_PEOES.find((p) => !usados.has(p)) ?? LISTA_PEOES[0]!;
    usados.add(livre);
    trocas.set(j.id, livre);
    j.peao = livre;
  }
  for (const j of sala.estado?.jogadores ?? []) {
    const novo = trocas.get(j.id);
    if (novo) j.peao = novo;
  }
}

/** Saves antigos não têm regras criadas depois (como os honorários ao parar no Marco Zero): completa com o padrão. */
function migrarRegras(sala: SalaSalva): void {
  if (sala.estado) sala.estado.regras = { ...REGRAS_PADRAO, ...sala.estado.regras };
}
