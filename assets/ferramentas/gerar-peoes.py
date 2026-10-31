"""Gerador de peoes por foto: roda no PC do admin e atende a fila do servidor.

Uso: gerar-peoes.bat na raiz do projeto (ou python assets/ferramentas/gerar-peoes.py).
A cada pedido novo, baixa a foto, pede ao Codex (logado na conta do ChatGPT do admin, sem chave de API)
uma caricatura no estilo dos peoes do jogo, recorta o papelao com converter-figuras.py e devolve
a figura ao servidor, onde ela espera a aprovacao do admin em /admin.
O endereco do servidor e a senha do admin ficam em gerar-peoes.config.json (fora do git).
"""
import base64
import importlib.util
import io
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
# GERADOR_CONFIG troca o arquivo (testes contra um servidor local).
CONFIG = Path(os.environ.get('GERADOR_CONFIG') or RAIZ / 'gerar-peoes.config.json')
SERVIDOR_PADRAO = 'https://uaipoly.onrender.com'
ESTILO = RAIZ / 'packages' / 'client' / 'public' / 'arte' / 'peoes' / 'joao.webp'
CINZA_DO_FUNDO = (217, 217, 217)
ESPERA_SEM_PEDIDO = 30
LIMITE_DO_CODEX = 10 * 60
# O Render gratis dorme e leva perto de 1 minuto para acordar.
LIMITE_DA_REDE = 120

_spec = importlib.util.spec_from_file_location('converter_figuras', Path(__file__).with_name('converter-figuras.py'))
figuras = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(figuras)

PROMPT = """Use a ferramenta de geracao de imagem embutida (image_gen) uma unica vez e nao faca mais nada \
(nao copie, nao mova e nao crie arquivos).
A primeira imagem anexa e a referencia de estilo: um peao de papelao de um jogo de tabuleiro, caricatura cartoon \
carinhosa de corpo inteiro, cabeca um pouco grande, vista de frente, contorno escuro limpo e cores vivas.
A segunda imagem e a foto enviada por um jogador.
Desenhe o personagem da foto (pessoa, bicho ou objeto) nesse mesmo estilo, bem reconhecivel: mesmo cabelo, barba, \
oculos, tom de pele e roupa da foto, sem exagerar tracos fisicos e sem deixar feio. Se a foto nao mostrar o corpo, \
invente uma roupa simples que combine. Em pe, de frente, corpo inteiro com os pes a mostra e nada cortado.
Fundo cinza claro totalmente liso e uniforme (#d9d9d9), sem sombra, sem brilho, sem degrade, sem chao e sem texto."""


def carregar_config() -> dict:
    if CONFIG.exists():
        return json.loads(CONFIG.read_text(encoding='utf-8'))
    print('Primeira vez: configure o gerador (fica salvo em gerar-peoes.config.json).')
    servidor = input(f'Endereco do servidor [{SERVIDOR_PADRAO}]: ').strip() or SERVIDOR_PADRAO
    senha = input('Senha do admin (SENHA_DO_ADMIN do servidor): ').strip()
    config = {'servidor': servidor.rstrip('/'), 'senha_admin': senha}
    CONFIG.write_text(json.dumps(config, indent=2), encoding='utf-8')
    return config


class Servidor:
    def __init__(self, config: dict):
        self.base = config['servidor'].rstrip('/') + '/api/admin'
        self.senha = config['senha_admin']

    def post(self, caminho: str, corpo: dict) -> dict:
        pedido = urllib.request.Request(
            self.base + caminho,
            data=json.dumps(corpo).encode('utf-8'),
            headers={'Content-Type': 'application/json', 'Authorization': f'Bearer {self.senha}'},
            method='POST',
        )
        try:
            with urllib.request.urlopen(pedido, timeout=LIMITE_DA_REDE) as resposta:
                return json.loads(resposta.read())
        except urllib.error.HTTPError as e:
            detalhe = json.loads(e.read() or b'{}').get('erro', '')
            raise RuntimeError(f'servidor respondeu {e.code}: {detalhe}') from None


def ler_data_url(valor: str) -> Image.Image:
    return Image.open(io.BytesIO(base64.b64decode(valor.split(',', 1)[1])))


def pasta_das_imagens_do_codex() -> Path:
    return Path(os.environ.get('CODEX_HOME') or Path.home() / '.codex') / 'generated_images'


def sessoes_novas(antes: set[Path]) -> list[Path]:
    pasta = pasta_das_imagens_do_codex()
    return [p for p in pasta.iterdir() if p.is_dir() and p not in antes] if pasta.exists() else []


