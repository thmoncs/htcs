# Adicionar: duração sem separador, plays antigos intactos e busca que não espera a fila das capas nem a loja dos EUA
import json,re,sys
from urllib.parse import urlparse,parse_qs
import harness as h
from playwright.sync_api import sync_playwright
RUIM=0
def ok(n,c,x=''):
    global RUIM;RUIM+=not c;print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
def item(i,n):return {'trackId':i,'trackName':n,'artistName':'Fulana','collectionName':'Disco '+n,'artworkUrl60':'https://is1-ssl.mzstatic.com/x/60x60bb.jpg','artworkUrl100':'https://is1-ssl.mzstatic.com/x/100x100bb.jpg','trackTimeMillis':123000}
class A(h.App):
    """plano[(termo,país)]: lista de faixas (responde na hora), 'preso' (até libera) ou 'erro'"""
    def __init__(s,*a,**k):s.plano={};s.ordem=[];s.presos={};super().__init__(*a,**k)
    def route(s,r):
        u=r.request.url
        if 'itunes.apple' in u:
            q=parse_qs(urlparse(u).query);k=(q.get('term',[''])[0],q.get('country',[''])[0])
            if k in s.plano:
                s.ordem.append(k);p=s.plano[k]
                if p=='preso':s.presos[k]=r;return
                return r.abort() if p=='erro' else s.manda(r,p)
        return super().route(r)
    def manda(s,r,l):r.fulfill(body=re.search('callback=([^&]+)',r.request.url)[1]+'('+json.dumps({'results':l})+')',content_type='text/javascript')
    def anda(s,ms=100):s.pg.clock.run_for(ms);s.pg.wait_for_timeout(80)
    def ate(s,f,n=4,ms=100): # no máximo n*ms no relógio falso
        for _ in range(n):
            if f():return True
            s.anda(ms)
        return bool(f())
    def libera(s,k,l):
        if not s.ate(lambda:k in s.presos,45):return False
        r=s.presos.pop(k);r.abort() if l=='erro' else s.manda(r,l);s.anda();s.anda();return True
    def busca(s,t):s.pg.evaluate('t=>{const f=document.querySelector("#find");f.q.value=t;f.requestSubmit()}',t)
    def achou(s):return s.pg.evaluate('()=>[...document.querySelectorAll("#found .row")].map(r=>[r.querySelector("[data-pick]").dataset.pick,r.querySelector("span").firstChild.textContent])')
    def texto(s):return s.pg.inner_text('#found')
    def plays(s):return s.pg.evaluate('async()=>JSON.parse(JSON.stringify((await import("/js/state.js")).S.plays))')
def tela(a):h.tab('Buscar')(a);h.c('[data-hub=add]')(a)
def mao(a,n,d):
    a.pg.evaluate('()=>{document.querySelector("#msg").textContent=""}')
    a.pg.fill('#add [name=tr]',n);a.pg.fill('#add [name=ar]','Pessoa');a.pg.fill('#add [name=dur]',d);h.c('#add .go')(a);a.settle(800)
    return a.pg.evaluate('()=>document.querySelector("#msg").textContent'),[p for p in a.plays().values() if p[2]==n]
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA)
    def novo():
        a=A(br,U,{'width':390,'height':844});a.pin();a.settle(1500);tela(a);return a
    a=novo()
    for t,s in (('345',225),('1230',750),('059',59),('100',60),(' 345 ',225),('375',0),('1260',0),('3:45',225),('3.45',225),('3,45',225),('4',240),('1:02:03',3723),('',0),('abc',0)):
        v=a.pg.evaluate('async t=>(await import("/js/utils.js")).parseTime(t)',t);ok(f'parseTime({t!r}) = {s} s',v==s*1000,v)
    antes=a.plays()
    m,p=mao(a,'Com Duração','345');ok('345 na tela grava 225000 ms',len(p)==1 and p[0][4]==225000,p);ok('a mensagem mostra 3:45','3:45' in m,m)
    m,p=mao(a,'Inválida','375');ok('375 avisa','inválida' in m.lower(),m);ok('375 não grava',not p,p)
    m,p=mao(a,'Sem Duração','');ok('sem duração grava 0',len(p)==1 and not p[0][4],p)
    d=a.plays();ok('plays que já existiam ficam idênticos',len(antes)>1000 and all(d.get(k)==v for k,v in antes.items()))
    ok('sem erro na página (à mão)',not a.err,a.err[:3]);a.ctx.close()

    B=[item(1,'Bê Um'),item(2,'Bê Dois')];E=[item(2,'Bê Dois'),item(3,'Eua Três')]
    a=novo();a.plano={('um','BR'):B,('um','US'):'preso'};a.busca('um')
    ok('BR aparece com os EUA ainda presos (até 500 ms)',a.ate(lambda:len(a.achou())==2),a.texto()[:80])
    ok('o pedido do BR saiu primeiro',a.ordem[:1]==[('um','BR')],a.ordem)
    ok('EUA respondem',a.libera(('um','US'),E),a.ordem)
    ok('EUA entram no fim, sem repetir nem mudar data-pick',a.achou()==[['0','Bê Um'],['1','Bê Dois'],['2','Eua Três']],a.achou())
    a.ctx.close()
    a=novo();a.plano={('dois','BR'):'erro',('dois','US'):E};a.busca('dois')
    ok('BR falha: mostra os EUA',a.ate(lambda:len(a.achou())==2,45),a.texto()[:80]);a.ctx.close()
    a=novo();a.plano={('tres','BR'):'erro',('tres','US'):'erro'};a.busca('tres')
    ok('os dois falham: mensagem de erro',a.ate(lambda:'não respondeu' in a.texto(),45),a.texto()[:80]);a.ctx.close()
    a=novo();a.plano={('velha','BR'):[item(7,'Velha')],('velha','US'):'preso',('nova','BR'):[item(8,'Nova')],('nova','US'):[]}
    a.busca('velha');a.ate(lambda:('velha','US') in a.presos,45);a.busca('nova')
    n=a.ate(lambda:[x[1] for x in a.achou()]==['Nova'],80);l=a.libera(('velha','US'),[item(9,'Velha Eua')]);a.anda(300)
    ok('busca nova ignora a resposta velha',n and l and [x[1] for x in a.achou()]==['Nova'],(n,l,a.achou()));a.ctx.close()

    a=novo();a.plano={(x,'BR'):[] for x in ('fundo1','fundo2','fundo3')}|{('pessoa','BR'):B,('pessoa','US'):[]}
    a.pg.evaluate('async()=>{const {itunes}=await import("/js/catalog.js");for(const t of ["fundo1","fundo2","fundo3"])itunes("search",{term:t,country:"BR"}).catch(()=>{})}')
    a.busca('pessoa');b=a.ate(lambda:len(a.achou())==2)
    ok('fila de capas ocupada: a busca da pessoa sai na hora',b,(a.ordem,a.texto()[:80]))
    ok('e passa na frente do fim da fila',('pessoa','BR') in a.ordem and ('fundo3','BR') not in a.ordem,a.ordem)
    ok('sem erro na página (busca)',not a.err,a.err[:3]);a.ctx.close();br.close()
print('falhas:',RUIM);sys.exit(1 if RUIM else 0)
