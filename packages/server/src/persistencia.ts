// Salvamento das salas em JSON no disco, com escrita atômica (arquivo temporário + rename).
import { promises as fs, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LISTA_PEOES, REGRAS_PADRAO, type Peao } from '@bi/shared';
import { codigoValido, type SalaSalva } from './salas';

const AQUI = path.dirname(fileURLToPath(import.meta.url));

/** Pasta padrão: `saves/` na raiz do projeto (pode ser trocada com SAVES_DIR). */
export function pastaSavesPadrao(): string {
  return process.env.SAVES_DIR?.trim() || path.resolve(AQUI, '../../../saves');
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class Persistencia {
  /** Uma fila por sala: as escritas da mesma sala nunca se sobrepõem. */
  private filas = new Map<string, Promise<void>>();
  /** Último conteúdo pedido por sala (escritas em sequência só gravam o mais novo). */
  private pendentes = new Map<string, string | null>();

  constructor(readonly pasta: string = pastaSavesPadrao()) {}

  /** O código vira nome de arquivo: só 4 letras maiúsculas, para nunca escrever fora da pasta de saves. */
  private arquivo(codigo: string): string {
    if (!codigoValido(codigo)) throw new Error(`Código de sala inválido para salvar: ${JSON.stringify(codigo)}`);
    return path.join(this.pasta, `${codigo}.json`);
  }

  /** Agenda o salvamento. Devolve uma promessa que resolve quando o disco estiver atualizado. */
  salvar(sala: SalaSalva): Promise<void> {
    this.arquivo(sala.codigo);
    this.pendentes.set(sala.codigo, JSON.stringify(sala, null, 1));
    return this.enfileirar(sala.codigo);
  }

  /** Agenda a remoção do arquivo da sala. */
  apagar(codigo: string): Promise<void> {
    this.arquivo(codigo);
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
    const destino = this.arquivo(codigo);
    if (conteudo === null) {
      await fs.rm(destino, { force: true });
      return;
    }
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

  /** Lê todas as salas salvas. Arquivos corrompidos são ignorados (com aviso no terminal). */
  carregarTodas(): SalaSalva[] {
    if (!existsSync(this.pasta)) {
      mkdirSync(this.pasta, { recursive: true });
      return [];
    }
    const salas: SalaSalva[] = [];
    for (const nome of readdirSync(this.pasta)) {
      if (!nome.endsWith('.json') || !codigoValido(nome.slice(0, -'.json'.length))) continue;
      try {
        const dados = JSON.parse(readFileSync(path.join(this.pasta, nome), 'utf8')) as SalaSalva;
        if (!dados || typeof dados.codigo !== 'string' || !Array.isArray(dados.jogadores)) {
          throw new Error('formato inesperado');
        }
        migrarPeoesRemovidos(dados);
        migrarRegras(dados);
        salas.push(dados);
      } catch (e) {
        console.warn(`[salvamento] ignorando ${nome}: ${(e as Error).message}`);
      }
    }
    return salas;
  }
}

/** Saves antigos podem ter um peão que saiu do jogo (o Sabiá, em 03/10/2026): troca por um peão livre da sala. */
function migrarPeoesRemovidos(sala: SalaSalva): void {
  const validos = LISTA_PEOES as readonly string[];
  const usados = new Set(sala.jogadores.map((j) => j.peao as string));
  const trocas = new Map<string, Peao>();
  for (const j of sala.jogadores) {
    if (validos.includes(j.peao)) continue;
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