def desenhar(foto: Image.Image, ajuste: str | None) -> Image.Image:
    """Chama o Codex com a referencia de estilo e a foto, e devolve a imagem que ele gerou.
    Cada execucao do Codex grava numa pasta de sessao nova: a imagem vem de la, e a pasta e apagada
    depois, para o desenho (feito a partir da foto de alguem) nao ficar guardado no PC."""
    codex = shutil.which('codex')
    if not codex:
        raise RuntimeError('o Codex nao esta instalado neste PC (npm install -g @openai/codex)')
    with tempfile.TemporaryDirectory(prefix='bi-peao-') as pasta:
        estilo = Path(pasta) / 'estilo.png'
        figura = Image.open(ESTILO).convert('RGBA')
        fundo = Image.new('RGBA', figura.size, CINZA_DO_FUNDO + (255,))
        fundo.alpha_composite(figura)
        fundo.convert('RGB').save(estilo)
        arquivo_da_foto = Path(pasta) / 'foto.png'
        foto.convert('RGB').save(arquivo_da_foto)
        prompt = PROMPT + (f'\nPedido do admin para esta tentativa: {ajuste}' if ajuste else '')
        antes = set(sessoes_novas(set()))
        resultado = subprocess.run(
            [codex, 'exec', '--skip-git-repo-check', '-s', 'read-only', '-C', pasta,
             '-i', str(estilo), '-i', str(arquivo_da_foto), '-'],
            input=prompt, text=True, encoding='utf-8', capture_output=True, timeout=LIMITE_DO_CODEX,
        )
        sessoes = sessoes_novas(antes)
        imagens = sorted((p for s in sessoes for p in s.glob('*.png')), key=lambda p: p.stat().st_mtime)
        try:
            # Outra sessao do Codex aberta ao mesmo tempo tambem cria pasta: na duvida, nao arrisca a imagem errada.
            if len(sessoes) > 1:
                raise RuntimeError('outra sessao do Codex gerou imagem ao mesmo tempo; gere de novo')
            if not imagens:
                final = (resultado.stdout or resultado.stderr or '').strip().splitlines()[-3:]
                raise RuntimeError('o Codex nao gerou imagem: ' + ' / '.join(final)[:250])
            desenho = Image.open(imagens[-1])
            desenho.load()
            return desenho
        finally:
            if len(sessoes) == 1:
                shutil.rmtree(sessoes[0], ignore_errors=True)


def para_webp(figura: Image.Image) -> str:
    w, h = figura.size
    figura = figura.resize((round(w * figuras.ALTURA_FINAL / h), figuras.ALTURA_FINAL), Image.LANCZOS)
    saida = io.BytesIO()
    figura.save(saida, 'WEBP', quality=85, method=6)
    return 'data:image/webp;base64,' + base64.b64encode(saida.getvalue()).decode('ascii')


def atender(servidor: Servidor, pedido: dict) -> None:
    print(f"\n[{time.strftime('%H:%M')}] Desenhando {pedido['nome']} ({pedido['id']})...")
    try:
        desenho = desenhar(ler_data_url(pedido['foto']), pedido.get('ajuste'))
        papelao = figuras.recortar_imagem(desenho, figuras.TOLERANCIA_DO_FUNDO, buracos=True)
    except Exception as e:  # qualquer falha da geracao vai para o admin, em vez de travar a fila
        print(f'  Falhou: {e}')
        avisar(servidor, f"/pedidos/{pedido['id']}/falhou", {'erro': str(e)})
        return
    if avisar(servidor, f"/pedidos/{pedido['id']}/figura", {'figura': para_webp(papelao)}):
        print('  Pronto! Aprove em /admin no site.')


def avisar(servidor: Servidor, caminho: str, corpo: dict) -> bool:
    """Manda o resultado ao servidor sem derrubar o gerador: o pedido pode ter sido recusado no meio
    da geracao, ou o servidor pode ter caido (nesse caso o pedido volta a fila sozinho em 10 minutos)."""
    try:
        servidor.post(caminho, corpo)
        return True
    except Exception as e:
        print(f'  O servidor nao aceitou ({e}).')
        return False


def main() -> None:
    # Com python -I as variaveis PYTHON* sao ignoradas: o acento e a saida sem atraso sao ligados aqui.
    sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
    servidor = Servidor(carregar_config())
    print(f'Gerador de peoes ligado em {servidor.base}. Para desligar: Ctrl+C.')
    while True:
        try:
            pedido = servidor.post('/fila', {}).get('pedido')
        except Exception as e:
            print(f"[{time.strftime('%H:%M')}] Sem conversa com o servidor ({e}). Tentando de novo em {ESPERA_SEM_PEDIDO} s.")
            pedido = None
        if pedido:
            atender(servidor, pedido)
        else:
            time.sleep(ESPERA_SEM_PEDIDO)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
