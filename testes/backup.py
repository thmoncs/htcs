# Restaurar um backup adulterado não pode rodar código nem criar atributo on* na tela; um backup legítimo entra inteiro
import harness as h,json
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
# marcador inofensivo: só soma 1 em window.__inj
M='<img src=x onerror=window.__inj=(window.__inj||0)+1>';T='T'+M;A='A">'+M;Q="Q'>"+M;V=[T,A,Q]
def mau():
    P={};t0=int(h.NOW.timestamp()*1000);N=[]
    for i,v in enumerate(V):
        for j,(ar,tr,al) in enumerate([(v,v,v),(v,'Faixa','Disco'),('Pessoa',v,'Disco'),('Pessoa','Faixa',v)]):
            N.append((ar,tr,al))
            for d in(0,1,5,365):t=t0-d*86400000-(i*9+j)*60000-60000;P[f'm|{t}|{v}{j}']=[t,ar,tr,al,200000,v,v,v]
    al=[(a+'|'+b).lower() for a,_,b in N];so=[(a+'|'+b).lower() for a,b,_ in N];ar=[a.lower() for a,_,_ in N];ks={*al,*so,*ar,*('@'+a for a in ar),*V}
    px='https://e-cdns-images.dzcdn.net/images/cover/a/1000x1000-000000-80-0-0.jpg'
    L={'l'+v:{'name':v,'desc':v,'banner':al[0],'bpos':{'x':v,'y':v,'z':v},'t':i+1,'items':[{'kind':k,'k':q,'n':v} for k,q in(('album',al[i*4]),('song',so[i*4]),('artist',ar[i*4]),('album',v),('song','fora'+v),('artist','fora'+v),(v,v))]} for i,v in enumerate(V)}
    um=lambda f:{k:f(V[i%3]) for i,k in enumerate(sorted(ks))}
    cfg={'cv2':1,'vis1':1,'sk0':1,'ap1':1,'pview':A,'psort':A,'o_capas':A,'o_fotos':A,A:A}
    for i,k in enumerate(sorted(ks)):
        for p in('nm|','co|','cm|'):cfg[p+k]=V[i%3]
    return dict(plays=P,covers={k:(px if i%2 else 'https://x/'+V[i%3]) for i,k in enumerate(sorted(ks))},cfg=cfg,artists=um(str),genre=um(str),agen=um(lambda v:[v,v]),lib={'l'+v:[v,'Lib '+v,v,v,210000,v,v,v] for v in V},lists=L,
        car={'e'+v:{'t':t0-86400000*(i+1),'ms':v,'n':v,'cp':v} for i,v in enumerate(V)},geo=um(lambda v:[v,v,v,v]),ban=um(str),len={k:200000 for k in ks},lest={k:200000 for k in ks},tid=um(str),cvx=um(str),cvm={k:1 for k in ks},scm=um(lambda v:{'a':v,'c':v,'t':v}),ratings=um(str),countries=um(str),
        deleted={'__proto__':{'sujo':1}},alt={'__proto__':1,'constructor':1})
OLHA='''()=>({inj:window.__inj||0,on:[...document.querySelectorAll('*')].filter(e=>[...e.attributes].some(a=>/^on/i.test(a.name))).slice(0,3).map(e=>{const p=e.parentElement;return e.tagName+' em '+(p?.closest('[id]')?.id||'')+'>'+(p?.tagName||'')+'.'+(p?.className||'')}),
 proto:Object.keys(Object.prototype).length||({}).sujo!==undefined||typeof ({}).constructor!=='function'})'''
def restaura(a,d):
    h.tab('Buscar')(a);h.c('[data-hub="Opções"]')(a);a.pg.evaluate("()=>{const d=document.querySelector('[data-sec=obak]');if(d)d.open=true}")
    h.upload('#restore','backup.json',json.dumps(d).encode(),'application/json')(a);t=a.pg.inner_text('#ask') if a.pg.query_selector('#ask') else ''
    if t:h.c('#ask [type=submit]')(a);a.settle(1500);a.settle(1500)
    return t
def tenta(a,*sel): # o que a correção tirar da tela não é falha: só segue adiante, mas fica anotado
    for s in sel:
        if not a.pg.evaluate("q=>{const e=document.querySelector(q);if(e)e.click();return !!e}",s):return False
        a.settle(300)
    return True
