# painel Sincronizar: estado, última vez, pendências, erros e aparelhos
import harness as h,syncbug as s,json,re
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x,flush=True)
class X(s.A):
    off=False;devq=0
    def route(self,r):
        u=unquote(r.request.url)
        if not u.startswith('http://localhost'):
            if self.off:return r.abort()
            if 'like.dev:' in u and r.request.method=='GET':
                self.devq+=1;H={'Access-Control-Allow-Origin':'*'}
                return r.fulfill(json=[{'k':k[1],'v':v[0]} for k,v in self.sv.rows.items() if k[0]=='snap' and k[1].startswith('dev:')],headers=H)
        return super().route(r)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);sv=s.Srv(50);X.sv=sv;now=int(h.NOW.timestamp()*1000)
    dev=lambda i,n,d:sv.rows.__setitem__(('snap','dev:'+i),[{'nome':n,'em':now-d*86400000,'v':'x'},False,'2026-12-01T00:00:00Z'])
    dev('a','iPhone <b>x</b>',2);dev('b','Mac',.1);dev('c','Velho',90)
    a=X(br,h.srv(h.PASTA),{'width':390,'height':844},empty=True);E=a.pg.evaluate
    a.pin();a.settle(2000);h.tab('Buscar')(a);h.c('[data-hub="Opções"]')(a);h.c('[data-sec=osyn] summary')(a);a.settle();a.settle()
    T=lambda q='':E("q=>document.querySelector('#syncbox '+q)?.innerText||''",q)
    ok('sincronizado',"Sincronizado" in T('[role=status]'),T('.sy-u')+' | '+T('.sy-n'));ok('tudo enviado',T('.sy-n')=='Tudo enviado')
    d=T('.sy-d');ok('aparelhos: ordem, este, 60 dias, escapado','este aparelho' in d and d.index('Mac')<d.index('iPhone <b>x</b>') and 'Velho' not in d,d.replace('\n',' / '))
    ok('registrou uma vez na nuvem',sum(k[0]=='snap' and k[1].startswith('dev:') for k in sv.rows)==4)
    for _ in range(3):E("async()=>(await import('/js/syncpanel.js')).drawSync()")
    ok('leu os aparelhos 1 vez só',a.devq==1,a.devq)
    a.pg.screenshot(path='/tmp/sync1.png',full_page=True)
    a.off=True;a.ctx.set_offline(False)
    E("async()=>{const P=await import('/js/plays.js'),Y=await import('/js/sync.js'),{S}=await import('/js/state.js');for(const i of [1,2])P.editPlay('s|'+i+'|a|b'+i,p=>{p[3]='Novo'});S.cfg.zz=1;await Y.save('plays','cfg')}")
    a.settle(2500);a.settle(6000);E("async()=>(await import('/js/syncpanel.js')).drawSync()")
    ok('sem internet','Sem internet' in T('[role=status]'));ok('3 pendentes',T('.sy-n').startswith('3 alterações'),T('.sy-n'));ok('erro guardado',len(E("JSON.parse(localStorage['htcs-sync-erros']).l"))==1,T('.sy-e').replace('\n',' / '))
    a.pg.screenshot(path='/tmp/sync2.png',full_page=True)
    a.off=False;sv.fail=lambda q:True;h.c('[data-syncnow]')(a);a.settle(1000);ok('servidor fora: não sincronizou','Não sincronizou' in T('[role=status]'),T('.sy-m'))
    sv.fail=None;h.c('[data-syncnow]')(a);a.settle(1500);ok('voltou','Sincronizado' in T('[role=status]') and T('.sy-n')=='Tudo enviado' and sv.rows[('plays','s|1|a|b1')][0][3]=='Novo')
    ok('botões',all(E("q=>!!document.querySelector('#syncbox '+q)",q) for q in('[data-syncnow]','[data-lock]','[data-logout]')))
    E("dispatchEvent(new Event('offline'))");ok('ok guardado por conta',E("JSON.parse(localStorage['htcs-sync-ok']).u")=='u1')
    print('erros da página',a.err[:4]);br.close()
