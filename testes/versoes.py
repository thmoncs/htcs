# Troca de versão com uma aba antiga aberta: publica 4 versões numa pasta temporária, com o Service Worker de verdade.
# Pior caso: a pasta da versão antiga some do servidor assim que sai a nova. A fonte/ só é lida (copiada). Precisa do node
import subprocess,tempfile,shutil,re
from pathlib import Path
from playwright.sync_api import sync_playwright
import harness as h
RAIZ=Path(__file__).resolve().parent.parent
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
REDE={'fora':False} # fora=True: o servidor derruba toda conexão, como sem internet
class S(h.H):
    def do_GET(s):
        if REDE.get('quebra') and REDE['quebra'] in s.path:return s.send_error(503)
        if REDE['fora']:s.close_connection=True;return
        super().do_GET()
    def end_headers(s):s.send_header('Cache-Control','no-store');super().end_headers() # o cache comum do navegador não pode esconder um 404
h.H=S
TARDE=('js/backup-worker.js','js/checksum.js') # o que o app só carrega depois de aberto
PRONTO='''async()=>{await navigator.serviceWorker.ready;for(let i=0;i<100&&!navigator.serviceWorker.controller;i++)await new Promise(r=>setTimeout(r,50));return !!navigator.serviceWorker.controller}'''
ASSUME='''async()=>{const sw=navigator.serviceWorker,r=await sw.getRegistration();await r.update();
 for(let i=0;i<200&&!r.waiting;i++)await new Promise(k=>setTimeout(k,50));if(!r.waiting)return 'sem versão esperando';
 const w=r.waiting,m=new Promise(k=>sw.addEventListener('controllerchange',k,{once:true}));w.postMessage('assumir');await m;
 for(let i=0;i<200&&w.state!=='activated';i++)await new Promise(k=>setTimeout(k,50));return w.state}'''
PEGA='async us=>Promise.all(us.map(async u=>{const r=await fetch(u);return [r.status,await r.text()]}))'
CONFERE='''u=>new Promise(k=>{const w=new Worker(u,{type:'module'}),f=x=>{w.terminate();k(x)};w.onmessage=e=>f(e.data.err||'respondeu');w.onerror=()=>f('não carregou');
 setTimeout(()=>f('demorou'),8000);w.postMessage(new Blob([JSON.stringify({plays:{},_backup:{sha:'x',n:{}}})]))})'''
