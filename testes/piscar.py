# ir de uma página a outra não pode mostrar o fundo preto: a foto anterior fica até a nova estar pronta, e as já vistas voltam na hora
import harness as h,sys
from playwright.sync_api import sync_playwright
BAD=[]
for p in h.SEED['plays'].values(): # todo disco com capa
    k=(p[1]+'|'+p[3]).lower();h.SEED['covers'].setdefault(k,f'https://e-cdns-images.dzcdn.net/images/cover/{abs(hash(k)):032x}/1000x1000-000000-80-0-0.jpg')
def ok(n,c,x=''):print('OK   ' if c else 'FALHA',n,'' if c else x,flush=True);c or BAD.append(n)
# clica e mede no mesmo instante, antes de qualquer quadro: quanto do fundo está à vista e quantas capas já estão prontas
MEDE="""q=>{document.querySelector(q).click();let f=0;
 for(const b of document.querySelectorAll('#main>.bd')){const i=b.querySelector('img');let o=1;for(let e=b;e;e=e.parentElement)o*=+getComputedStyle(e).opacity;if(i?.complete&&i.naturalWidth)f+=o}
 const t=[...document.querySelectorAll('#main .cv>img')].filter(i=>{const r=i.getBoundingClientRect();return r.width&&r.top<innerHeight});
 const a=document.querySelector('#main .hero').getBoundingClientRect().top;
 return {topo:a,fundo:f,capas:t.length,prontas:t.filter(i=>i.complete&&i.naturalWidth).length}}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS)
    for calmo in('no-preference','reduce'):
        a=h.App(br,h.srv(h.PASTA),{'width':390,'height':844});a.pg.emulate_media(reduced_motion=calmo);a.pin();h.tab('Artistas')(a);a.settle(1500)
        a.pg.evaluate("[...document.querySelectorAll('#main [data-art]')].find(e=>e.querySelector('.cv.has')).click()");a.settle(2000)
        alb="#main .alb:has(.cv.has)"
        v=a.pg.evaluate(MEDE,alb);ok(f'artista → álbum ({calmo}): fundo à vista',v['fundo']>.9,v);ok('a página já está no lugar e com a capa',v['topo']<200 and v['capas'] and v['prontas']==v['capas'],v);a.settle(2000)
        ok('sobra um fundo só',a.pg.evaluate("document.querySelectorAll('.bd').length")==1)
        v=a.pg.evaluate(MEDE,'#main .row [data-song]');ok('álbum → música: fundo e capa à vista',v['fundo']>.9 and v['prontas']==v['capas'],v);a.settle(2000)
        v=a.pg.evaluate(MEDE,'#main [data-back]');ok('voltar ao álbum: fundo à vista',v['fundo']>.9,v);a.settle(2000)
        v=a.pg.evaluate(MEDE,'#main [data-back]');ok('voltar ao artista: fundo à vista e capas prontas',v['fundo']>.9 and v['capas']>1 and v['prontas']==v['capas'],v);a.settle(2000)
        for q in (alb,'#main [data-back]')*3:a.pg.evaluate(MEDE,q)
        a.settle(3000);ok('indo e voltando depressa: um fundo só no fim',a.pg.evaluate("document.querySelectorAll('.bd').length")==1);h.tab('Álbuns')(a);ok('na lista não fica fundo nenhum',a.pg.evaluate("document.querySelectorAll('.bd').length")==0)
        ok('sem erros',not a.err,a.err[:3]);a.ctx.close()
    br.close()
sys.exit(bool(BAD))
