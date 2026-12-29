# Mais ouvidos por tempo (padrão) ou por plays: listas, página do artista, Opções e Estatísticas
import harness as h,sys
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
T=1700000000000
def P(ar,tr,al,ms,n,b):return [(f'm|{b}{i}',[T+b*100+i,ar,tr,al,ms,'m']) for i in range(n)]
L=P('Curtas','Curta','DC',60000,5,1)+P('Longas','Longa','DL',600000,2,2)+P('Longas','Meia','DM',90000,3,3)
def ordem(a,**s):
    a.pg.evaluate("async s=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');Object.assign(state,{song:'',album:'',artist:'',sortBy:'top',songQuery:''},s);render()}",s);a.settle()
    return a.pg.evaluate("()=>[...document.querySelectorAll('#main [data-song]:not(button.mb),#main .cd[data-alb],#main .cd[data-art]')].map(e=>(e.querySelector('.nm')||e).textContent.trim()).filter((x,i,l)=>x&&l.indexOf(x)===i)")
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);a=h.App(br,h.srv(h.PASTA),{'width':390,'height':844},empty=True);a.pin();a.settle(1000)
    a.pg.evaluate("async l=>{const {putPlay}=await import('/js/plays.js'),L=await import('/js/library.js'),{save}=await import('/js/sync.js');for(const [k,p] of l)putPlay(k,p);L.rebuild();await save('plays')}",[list(x) for x in L])
    V=lambda:[ordem(a,tab='Músicas'),ordem(a,tab='Álbuns'),ordem(a,tab='Artistas'),ordem(a,tab='Músicas',sortBy='low'),ordem(a,tab='Artistas',artist='longas')]
    def modo():
        ordem(a,tab='Estatísticas');return a.pg.inner_text('[data-gm].on')
    r=V();ok('padrão: por tempo',[x[:3] for x in r[:4]]==[['Longa','Curta','Meia'],['DL','DC','DM'],['Longas','Curtas'],['Meia','Curta','Longa']],r)
    ok('Estatísticas abrem em Tempo',modo()=='Tempo')
    ordem(a,tab='Opções');a.pg.select_option('#rankby','p');a.settle(500);r=V()
    ok('por plays',r[0]==['Curta','Meia','Longa'] and r[1]==['DC','DM','DL'] and r[3]==['Longa','Meia','Curta'],r);ok('Estatísticas seguem a escolha',modo()=='Plays')
    a.pg.reload();a.settle(1500)
    if a.pg.query_selector('#lock'):a.pin()
    a.settle(1000);r=ordem(a,tab='Músicas');ok('a escolha continua depois de reabrir',r==['Curta','Meia','Longa'] and modo()=='Plays',r)
    ok('sem erros na página',not a.err,a.err[:4]);br.close()
print('falhas:',len(BAD));sys.exit(bool(BAD))
