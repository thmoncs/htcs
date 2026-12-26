# o que não pode acontecer: perder capas sem internet, apagar o diário por um código errado, travar a sincronização ou sair da conta por erro passageiro
import syncbug as s,harness as h,json
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
class A(s.A):
    img='ok';refresh=200;hang=0
    def route(self,r):
        q=r.request;u=q.url;H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'}
        if any(x in u for x in('dzcdn','weserv','mzstatic')):
            if self.img=='sem rede':return r.abort('internetdisconnected')
            if self.img=='apagada':return r.fulfill(status=404,body='',headers=H)
        if '/auth/v1/token' in u and q.method=='POST':
            if 'grant_type=refresh' in u and self.refresh!=200:return r.fulfill(status=self.refresh,json={'message':'recusado'},headers=H)
            b=json.loads(q.post_data);v='conta-'+b.get('email',b.get('refresh_token','?'))[1:7]
            return r.fulfill(json={'access_token':v,'refresh_token':'r'+v[6:],'expires_in':999999,'user':{'id':v,'email':''}},headers=H)
        t=(q.headers.get('authorization') or '')[7:]
        if t.startswith('conta-') and 'rest/v1' in u:self.sv=self.C.setdefault(t,s.Srv(0))
        if self.hang and 'rest/v1' in u and q.method=='POST' and 'm|7' in (q.post_data or ''):self.hang-=1;self.preso=r;return # nunca responde
        return super().route(r)
def pin(a,d):
    for _ in range(4):a.pg.click(f'#lock [data-pk="{d}"]')
    for _ in range(16):
        try:
            a.settle(300)
            if a.pg.query_selector('#ask') or not a.pg.query_selector('#lock'):break
        except Exception:a.pg.wait_for_load_state()
    a.settle(1500)
def ev(a,b,x=None):return a.pg.evaluate("async x=>{const S=(await import('/js/state.js')).S,P=await import('/js/plays.js'),Y=await import('/js/sync.js'),L=await import('/js/library.js'),U=await import('/js/auth.js');"+b+"}",x)
def novo(d=1):
    A.C={};A.sv=s.Srv(0);a=A(br,U,{'width':390,'height':844});pin(a,d);[a.settle(3000) for _ in range(4)];return a
def abre(a):a.pg.reload();a.pg.wait_for_selector('#lock .kp');pin(a,1);h.tab('Álbuns')(a);[a.settle(3000) for _ in range(3)]
vivas=lambda a:sum(k[0]=='covers' and not v[1] for k,v in a.sv.rows.items())
N="return Object.keys(S.covers).length"
with sync_playwright() as pw:
    br=pw.chromium.launch(args=['--no-sandbox']);U=h.srv(h.PASTA)
    # capas
    a=novo();n=ev(a,N);nv=vivas(a);a.img='sem rede';abre(a);ok('sem internet nenhuma capa é apagada',ev(a,N)==n and vivas(a)==nv,(n,ev(a,N),nv,vivas(a)))
    vis="[...document.querySelectorAll('#main .cv[data-cv]')].filter(e=>e.querySelector('img')).length";x=a.pg.evaluate(vis);a.img='ok';a.pg.evaluate("dispatchEvent(new Event('online'))");a.settle(1000);ok('a internet volta: as capas reaparecem',x==0 and a.pg.evaluate(vis)>0,(x,a.pg.evaluate(vis)))
    k=ev(a,"const l=[...document.querySelectorAll('#main .cv.has')].map(e=>e.dataset.cv);S.cfg['cm|'+l[0]]=1;await Y.save('cfg');return [l[0]||'-',l[1]||'-']");a.settle(3000);a.img='apagada';abre(a)
    ok('imagem que não existe mais é trocada',ev(a,"return !(x in S.covers)",k[1]),k);ok('capa escolhida à mão nunca é apagada',ev(a,"return x in S.covers",k[0]),k);a.ctx.close()
    # sessão
    a=novo();lk="!!document.querySelector('#lock')"
    for st in(503,429):
        a.refresh=st;ev(a,"U.sess.expires_at=1;await Y.sync()");a.settle(300);ok(f'erro {st} ao renovar a sessão não desconecta',ev(a,"return !!U.sess") and not a.pg.evaluate(lk))
        if not ev(a,"return !!U.sess"):a.refresh=200;pin(a,1)
    a.refresh=200;ev(a,"await Y.sync()");a.settle(500);ok('o servidor volta: sincroniza de novo',ev(a,"return !Y.sBad&&U.sess.expires_at>1"))
    a.refresh=400;ev(a,"U.sess.expires_at=1;await Y.sync()");a.settle(300);ok('sessão recusada pede o código',a.pg.evaluate(lk) and not ev(a,"return !!U.sess"));a.ctx.close()
    # pedido sem resposta
    a=novo();a.hang=1;ev(a,"P.putPlay('m|7',[1.79e12,'A','X','D',1,'m']);L.rebuild();await Y.save('plays')")
    for _ in range(20):
        if not a.hang:break
        a.settle(300)
    a.pg.clock.fast_forward(130000)
    for _ in range(3):a.settle(1000);a.pg.clock.fast_forward(31000)
    a.settle(1000)
    ok('pedido sem resposta não trava a sincronização',a.hang==0 and ('plays','m|7') in a.sv.rows,(a.hang,ev(a,"return Y.syncing")))
    try:a.preso.abort()
    except Exception:pass
    a.ctx.close()
    # código de outro diário
    a=novo();sA=a.sv;sA.fail=lambda q:True;ev(a,"P.putPlay('m|9',[1.79e12,'Só Aqui','X','D',1,'m']);L.rebuild();await Y.save('plays')");a.settle(3000);n=ev(a,"return Object.keys(S.plays).length")
    ev(a,"U.showLock()");pin(a,2);t=a.pg.inner_text('#ask p') if a.pg.query_selector('#ask') else '';ok('código de outro diário: pergunta antes e conta o que não subiu','1 alteração' in t,t)
    if t:a.pg.click('#ask [data-no]');a.settle(500)
    ok('cancelou: nada é apagado e continua bloqueado',ev(a,"return 'm|9' in S.plays&&Object.keys(S.plays).length")==n and a.pg.evaluate(lk) and len(a.pg.evaluate(h.STORE)['plays'])==n)
    if a.pg.evaluate(lk):pin(a,1)
    sA.fail=None
    for _ in range(3):a.settle(1000);a.pg.clock.fast_forward(31000)
    a.settle(1000)
    ok('o código certo abre, e o que faltava sobe',not a.pg.evaluate(lk) and ('plays','m|9') in sA.rows);br.close()
