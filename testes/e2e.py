"""Teste ponta a ponta: servidor real + interface buildada, dois celulares e tela principal (Playwright).

Rodar na raiz: pnpm --filter @bi/client build && python testes/e2e.py
Precisa de: pip install playwright (usa o Chrome instalado no PC).
"""
import os, re, socket, subprocess, sys, time, tempfile
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(RAIZ, 'docs', 'screenshots')
SCRATCH = tempfile.mkdtemp(prefix='bi-e2e-')


def porta_livre():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


PORTA = porta_livre()
saves = tempfile.mkdtemp(prefix='bi-saves-', dir=SCRATCH)
env = dict(os.environ, PORT=str(PORTA), SAVES_DIR=saves)
srv = subprocess.Popen('npx tsx src/index.ts', cwd=os.path.join(RAIZ, 'packages', 'server'), env=env, shell=True,
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
for _ in range(120):
    try:
        socket.create_connection(('127.0.0.1', PORTA), timeout=0.5).close(); break
    except OSError:
        time.sleep(0.25)
else:
    print(srv.stdout.read().decode(errors='ignore')); sys.exit('servidor não subiu')

URL = f'http://127.0.0.1:{PORTA}'
falhas = []
def checar(cond, msg):
    print(('OK   ' if cond else 'FALHA') + ' ' + msg)
    if not cond: falhas.append(msg)

try:
    with sync_playwright() as p:
        nav = p.chromium.launch(headless=True, channel='chrome')
        celular = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        a = nav.new_context(**celular).new_page()
        b = nav.new_context(**celular).new_page()
        erros = []
        for pg, nome in ((a, 'A'), (b, 'B')):
            pg.on('pageerror', lambda e, n=nome: erros.append(f'{n}: {e}'))

        a.goto(URL); a.wait_for_load_state('networkidle')
        checar(a.evaluate("[...document.styleSheets].every(s => !s.href || !s.href.includes('googleapis'))"), 'sem fontes do Google por CDN')
        a.fill('#nome', 'João'); a.get_by_role('button', name='Criar sala').click()
        a.wait_for_function("localStorage.getItem('bi.sala')")
        codigo = a.evaluate("localStorage.getItem('bi.sala')")
        print('sala', codigo)
        b.goto(f'{URL}/?sala={codigo}'); b.wait_for_load_state('networkidle')
        b.fill('#nome', 'Mônica'); b.locator('.peao').nth(4).click(); b.get_by_role('button', name='Entrar na sala').click()
        a.wait_for_function("document.querySelector('.btn.primario.largo') && !document.querySelector('.btn.primario.largo').disabled", timeout=10000)
        a.locator('.btn.primario.largo').click()
        a.wait_for_selector('.partida'); b.wait_for_selector('.partida')
        checar(a.locator('.mesa').count() == 1, 'sem tela principal: celular mostra o tabuleiro')

        def quem_joga():
            for pg in (a, b):
                if pg.locator('.barra .principais .btn:not([disabled])').count():
                    return pg
            return None

        def passo():
            for pg in (a, b):
                if pg.locator('.fundo-carta').count(): pg.locator('.fundo-carta').click()
                if pg.locator('.fundo-roleta').count(): pg.locator('.fundo-roleta').click()
                # A carta da casa abre sozinha na decisão de compra e cobre a barra: decide por ela.
                # Ao cair numa casa própria a carta também abre sozinha, com o botão de construir: o teste só a fecha.
                for rotulo in ('Comprar por', 'Seguir sem comprar', 'Não comprar', 'Desistir', '👍 Aprovar', 'Fechar'):
                    try:
                        btn = pg.get_by_role('button', name=rotulo, exact=(rotulo == 'Fechar'))
                        if btn.count() and btn.first.is_enabled(timeout=800):
                            btn.first.click(timeout=2000); pg.wait_for_timeout(300); return True
                    except Exception:
                        # O botão sumiu entre olhar e clicar (o estado novo entrou): o laço tenta de novo.
                        continue
            pg = quem_joga()
            if not pg: return False
            botoes = pg.locator('.barra .principais .btn:not([disabled])')
            textos = [t for t in botoes.all_inner_texts() if 'Fal' not in t]
            if not textos: return False
            alvo = next((t for t in textos if t.startswith('Comprar')), None) or next((t for t in textos if 'Recusar' in t), None) \
                or next((t for t in textos if 'Rolar' in t), None) or next((t for t in textos if 'Encerrar' in t), None) \
                or next((t for t in textos if 'Pagar' in t), None) or textos[0]
            try:
                pg.locator('.barra .principais .btn', has_text=alvo).first.click(timeout=3000)
            except Exception:
                # O estado novo entra quando a animação termina: o botão pode ter trocado entre ler e clicar. O laço tenta de novo.
                return False
            pg.wait_for_timeout(350)
            return True

        for _ in range(6): passo()
        # O estado novo entra quando a animação termina: espera os botões voltarem antes de olhar quem joga.
        a.wait_for_timeout(6000)

        # "Sua vez!" depois de recarregar: recarrega o celular da vez e confere a faixa.
        da_vez = quem_joga()
        if da_vez:
            da_vez.reload(); da_vez.wait_for_selector('.partida')
            checar(da_vez.locator('.faixa-vez').count() == 1, 'aviso "Sua vez!" aparece depois de recarregar')
            checar(da_vez.evaluate("localStorage.getItem('bi.token')") is not None, 'token continua salvo após o resume')

        # Feed: "Mônica" não destaca "Santa Mônica" por texto.
        destacadas_b = b.locator('.feed li.minha').all_inner_texts()
        erradas = [t for t in destacadas_b if t.startswith('João tirou') or t.startswith('João foi para')]
        checar(not erradas, f'feed de B não destaca jogadas do João: {erradas}')
        destacadas_a = a.locator('.feed li.minha').all_inner_texts()
        checar(any(t.startswith('João') for t in destacadas_a) or not destacadas_a, f'feed de A destaca as próprias jogadas: {destacadas_a[:2]}')

        # Liga a tela principal.
        tela = nav.new_context(viewport={'width': 1600, 'height': 900}).new_page()
        tela.on('pageerror', lambda e: erros.append(f'tela: {e}'))
        tela.goto(f'{URL}/tela?sala={codigo}')
        tela.wait_for_selector('main.tela', timeout=15000)
        a.wait_for_selector('.controle', timeout=10000); b.wait_for_selector('.controle', timeout=10000)
        checar(a.locator('.mesa').count() == 0 and b.locator('.mesa').count() == 0, 'com tela principal: celulares sem tabuleiro (modo controle)')
        checar(a.locator('.dado.animar').count() == 0, 'modo controle: dados sem animação')

        # O aviso some sozinho e o laço abaixo pode demorar entre uma olhada e outra: um observador guarda tudo que apareceu.
        for pagina in (a, b):
            pagina.evaluate("""() => {
                window.__avisos = [];
                new MutationObserver(() => {
                    for (const el of document.querySelectorAll('.toast')) {
                        const t = el.innerText;
                        if (t && !window.__avisos.includes(t)) window.__avisos.push(t);
                    }
                }).observe(document.body, { childList: true, subtree: true, characterData: true });
            }""")

        # Joga até alguém girar a roleta (Previsão do Tempo).
        viu_roleta = False
        for i in range(450):
            if not passo(): a.wait_for_timeout(300)
            # Na mesa 3D o aviso do efeito aparece depois que a roleta gira; sem WebGL vale a roleta 2D.
            if tela.locator('.aviso-estacao, .fundo-roleta').count():
                viu_roleta = True
                checar(a.locator('.fundo-roleta').count() == 0 and b.locator('.fundo-roleta').count() == 0,
                       'roleta: celulares não mostram a roleta inteira')
                # O resumo no celular vem da estimativa da animação da tela grande: pode chegar um pouco depois do aviso dela.
                toasts = []
                for _ in range(40):
                    toasts = a.evaluate('window.__avisos') + b.evaluate('window.__avisos')
                    if any('Roleta' in t for t in toasts): break
                    a.wait_for_timeout(250)
                checar(any('Roleta' in t for t in toasts), f'roleta: celulares mostram resumo curto {toasts}')
                a.screenshot(path=os.path.join(SHOTS, 'cliente-e2e-roleta-A.png'))
                break
        checar(viu_roleta, 'alguém caiu na Previsão do Tempo durante o teste')
        if not viu_roleta:
            print('DEBUG feed A', a.locator('.feed li').all_inner_texts()[:6])
            print('DEBUG barra A', a.locator('.barra').inner_text()[:200])
            print('DEBUG barra B', b.locator('.barra').inner_text()[:200])
            a.screenshot(path=os.path.join(SCRATCH, 'debug-a.png')); b.screenshot(path=os.path.join(SCRATCH, 'debug-b.png'))
        tela.wait_for_timeout(3500)
        for _ in range(3): passo()
        tela.wait_for_timeout(3500)
        if tela.locator('.fundo-carta').count(): tela.locator('.fundo-carta').click()
        tela.wait_for_timeout(400)
        tela.screenshot(path=os.path.join(SHOTS, 'cliente-e2e-tela.png'))
        b.wait_for_timeout(500)
        b.screenshot(path=os.path.join(SHOTS, 'cliente-e2e-turno-B.png'))

        # Fecha a tela principal: celulares voltam a mostrar o tabuleiro.
        tela.context.close()
        a.wait_for_selector('.mesa', timeout=10000)
        checar(b.locator('.mesa').count() == 1, 'sem a tela principal, os celulares voltam ao tabuleiro')
        checar(not erros, f'sem erros de JavaScript {erros}')
        nav.close()
finally:
    subprocess.run(f'taskkill /PID {srv.pid} /T /F', shell=True, capture_output=True)

print('FALHAS:', falhas if falhas else 'nenhuma')
sys.exit(1 if falhas else 0)
