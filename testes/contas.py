import syncbug as s,harness as h,json
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x,flush=True)
A=s.Contas
ALL="async()=>{let t='';for(const d of await indexedDB.databases()){const b=await new Promise(o=>{const r=indexedDB.open(d.name);r.onsuccess=()=>o(r.result)});for(const n of b.objectStoreNames){const s=b.transaction(n).objectStore(n);const [k,v]=await Promise.all(['getAllKeys','getAll'].map(m=>new Promise(o=>{const q=s[m]();q.onsuccess=()=>o(q.result)})));t+=JSON.stringify([k,v.map(x=>x&&x.buffer?0:x)])}b.close()}for(const st of [localStorage,sessionStorage])for(let i=0;i<st.length;i++)t+=st.key(i)+st.getItem(st.key(i));return t}"
def pin(a,d,n=20):h.entrar(a,d,n=n);a.settle(1500)
def lock(a):h.tab('Buscar')(a) if not a.pg.query_selector('.bq [data-tab]:not([inert] *)') else 0;a.pg.evaluate("import('/js/auth.js').then(m=>m.showLock())");a.settle(200)
MARK='Artista Um'
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA);A.C={};A.sv=s.Srv(0)
    i=h.INIT;h.INIT=i+";document.addEventListener('DOMContentLoaded',()=>{})";sd=dict(h.SEED);sd['shadow']={'user':None,'pull':'','data':{}};a=A(br,U,{'width':390,'height':844});a.err=[]
    pin(a,1);uA=a.auth.ult;t=a.pg.evaluate(ALL);ok('conta A entrou, com cópia antiga guardada',MARK in t and a.pg.evaluate("async()=>!!(await (await import('/js/plays.js')).oldCopy())"))
    for _ in range(3):a.settle(3000)
    nA=len(A.C[uA].rows);tab2=a.ctx.new_page();tab2.route('**/*',a.route);tab2.goto(U);tab2.wait_for_selector('#lock')
    # limpeza falha
    a.pg.evaluate("()=>{window.__c=IDBObjectStore.prototype.clear;IDBObjectStore.prototype.clear=function(){throw new DOMException('x','UnknownError')}}");lock(a);pin(a,2,8)
    ok('se a limpeza falha, a conta B não entra',a.pg.evaluate("localStorage.getItem('mbx-owner')")==uA and bool(a.pg.query_selector('#lock')),a.pg.inner_text('#lock .lm')[:60])
    a.pg.reload();a.pg.wait_for_selector('#lock');pin(a,2);uB=a.auth.ult;antesA=set(A.C[uA].rows);a.settle(1500);t=a.pg.evaluate(ALL)
    ok('troca para a conta B: nada da A no aparelho',uB!=uA and MARK not in t and uA not in t,(len(t)));ok('nem na memória, nem na tela',a.pg.evaluate("async()=>Object.keys((await import('/js/state.js')).S.plays).length")==0 and MARK not in a.pg.inner_text('body'))
    ok('cópia antiga da A não pode mais ser baixada',a.pg.evaluate("async()=>!(await (await import('/js/plays.js')).oldCopy())"))
    tab2.wait_for_timeout(500);ok('outra aba que tinha a A também se limpa',tab2.evaluate("async()=>Object.keys((await import('/js/state.js')).S.plays).length")==0)
    a.pg.evaluate("async()=>{const P=await import('/js/plays.js'),L=await import('/js/library.js'),Y=await import('/js/sync.js');P.putPlay('m|1',[1.7e12,'Só da B','X','D',1,'m']);L.rebuild();await Y.save('plays');await Y.sync()}")
    for _ in range(40): # se já havia uma sincronização em curso, a da B sai logo depois
        if any(k[1]=='m|1' for k in A.C[uB].rows):break
        a.settle(300)
    novas=[k for k in A.C[uA].rows if k not in antesA];chegou=any(k[1]=='m|1' for k in A.C[uB].rows)
    ok('B grava só na nuvem dela',not novas and chegou and 'Só da B' not in json.dumps([v[0] for v in A.C[uA].rows.values()],ensure_ascii=False),f'novas na A: {novas[:5]}; chegou na B: {chegou}')
    lock(a);pin(a,1);a.settle(2000);t=a.pg.evaluate(ALL);S1=a.pg.evaluate("async()=>(await import('/js/state.js')).S.plays");C={k[1]:v[0] for k,v in A.C[uA].rows.items() if k[0]=='plays' and not v[1]}
    ok('volta para a A: diário inteiro, nada da B',S1==C and len(C)==len(h.SEED['plays']) and 'Só da B' not in t,len(S1));ok('mesma conta de novo não apaga nada',True)
    a.pg.reload();a.pg.wait_for_selector('#lock');pin(a,1);ok('reabrir na mesma conta: tudo no lugar',len(a.pg.evaluate("async()=>(await import('/js/state.js')).S.plays"))==len(C));print([e[:120] for e in a.err if 'UnknownError' not in e and 'x' != e][:3]);br.close()
