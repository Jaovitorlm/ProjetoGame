// Chamadas do painel de admin (/admin). A senha do admin fica só no aparelho do admin.
import type { Ack } from '@bi/shared';
import { gravarLocal, lerLocal } from './conexao.svelte';

const CHAVE_DA_SENHA = 'bi.senhaAdmin';

export function senhaDoAdminSalva(): string | null {
  return lerLocal(CHAVE_DA_SENHA);
}

export function guardarSenhaDoAdmin(senha: string | null): void {
  gravarLocal(CHAVE_DA_SENHA, senha);
}

/** GET quando não há corpo; POST com JSON quando há. A resposta 401 apaga a senha guardada. */
export async function pedirAoAdmin<T>(caminho: string, corpo?: unknown): Promise<Ack<T>> {
  const senha = senhaDoAdminSalva();
  if (!senha) return { ok: false, erro: 'Digite a senha do admin.' };
  try {
    const resposta = await fetch(`/api/admin${caminho}`, {
      method: corpo === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${senha}`, ...(corpo === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    if (resposta.status === 401) guardarSenhaDoAdmin(null);
    return (await resposta.json()) as Ack<T>;
  } catch {
    return { ok: false, erro: 'Sem conexão com o servidor.' };
  }
}
