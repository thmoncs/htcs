# o Safari derruba a conexão com o banco: registra play e troca opção depois disso
import harness as h,sys
from playwright.sync_api import sync_playwright
C="(()=>{const O=IDBFactory.prototype.open;window.__dbs=[];IDBFactory.prototype.open=function(...a){const r=O.apply(this,a);r.addEventListener('success',()=>__dbs.push(r.result));return r}})()"
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);i=h.INIT;h.INIT=i+';'+C;a=h.App(br,h.srv(h.PASTA),{'width':820,'height':1180});a.pin();n=len(a.pg.evaluate(h.STORE)['plays'])
    a.pg.evaluate("__dbs.forEach(d=>d.close())");h.tab('Músicas')(a);h.c('#main [data-song]')(a);h.c('.hero [data-menu]')(a);h.c('#pop [data-act=now]')(a);a.settle(1500);m=a.pg.inner_text('#msg')
    h.tab('Buscar')(a);h.c('[data-hub="Opções"]')(a);h.c('[data-opt=fotos]')(a);a.settle(1500);s=a.pg.evaluate(h.STORE);[print('OK   ' if c else 'FALHA',t,flush=True) for t,c in(('play gravado depois da queda',len(s['plays'])==n+1),('opção gravada depois da queda',s['cfg'].get('o_fotos') is False),('sem aviso de erro','salvar' not in m))];br.close()
