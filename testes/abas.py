# duas abas do mesmo diário sem nuvem: nenhuma apaga o que a outra gravou no mesmo mês
import syncbug as s,harness as h,json
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
IMP="const S=(await import('/js/state.js')).S,P=await import('/js/plays.js'),Y=await import('/js/sync.js'),L=await import('/js/library.js');"
class B: # outra aba no mesmo navegador
    def __init__(b,a):
        b.a=a;b.pg=p=a.ctx.new_page();b.auth=a.auth;p.route('**/*',a.route);p.add_init_script(h.INIT);p.clock.install(time=h.NOW);p.clock.set_system_time(h.NOW);p.goto(a.url);p.wait_for_selector('#lock')
    settle=h.App.settle
def ev(a,b,x=None):return a.pg.evaluate("async x=>{"+IMP+b+"}",x)
def pin(a):h.entrar(a,1,troca=None);[a.settle(3000) for _ in range(3)]
T0=1.79e12
def add(a,k,n='X',t=T0):ev(a,"P.putPlay(x[0],[x[2],'A',x[1],'D',1,'m']);L.rebuild();await Y.save('plays')",[k,n,t]);a.settle(300)
def edit(a,k,n):ev(a,"P.editPlay(x[0],p=>{p[2]=x[1]});L.rebuild();await Y.save('plays')",[k,n]);a.settle(300)
def dele(a,k):ev(a,"P.delPlay(x);L.rebuild();await Y.save('plays')",k);a.settle(300)
disco=lambda a:a.pg.evaluate(h.STORE)['plays']
mem=lambda a,k:ev(a,"return S.plays[x]?.[2]??null",k)
def nuvem(a,k):v=a.sv.rows.get(('plays',k));return None if not v or v[1] else v[0][2]
def volta(*l):
    l[0].sv.fail=None
    for _ in range(4):
        for a in l:a.settle(500);a.pg.clock.fast_forward(31000);a.settle(1500)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA);s.A.sv=s.Srv(0)
    a=s.A(br,U,{'width':390,'height':844});pin(a);add(a,'m|sai');add(a,'m|ed','Zero');add(a,'m|move');add(a,'m|apaga');a.settle(3000);n0=len(disco(a))
    b=B(a);b.sv=a.sv;pin(b);ok('as duas abas abrem iguais',ev(b,"return Object.keys(S.plays).length")==n0)
    a.sv.fail=lambda q:True
    add(a,'m|a1');add(b,'m|b1');d=disco(a);ok('adicionar nas duas: os dois ficam no aparelho','m|a1' in d and 'm|b1' in d and len(d)==n0+2,len(d)-n0)
    ok('a segunda aba passa a mostrar o da primeira',mem(b,'m|a1')=='X')
    dele(a,'m|sai');add(b,'m|b2');d=disco(a);ok('excluído numa aba continua excluído','m|sai' not in d and 'm|b2' in d and mem(b,'m|sai') is None)
    dele(b,'m|apaga');add(a,'m|a2');d=disco(a);ok('excluído na outra também','m|apaga' not in d and 'm|a2' in d and 'm|b2' in d)
    edit(a,'m|ed','Um');edit(b,'m|ed','Dois');ok('mesma música editada nas duas: vale a última',disco(a)['m|ed'][2]=='Dois')
    add(a,'m|move','Movido',T0+90*864e5);add(b,'m|b3');d=disco(a);ok('play mudado de mês não volta ao antigo',d['m|move'][2]=='Movido' and mem(b,'m|move')=='Movido')
    ev(a,"try{P.allOrNothing(()=>{P.putPlay('m|ruim',[1.79e12,'A','R','D',1,'m']);P.delPlay('m|b1');throw 1})}catch(e){}await Y.save('plays')");d=disco(a);ok('importação desfeita não deixa rastro','m|ruim' not in d and 'm|b1' in d)
    ids=['m|a1','m|b1','m|a2','m|b2','m|b3'];volta(a,b)
    ok('a nuvem volta: tudo sobe',all(nuvem(a,k)=='X' for k in ids),[nuvem(a,k) for k in ids]);ok('as exclusões sobem',nuvem(a,'m|sai') is None and nuvem(a,'m|apaga') is None)
    e=[nuvem(a,'m|ed'),mem(a,'m|ed'),mem(b,'m|ed'),disco(a)['m|ed'][2]];ok('a edição termina igual em todo lugar',len(set(e))==1 and e[0] in('Um','Dois'),e)
    ok('nada pendente',ev(a,"return P.pend.size")==0 and ev(b,"return P.pend.size")==0,(ev(a,"return [...P.pend]"),ev(b,"return [...P.pend]")))
    c=B(a);c.sv=a.sv;pin(c);x=ev(c,"return [Object.keys(S.plays).length,(await P.checkPlays()).ok]");ok('reabrir mostra tudo',x[1] and x[0]==n0+3 and all(mem(c,k)=='X' for k in ids),(x,n0));c.pg.close()
    ev(a,"P.setPlays({'m|unico':[1.79e12,'A','X','D',1,'m']});await Y.save('plays')");add(b,'m|b4');ok('trocar o diário inteiro não é desfeito pela outra aba',sorted(disco(b))==['m|b4','m|unico'],len(disco(b)));b.pg.close();a.ctx.close()
    # uma aba só: não relê bloco nenhum; banco sem versão (formato de antes) continua abrindo
    s.A.sv=s.Srv(0);a=s.A(br,U,{'width':390,'height':844});pin(a)
    ev(a,"const d=await new Promise(r=>{const q=indexedDB.open('htcs-plays');q.onsuccess=()=>r(q.result)}),t=d.transaction('m','readwrite'),m=t.objectStore('m');m.get('meta').onsuccess=e=>{const v=e.target.result;delete v.r;m.put(v,'meta')};await new Promise(r=>t.oncomplete=r);d.close()")
    a.pg.reload();a.pg.wait_for_selector('#lock');pin(a);n=len(disco(a));add(a,'m|z0')
    g=ev(a,"let n=0;const G=IDBObjectStore.prototype.get;IDBObjectStore.prototype.get=function(k){if(this.name==='b')n++;return G.call(this,k)};P.putPlay('m|z',[1.79e12,'A','X','D',1,'m']);await Y.save('plays');IDBObjectStore.prototype.get=G;return n")
    ok('uma aba só: grava sem reler nada',g==0 and len(disco(a))==n+2 and ev(a,"return (await P.checkPlays()).ok"),g);ok('sem erros na página',not [x for x in a.err if '503' not in x],a.err[:3]);br.close()