def b(*r):return('#bar .bm [data-tab="Buscar"]',)+r
def item(t,s,*r):return(f'#bar .bm [data-tab="{t}"]',s)+r
PASSOS=[('início',item('Músicas','#bar [data-tab="Início"]')),('músicas',('#bar .bm [data-tab="Músicas"]','[data-view=list]')),('músicas em cartões',('[data-view=cards]',)),
 ('álbuns',('#bar .bm [data-tab="Álbuns"]','[data-view=list]')),('álbuns em cartões',('[data-view=cards]',)),('artistas',('#bar .bm [data-tab="Artistas"]',))]
for i in range(1,5):
    for t,s in(('Músicas','song'),('Álbuns','alb'),('Artistas','art')):
        PASSOS+=[(f'{s} {i}',(t,s,i)),(f'{s} {i} estatísticas',('[data-tb=st]',)),(f'{s} {i} menu',('.hero [data-menu]',)),(f'{s} {i} menu de listas',('#pop [data-act=lists]',))]
for i in range(3):
    PASSOS+=[('listas',b('[data-hub=listas]')),(f'lista {i+1}',('LISTA',i)),(f'lista {i+1} músicas',('[data-tb=lm]',)),(f'lista {i+1} artistas',('[data-tb=lt]',)),(f'lista {i+1} reordenar',('[data-lord]',)),('fecha',('#lsh [data-lx]',)),
     (f'lista {i+1} adicionar',('[data-ladd]','#lsh [data-lt=song]')),('fecha',('#lsh [data-lx]',)),(f'lista {i+1} menu',('.lb [data-menu]',)),(f'lista {i+1} editar',('#pop [data-act=ledit]',)),(f'lista {i+1} capa',('#lsh [data-lp]',))]
PASSOS+=[('estatísticas',b('[data-hub="Estatísticas"]')),('estatísticas plays',('[data-gm=p]',)),('estatísticas ano',('[data-rmode=ano]',)),('estatísticas mês',('[data-rmode=mes]',)),('neste dia',b('[data-hub=dia]')),('opções',b('[data-hub="Opções"]'))]
def passo(a,p):
    if p[0]=='LISTA' or len(p)==3 and p[2] in range(1,5):
        if p[0]!='LISTA':tenta(a,f'#bar .bm [data-tab="{p[0]}"]')
        q,i=('[data-list]',p[1]) if p[0]=='LISTA' else (f'#main [data-{p[1]}]',(p[2]-1)*2)
        r=a.pg.evaluate("([q,i])=>{const e=document.querySelectorAll(q)[i];if(e)e.click();return !!e}",[q,i]);a.settle(300);return r
    return tenta(a,*p)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA);W={'width':390,'height':844}
    a=h.App(br,U,W);a.pin();a.settle(1500)
    t=restaura(a,mau());ruim=[];proto=[];fora=[];ant=0
    def olha(n):
        global ant
        e=a.pg.evaluate(OLHA)
        if e['inj']>ant or e['on']:ruim.append((n,e['inj']-ant,e['on']))
        ant=e['inj']
        if e['proto']:proto.append(n)
        return e
    ok('o arquivo adulterado chegou à pergunta',bool(t),a.pg.inner_text('#msg'));olha('ao restaurar')
    for n,p in PASSOS:
        try:r=passo(a,p)
        except Exception as x:r=False;print('  passo',n,str(x)[:120])
        if not r:fora.append(n)
        olha(n)
        if n.endswith(('de listas','capa')):h.key('Escape')(a);h.key('Escape')(a)
    for q in('faixa','img','pessoa','qqqq'+A):
        tenta(a,*b())
        try:h.fill('#find-all',q)(a)
        except Exception:fora.append('busca '+q[:6])
        olha('busca '+q[:6])
    ok('nenhum marcador executou',not ant,f'{ant} vezes: '+'; '.join(f'{n} (+{q})' for n,q,_ in ruim if q))
    ok('nenhum elemento com atributo on*',not any(o for *_,o in ruim),'; '.join(f'{n}: {o}' for n,_,o in ruim if o)[:1500])
    ok('protótipo de Object intacto',not proto,proto);ok('sem erro de página (adulterado)',not a.err,a.err[:4])
    print('mensagem:',a.pg.inner_text('#msg'),'| pergunta:',t[-90:]);print('passos sem alvo:',fora);a.ctx.close()
    a=h.App(br,U,W,empty=True);a.pin();a.settle(1500);t=restaura(a,h.SEED);d=a.pg.evaluate(h.STORE)
    ok('backup legítimo: nenhum item com defeito',bool(t) and 'defeito' not in t,t);ok('backup legítimo: mesma contagem de plays',len(d['plays'])==len(h.SEED['plays']),(len(d['plays']),len(h.SEED['plays'])))
    ok('sem erro de página (legítimo)',not a.err,a.err[:4]);br.close()