USADAS='''()=>[...new Set([...performance.getEntriesByType('resource').map(e=>e.name),...[...document.querySelectorAll('script[src],link[href]')].map(e=>e.src||e.href)].map(u=>u.match(/\\/(v-[0-9a-f]{10})\\//)?.[1]).filter(Boolean))]'''
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    t=Path(tmp);src,site=t/'fonte',t/'site';shutil.copytree(RAIZ/'fonte',src);site.mkdir();orig={f:(src/f).read_text() for f in TARDE}
    def publica(n):
        for f in TARDE:(src/f).write_text(orig[f]+f'\n// versão de teste {n}\n')
        r=subprocess.run(['node',str(RAIZ/'publicar.mjs'),str(src),str(site)],capture_output=True,text=True,timeout=60,cwd=t)
        if r.returncode:raise SystemExit('FALHA publicar: '+r.stdout+r.stderr)
        v=re.search(r'v-[0-9a-f]{10}',(site/'index.html').read_text())[0]
        for d in site.glob('v-*'):
            if d.name!=v:shutil.rmtree(d) # pior caso: só a atual no servidor
        return v
    v1=publica(1);u=h.srv(str(site));raiz=u.replace('index.html','')
    br=pw.chromium.launch(args=h.ARGS);ctx=br.new_context(locale='pt-BR',service_workers='allow')
    ctx.route(lambda x:not x.startswith(raiz),lambda r:r.abort())
    caches=lambda p:[k for k in p.evaluate('()=>caches.keys()') if k!='htcs-ativa']
    def abre():
        p=ctx.new_page();p.goto(u);p.wait_for_selector('#lock');return p
    A=abre();ok('v1: Service Worker ativo e no controle',A.evaluate(PRONTO))
    A.evaluate("async()=>{await caches.open('musicboxd-v3');await caches.open('de-outro-app')}")
    antes={f:(site/v1/f).read_text() for f in TARDE}
    v2=publica(2);ok('v2: versão nova e pasta da v1 fora do servidor',v2!=v1 and not (site/v1).exists())
    B=abre();r=B.evaluate(ASSUME);ok('v2: assume pelo aviso "assumir" de outra aba',r=='activated',r)
    ok('aba antiga não recarregou sozinha',A.evaluate(USADAS)==[v1],A.evaluate(USADAS))
    r=A.evaluate(PEGA,[raiz+v1+'/'+f for f in TARDE]);ok('aba antiga: arquivos da v1 com 200 e conteúdo original',r==[[200,antes[f]] for f in TARDE],[(x[0],x[1][-40:]) for x in r])
    r=A.evaluate(CONFERE,raiz+v1+'/js/backup-worker.js');ok('aba antiga: o conferidor de backup roda',r=='respondeu',r)
    k=caches(B);ok('v2: ficam os caches da v1 e da v2; musicboxd-v3 sai, o de outro app fica',set(k)=={'htcs-'+v1,'htcs-'+v2,'de-outro-app'},k)
    A.reload();A.wait_for_selector('#lock');r=A.evaluate(USADAS);ok('aba antiga recarregada: só arquivos da v2',r==[v2],r)
    vs=[v1,v2]
    for n in (3,4):
        vs.append(publica(n));B.reload();B.wait_for_selector('#lock');r=B.evaluate(ASSUME);k=caches(B)
        ok(f'v{n}: assume e ficam só a atual e as 2 anteriores',r=='activated' and set(k)=={'de-outro-app',*('htcs-'+v for v in vs[-3:])},(r,k))
    r=B.evaluate(PEGA,[raiz+v1+'/'+TARDE[0]]);ok('v1, já sem cache: vai à rede, sem trocar por outra versão',r[0][0]==404,r)
    REDE['fora']=True
    ok('sem internet de verdade no teste',B.evaluate("u=>fetch(u).then(()=>false,()=>true)",raiz+'nao-existe'))
    B.reload();B.wait_for_selector('#lock');r=B.evaluate(USADAS);ok('sem internet: recarrega na v4',r==[vs[-1]],r)
    # várias publicações sem atualizar: a versão que está em uso não perde o cache
    ESPERA="async()=>{const r=await navigator.serviceWorker.getRegistration();try{await r.update()}catch(e){}for(let i=0;i<200&&(r.installing||!r.waiting);i++)await new Promise(k=>setTimeout(k,50));return !!r.waiting}"
    REDE['fora']=False;ctx.close();ctx=br.new_context(locale='pt-BR',service_workers='allow');ctx.route(lambda x:not x.startswith(raiz),lambda r:r.abort())
    a1=publica(10);A=abre();A.evaluate(PRONTO)
    for n in (11,12):publica(n);A.evaluate(ESPERA)
    publica(13);B=abre();r=B.evaluate(ASSUME);x=A.evaluate(PEGA,[raiz+a1+'/'+f for f in TARDE]);ok('3 publicações sem atualizar: a aba antiga ainda acha os arquivos dela',r=='activated' and [y[0] for y in x]==[200,200],(r,[y[0] for y in x]));ctx.close()
    # a versão em uso é publicada de novo e a instalação falha: o cache em uso fica, e o app abre sem internet
    ctx=br.new_context(locale='pt-BR',service_workers='allow');ctx.route(lambda x:not x.startswith(raiz),lambda r:r.abort())
    a1=publica(20);A=abre();A.evaluate(PRONTO);publica(21);A.evaluate(ESPERA);publica(20);REDE['quebra']=a1+'/js/utils.js'
    A.evaluate("async()=>{const r=await navigator.serviceWorker.getRegistration();try{await r.update()}catch(e){}await new Promise(k=>setTimeout(k,1500))}");k=caches(A);REDE['quebra']=None;REDE['fora']=True
    try:A.reload(timeout=8000);A.wait_for_selector('#lock',timeout=8000);r=True
    except Exception as e:r=str(e)[:80]
    ok('instalação que falha não apaga o cache em uso: abre sem internet','htcs-'+a1 in k and r is True,(k,r));REDE['fora']=False
    br.close()
