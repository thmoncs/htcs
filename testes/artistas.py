# Artistas que só diferem por acento contam como um só na tela; números, durações e dados guardados não mudam
import copy,os,re,sys
import harness as h
from playwright.sync_api import sync_playwright
ruim=[]
def ok(n,c,x=''):
    if not c:ruim.append(n)
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
ORIG='/home/claude/thmoncs/htcs/fonte'
h.SEED=copy.deepcopy(h.SEED);P=h.SEED['plays'];T=int(h.NOW.timestamp()*1000);i=0
def poe(ar,n,al,ds):
    global i
    for j in range(n):
        i+=1;t=T-i*7200000-1234;tr=f'Canção {j%3+1}';P[f'm|{t}|{ar.lower()}|{tr.lower()}']=[t,ar,tr,al,ds[j%len(ds)],'m']
# mesma música e mesmo disco nas duas grafias: continuam sendo duas músicas e dois discos
poe('Beyoncé',5,'Disco Igual',[201337,0,187001]);poe('Beyonce',2,'Disco Igual',[0,199003]);poe('Beyonce & Zé Cinco',1,'Disco Parceria',[173009])
poe('MC Guimê',4,'Disco MC',[0,150011,0]);poe('MC Guime',3,'Disco MC',[161017,0,0]);poe('bôa',3,'Disco Duvet',[204001,0]);poe('BoA',2,'Disco Kpop',[0,222007])
# o Vinicius de uma dupla não é o Vinícius que canta sozinho: não junta
poe('Maycon & Vinicius',2,'Disco Dupla',[181003]);poe('Maycon',1,'Disco Solo',[181003]);poe('Fulano & Vinicius',1,'Disco Dupla 2',[181003]);poe('Vinícius',2,'Disco Vini',[191003])
PARES=2
CALC='''async()=>{const L=await import('/js/library.js'),X=await import('/js/stats.js'),dm=X.durMap();
 const g=k=>L.group(L.ALLX,k);let ms=0;for(const p of L.ALL)ms+=dm.get(L.skn(p))||0;
 return {ms,min:X.minutesOf(L.ALL),plays:L.ALL.length,musicas:g(L.songKey).map(o=>[o.k,o.n]).sort(),albuns:g(L.albKey).map(o=>[o.k,o.n]).sort(),dur:[...dm].sort(),art:g(L.artKey).map(o=>[o.name,o.n]),nomes:L.allNames()}}'''
def mapa(a):
    # o globo desenha em canvas: lê os números que o Início entrega a ele
    return a.pg.evaluate("""async()=>{const {mosaico:m}=await import('/js/globe.js'),{mosaicoSync}=await import('/js/globe-data.js'),v=m.show;let r;
      m.show=(n,l)=>{r=l};try{mosaicoSync()}finally{m.show=v}return Object.fromEntries((r||[]).map(([k,x])=>[k,String(x)]))}""")
def lista(a,q):
    h.tab('Artistas')(a);h.fill('#aq',q)(a);a.settle(600)
    return a.pg.evaluate("()=>[...document.querySelectorAll('#alist [data-art]')].map(e=>[e.dataset.art,e.innerText.trim()])")
def link(a,k):
    a.pg.evaluate("k=>{const b=document.createElement('button');b.dataset.art=k;b.id='tst';document.querySelector('#main').append(b);b.click();b.remove()}",k);a.settle(800)
