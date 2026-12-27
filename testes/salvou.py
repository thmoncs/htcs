# "salvou" só pode aparecer quando salvou: com o aparelho sem espaço, fica na tela o aviso do erro
import harness as h
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
CHEIO="()=>{const P=IDBObjectStore.prototype;window.__put=P.put;P.put=function(){throw new DOMException('cheio','QuotaExceededError')}}"
VOLTA="()=>{IDBObjectStore.prototype.put=window.__put}"
def add(n):
    def f(a):
        if not a.pg.query_selector('#add'):h.tab('Buscar')(a);h.c('[data-hub=add]')(a)
        a.pg.fill('#add [name=tr]',n);a.pg.fill('#add [name=ar]','Pessoa');h.c('#add .go')(a);a.settle(800)
    return f
def agora(a):h.tab('Músicas')(a);h.c('#main [data-song]')(a);h.c('.hero [data-menu]')(a);h.c('#pop [data-act=now]')(a);a.settle(800)
def lista(a):
    h.tab('Buscar')(a);h.c('[data-hub=listas]')(a);h.c('[data-list=l2]')(a);h.c('.lb [data-menu]')(a);h.c('#pop [data-act=ldel]')(a);h.c('#ask [type=submit]')(a);a.settle(800)
def importa(a):h.tab('Buscar')(a);h.c('[data-hub="Opções"]')(a);h.upload('#files','Streaming_History_Audio_2024.json',h.SP,'application/json')(a);a.settle(1500)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA)
    for nome,f,bom in(('adicionar música',add('Manual'),'Adicionada'),('acabei de escutar',agora,'Play registrado'),('excluir lista',lista,'Lista excluída'),('importar',importa,'importado')):
        for cheio in(False,True):
            a=h.App(br,U,{'width':390,'height':844});a.pin();a.settle(1500)
            if cheio:a.pg.evaluate(CHEIO)
            f(a);t=a.pg.inner_text('#msg')
            ok(f'{nome}: '+('sem espaço, avisa o erro e não diz que salvou' if cheio else 'com espaço, confirma'),('Falta espaço' in t and bom not in t) if cheio else bom in t,t)
            if cheio and nome=='adicionar música':
                a.pg.evaluate(VOLTA);add('Outra')(a);d=a.pg.evaluate(h.STORE)['plays'].values()
                ok('o espaço volta: grava também o que tinha falhado',{'Manual','Outra'}<={p[2] for p in d},a.pg.inner_text('#msg'))
            a.ctx.close()
    br.close()
