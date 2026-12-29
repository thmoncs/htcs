# Modo print: dois toques ligam, um toque volta; só linhas inteiras, sem botões, e a tela de antes fica como estava
import harness as h,sys,os
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
G="async s=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');Object.assign(state,{song:'',album:'',artist:'',list:'',sub1:''},s);render();scrollTo(0,0)}"
ON="()=>document.body.classList.contains('pr')"
E="()=>{const f=[...document.querySelectorAll('#main .sb.fill')].find(b=>b.offsetParent);return [f?f.scrollTop:-1,scrollY,f?f.style.maxHeight:'',document.querySelectorAll('.prx').length]}"
R="()=>{const T=(document.querySelector('#main .sb.fill')?.getBoundingClientRect().top||0)-2,V=[...document.querySelectorAll('#main :is(.cd,.alb,.kpi,.card:not(.rctl))')].filter(x=>x.offsetParent&&!x.classList.contains('prx')&&!x.parentElement.closest('.card')).map(x=>x.getBoundingClientRect()).filter(q=>q.bottom>T&&q.top<innerHeight);return [V.length,V.filter(q=>q.top<T||q.bottom>innerHeight-50).length,!!document.querySelector('#bar').offsetParent||getComputedStyle(document.querySelector('#bar')).display!=='none']}"
def dois(a,x,y):a.pg.touchscreen.tap(x,y);a.pg.wait_for_timeout(90);a.pg.touchscreen.tap(x,y);a.settle(700)
def foto(a,n):
    if os.environ.get('FOTO'):a.pg.screenshot(path=f"{os.environ['FOTO']}/{n}.png")
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);nc=br.new_context;br.new_context=lambda **k:nc(**{**k,'has_touch':True})
    a=h.App(br,h.srv(h.PASTA),{'width':390,'height':844});a.pin();a.settle(1200);a.pg.evaluate("()=>{document.querySelector('#msg').textContent=''}")
    for n,s,p,y in (('artista',{'artist':'artista um'},(300,60),0),('artista-meio',{'artist':'artista um'},(300,60),190),('musicas',{'tab':'Músicas'},(200,30),0),('musicas-meio',{'tab':'Músicas'},(200,30),1234),('musicas-fim',{'tab':'Músicas'},(200,30),1e7),('estat',{'tab':'Estatísticas'},(300,80),0),('estat-meio',{'tab':'Estatísticas'},(300,20),330)):
        a.pg.evaluate(G,s);a.settle(900);a.pg.evaluate("y=>{const f=document.querySelector('#main .sb.fill');f?f.scrollTop=y:scrollTo(0,y)}",y);a.settle(500);e0=a.pg.evaluate(E)
        dois(a,*p);v=a.pg.evaluate(R);foto(a,n);ok(n+': liga, só linhas inteiras, sem barra',a.pg.evaluate(ON) and v[0]>3 and v[1]==0 and not v[2],v)
        a.pg.touchscreen.tap(200,400);a.settle(500);e1=a.pg.evaluate(E);ok(n+': um toque volta para o mesmo ponto',not a.pg.evaluate(ON) and e0==e1,(e0,e1))
    a.pg.evaluate(G,{'artist':'artista um'});a.settle(800)
    a.pg.touchscreen.tap(300,60);a.settle(700);a.pg.touchscreen.tap(300,60);a.settle(700);ok('dois toques lentos não ligam',not a.pg.evaluate(ON))
    a.pg.touchscreen.tap(60,240);a.settle(900);ok('um toque no álbum continua abrindo o álbum',a.pg.evaluate("async()=>!!(await import('/js/state.js')).state.album") and not a.pg.evaluate(ON))
    a.pg.evaluate(G,{'artist':'artista um'});a.settle(800);c=a.pg.context.new_cdp_session(a.pg);P=[{'x':60,'y':240,'id':1},{'x':230,'y':330,'id':2}]
    c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':P});c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});a.settle(700)
    ok('um toque com dois dedos em cima dos álbuns liga, sem abrir nada',a.pg.evaluate(ON) and not a.pg.evaluate("async()=>!!(await import('/js/state.js')).state.album"));a.pg.touchscreen.tap(60,240);a.settle(600)
    ok('o toque de voltar não abre o álbum',not a.pg.evaluate(ON) and not a.pg.evaluate("async()=>!!(await import('/js/state.js')).state.album"))
    # Estatísticas no meio: o app redesenha a tela sozinho (gêneros, durações) e nada escondido pode voltar
    a.pg.evaluate(G,{'tab':'Estatísticas'});a.settle(900);a.pg.evaluate("()=>scrollBy(0,[...document.querySelectorAll('#rbody .card')].find(x=>/Nanog/.test(x.textContent)).getBoundingClientRect().top-10)");a.settle(500)
    SOBRA="()=>{const n=document.querySelector('#prv span').getBoundingClientRect(),V=[...document.querySelectorAll('#main :is(.kpi,.card,.rhd,summary,#rep p)')].filter(x=>x.offsetParent&&getComputedStyle(x).visibility!=='hidden'&&!x.parentElement.closest('.card,.kpi,.rhd,summary')).map(x=>[x.textContent.trim().slice(0,20),x.getBoundingClientRect()]);return [V[0][0],Math.round(V[0][1].top),V.filter(([,q])=>q.bottom>n.top-8).map(v=>v[0])]}"
    e0=a.pg.evaluate(E);c.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':P});c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});a.settle(500);foto(a,'estat-nano')
    v0=a.pg.evaluate(SOBRA);ok('nada acima do primeiro quadro nem em cima do HTCS',a.pg.evaluate(ON) and v0[0].startswith('Nanog') and v0[1]>=40 and not v0[2],v0)
    a.pg.evaluate("async()=>(await import('/js/charts.js')).reRenderReport()");a.settle(400);v1=a.pg.evaluate(SOBRA);ok('redesenho no meio do modo print não traz nada de volta',v1==v0,(v0,v1))
    a.pg.evaluate("()=>{const r=document.querySelector('#rbody');r.innerHTML=r.innerHTML.replaceAll('prx','')}");a.settle(400);v2=a.pg.evaluate(SOBRA);ok('conteúdo trocado é escondido de novo',v2==v0,(v0,v2))
    a.pg.touchscreen.tap(200,400);a.settle(600);ok('volta ao mesmo ponto depois do redesenho',not a.pg.evaluate(ON) and a.pg.evaluate(E)==e0,(e0,a.pg.evaluate(E)))
    a.pg.evaluate(G,{'tab':'Opções'});a.settle(600);dois(a,200,80);ok('nas Opções não liga',not a.pg.evaluate(ON))
    ok('sem erros na página',not a.err,a.err[:4]);br.close()
print('falhas:',len(BAD));sys.exit(bool(BAD))
