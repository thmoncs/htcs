# Excluir conta: só com a palavra digitada e a nuvem confirmando; se a nuvem falhar, nada some do aparelho
import harness as h
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
def abre(a):
    h.tab('Buscar')(a);h.c('[data-hub="Opções"]')(a);a.pg.evaluate("()=>{document.querySelector('[data-sec=osyn]').open=true}");a.settle(600)
def pede(a,t):h.c('[data-delacc]')(a);a.pg.fill('#ask input',t);h.c('#ask [type=submit]')(a);a.settle(800)
def n(a):return len(a.pg.evaluate(h.STORE)['plays'] or {})
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);a=h.App(br,h.srv(h.PASTA),{'width':390,'height':844});a.pin();a.settle(1500);abre(a);q=n(a)
    h.c('[data-delacc]')(a);h.c('#ask [data-no]')(a);ok('cancelar não apaga nada',not getattr(a,'excluiu',0) and n(a)==q)
    pede(a,'sim');ok('sem a palavra certa não apaga nada',not getattr(a,'excluiu',0) and n(a)==q,a.pg.inner_text('#msg'))
    a.excluir=500;pede(a,'EXCLUIR');ok('a nuvem falhou: o diário continua no aparelho e avisa',a.excluiu==1 and n(a)==q and 'Não consegui' in a.pg.inner_text('#msg'),(n(a),q))
    a.excluir=204;h.c('[data-delacc]')(a);a.pg.fill('#ask input','excluir')
    with a.pg.expect_navigation():a.pg.click('#ask [type=submit]');a.pg.clock.run_for(2000)
    a.pg.wait_for_selector('#lock');a.settle(800)
    ok('confirmou: aparelho vazio e de volta à entrada',a.excluiu==2 and n(a)==0 and not a.pg.evaluate("localStorage.getItem('mbx-sess')||localStorage.getItem('mbx-lock')||localStorage.getItem('mbx-owner')"),n(a))
    print('erros:',a.err);br.close()
