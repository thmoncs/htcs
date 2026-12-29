# Adições recentes (dentro de Buscar) e a lista de versões do backup, que fica fechada
import sys,json,harness as h
from playwright.sync_api import sync_playwright
RUIM=0
def ok(n,c,x=''):
    global RUIM;RUIM+=not c;print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
DIA=86400000;T=int(h.NOW.timestamp()*1000)
LE="()=>[...document.querySelectorAll('#main .sb .ol,#main .sb [data-song]')].filter(e=>e.matches('.ol')||!e.parentElement.closest('[data-song]')).map(e=>e.matches('.ol')?'# '+e.textContent:e.dataset.song)"
PLAYS='async()=>JSON.parse(JSON.stringify((await import("/js/state.js")).S.plays))'
def abre(a):h.tab('Buscar')(a);h.c('[data-hub=recentes]')(a);l=a.pg.evaluate(LE);return [x for i,x in enumerate(l) if not i or x!=l[i-1]]
def mao(a,tr,ar,quando=None):
    h.tab('Buscar')(a);h.c('[data-hub=add]')(a);a.pg.fill('#add [name=tr]',tr);a.pg.fill('#add [name=ar]',ar)
    if quando:a.pg.fill('#add [name=t]',quando)
    h.c('#add .go')(a);a.settle(800)
def acha(a,tr):return [p for p in a.pg.evaluate(PLAYS).values() if p[2]==tr]
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA);W={'width':390,'height':844}
    a=h.App(br,U,W);a.pin();a.settle(1500);antes=a.pg.evaluate(PLAYS)
    # do diário de teste, só entra o que foi ouvido nas últimas 24 horas
    esp={}
    for p in antes.values():
        if T-DIA<p[0]<=T:esp[p[1].lower()+'|'+p[2].split(' (')[0].lower()]=1
    l=abre(a);ok('do que já existia, só o ouvido nas últimas 24 horas',{x for x in l if x[0]!='#'}==set(esp),(l,esp))
    # música antiga ouvida agora, há 23 h e há 25 h
    a.pg.evaluate("async()=>{const P=await import('/js/plays.js'),L=await import('/js/library.js'),n=Date.now();const p=(h,s)=>P.putPlay('s|'+s,[n-h*36e5,'Janela',s,'D',2e5,'s']);p(900,'Velha');P.putPlay('s|v2',[n-36e5,'Janela','Velha','D',2e5,'s']);p(23,'Vinte e três');p(25,'Vinte e cinco');L.rebuild()}")
    l=abre(a);ok('música antiga ouvida de novo entra; há 23 h entra; há 25 h não','janela|velha' in l and 'janela|vinte e três' in l and 'janela|vinte e cinco' not in l,l)
    ok('cada música aparece uma vez',l.count('janela|velha')==1,l)
    mao(a,'Nova Antiga','Pessoa','2020-01-02T10:00');mao(a,'Nova Hoje','Pessoa')
    l=abre(a);ok('a última adicionada vem primeiro, mesmo ouvida em 2020',l[0].startswith('# Hoje') and l[1:3]==['pessoa|nova hoje','pessoa|nova antiga'],l[:4])
    p=acha(a,'Nova Antiga');ok('a data de ouvir não muda',len(p)==1 and p[0][0]<T-5*365*DIA and p[0][8]>=T,p)
    mao(a,'Faixa 1','Artista Um','2020-01-03T10:00');l2=abre(a);ok('adicionar um play antigo de uma música que já existe também conta',l2[1]=='artista um|faixa 1',l2[:4])
    d=a.pg.evaluate(PLAYS);ok('plays que já existiam ficam idênticos',all(d.get(k)==v for k,v in antes.items()))
    h.c('#main .sb [data-song]')(a);h.c('#main [data-back]')(a);ok('voltar da música cai na mesma aba',a.pg.evaluate("()=>document.querySelector('#main h1')?.textContent")=='Adições recentes')
    n=len(a.pg.evaluate(LE))
    if a.pg.query_selector('[data-more]'):h.c('[data-more]')(a);ok('ver mais mostra mais',len(a.pg.evaluate(LE))>n)
    # tabela: música nova ganha a marca, na ordem das linhas
    h.tab('Buscar')(a);h.c('[data-hub=add]')(a);a.pg.set_input_files('#tabela' if a.pg.query_selector('#tabela') else '#main input[type=file]',{'name':'t.csv','mimeType':'text/csv','buffer':'Música,Artista\nTab A,Gente\nTab B,Gente\n'.encode()})
    for _ in range(20):
        a.settle(300)
        if a.pg.query_selector('#ask'):break
    h.c('#ask [type=submit]')(a);a.settle(2500);a.settle(1500);l=abre(a);ok('tabela sem data entra em Hoje, na ordem',l[1:3]==['gente|tab a','gente|tab b'],l[:5])
    a.settle(1500);disco=a.pg.evaluate(h.STORE)['plays'];ok('a marca fica gravada no aparelho',any(p[2]=='Tab A' and p[8] for p in disco.values()))
    # backup: a lista de versões fica fechada
    a.pg.evaluate("async()=>(await import('/js/copies.js')).makeCopy('pedido')");h.tab('Buscar')(a);h.c('[data-hub="Opções"]')(a);h.c('[data-sec=obak] summary')(a);a.settle(1500)
    V="()=>{const e=document.querySelector('[data-volta]');return e?e.checkVisibility({contentVisibilityAuto:true})&&e.getClientRects().length>0:null}"
    ok('a lista de versões começa escondida',a.pg.evaluate(V) is False,a.pg.evaluate(V));ok('mostra o último backup em arquivo','Último backup' in a.pg.inner_text('#bkdata'))
    h.c('[data-sec=ovol] summary')(a);ok('abre ao tocar',a.pg.evaluate(V) is True)
    ok('sem erro na página',not a.err,a.err[:3]);a.ctx.close()
    a=h.App(br,U,W,empty=True);a.pin();a.settle(1500);abre(a);ok('vazio: explica e leva para adicionar',bool(a.pg.query_selector('#main [data-goadd]')));h.c('#main [data-goadd]')(a);ok('o botão abre Adicionar',bool(a.pg.query_selector('#add')));ok('sem erro (vazio)',not a.err,a.err[:3]);br.close()
sys.exit(bool(RUIM))