def passo(n,f):
    try:f()
    except Exception as e:ok(n+' (passo não terminou)',False,str(e)[:200])
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS)
    def abre(d):
        a=h.App(br,h.srv(d),{'width':390,'height':844});a.pin();a.settle(2500);return a
    N=abre(h.PASTA);st0=N.pg.evaluate(h.STORE);cn=N.pg.evaluate(CALC);mn=mapa(N)
    ok('Vinicius da dupla e Vinícius continuam dois',{'Vinicius','Vinícius'}<={x[0] for x in cn['art']},[x for x in cn['art'] if 'in' in x[0]][:9])
    if os.path.isdir(ORIG):
        O=abre(ORIG);co=O.pg.evaluate(CALC);mo=mapa(O);O.ctx.close()
        for k in ('ms','min','plays','musicas','albuns','dur'):ok('cálculo igual ao original: '+k,co[k]==cn[k],(str(co[k])[:80],str(cn[k])[:80]))
        achou=isinstance(mo,dict) and isinstance(mn,dict) and len(mo)==5==len(mn);ok('os 5 números do Início foram lidos',achou,(mo,mn))
        if achou:
            for k in ('Tempo','Plays','Músicas','Álbuns'):ok('Início igual ao original: '+k,mo[k]==mn[k],(mo[k],mn[k]))
            v=lambda m:int(re.sub(r'\D','',m['Artistas']));ok(f'Início: Artistas cai exatamente {PARES}',v(mo)-v(mn)==PARES,(mo['Artistas'],mn['Artistas']))
        ok(f'cálculo: Artistas cai exatamente {PARES}',len(co['art'])-len(cn['art'])==PARES,(len(co['art']),len(cn['art'])))
    else:print('PULEI a comparação: não há original')
    art=dict(map(tuple,cn['art']))
    ok('Beyoncé soma 8 plays (5+2+parceria) com o nome mais ouvido',art.get('Beyoncé')==8 and 'Beyonce' not in art,{k:v for k,v in art.items() if 'beyonc' in k.lower()})
    ok('MC Guimê soma 7 plays',art.get('MC Guimê')==7 and 'MC Guime' not in art,{k:v for k,v in art.items() if 'guim' in k.lower()})
    ok('bôa (3) e BoA (2) separados',art.get('bôa')==3 and art.get('BoA')==2,art)
    def p2():
        for q in ('beyonce','beyoncé'):
            l=[x for x in lista(N,q) if 'beyonc' in x[0]];ok(f'aba Artistas, busca "{q}": Beyoncé uma vez só',len(l)==1 and 'Beyoncé' in l[0][1],l)
        l=[x[0] for x in lista(N,'boa')];ok('aba Artistas: bôa e BoA na lista','bôa' in l and 'boa' in l,l)
        h.fill('#aq','')(N)
    passo('aba Artistas',p2)
    def p4():
        for q in ('beyonce','beyoncé'):
            h.tab('Buscar')(N);h.fill('#find-all',q)(N);N.settle(800)
            l=N.pg.evaluate("()=>[...document.querySelectorAll('#main [data-menu=artist]')].map(e=>e.dataset.k)")
            ok(f'Buscar "{q}" acha o artista uma vez',len([x for x in l if 'beyonc' in x])==1,l)
        h.c('[data-clr]')(N)
    passo('Buscar',p4)
    def p3():
        for k in ('beyoncé','beyonce'):
            h.tab('Artistas')(N);link(N,k);h.c('[data-tb=sg]')(N)
            l=N.pg.evaluate("()=>[...document.querySelectorAll('#main [data-song]')].map(e=>e.dataset.song)")
            ok(f'página por link "{k}": músicas das duas grafias e a parceria',{'beyoncé|canção 1','beyonce|canção 1','beyonce & zé cinco|canção 1'}<=set(l) and len(set(l))==6,l)
    passo('página do artista',p3)
    st1=N.pg.evaluate(h.STORE)
    for k in ('plays','lib','lists','deleted','ban','len','lest','cfg'):ok('dados guardados iguais depois de navegar: '+k,h.norm(st0[k])==h.norm(st1[k]))
    ok('plays guardados = os plantados',h.norm(st1['plays'])==h.norm(P))
    def p6():
        h.c('.hero [data-menu]')(N);t=N.pg.inner_text('#pop');ok('menu conta 8 plays','8 plays' in t,t)
        h.c('#pop [data-act=del]')(N);t=N.pg.inner_text('#ask');ok('aviso de excluir conta todos (8 plays)','(8 plays)' in t,t)
        h.c('#ask [type=submit]')(N);N.settle(1200);d=N.pg.evaluate(h.STORE)['plays']
        ok('excluir tira só os plays das duas grafias',h.norm(d)==h.norm({k:p for k,p in P.items() if 'beyonc' not in p[1].lower()}),(len(P),len(d),sorted({p[1] for p in d.values() if 'eyonc' in p[1]})))
    passo('excluir',p6)
    ok('sem erros na página',not N.err,N.err[:3]);br.close()
print('falhas:',len(ruim));sys.exit(1 if ruim else 0)
