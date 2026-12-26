import syncbug as s,harness as h,json,random,sys
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x,flush=True)
PL="async(f)=>{const {S}=await import('/js/state.js'),P=await import('/js/plays.js'),L=await import('/js/library.js'),Y=await import('/js/sync.js');const k=x=>'m|'+x;%s;L.rebuild();await Y.save('plays','deleted')}"
def do(a,js):a.pg.evaluate(PL%js,None)
def mem(a):return a.pg.evaluate("async()=>(await import('/js/state.js')).S.plays")
def disk(a):return a.pg.evaluate(h.STORE)['plays'] or {}
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA);sv=s.Srv(300);D={}
    class X(s.A):
        off=False
        def route(self,r):
            if self.off and not r.request.url.startswith('http://localhost'):return r.abort()
            return super().route(r)
    X.sv=sv
    for n in('iphone','ipad','mac'):D[n]=a=X(br,U,{'width':390,'height':844},empty=True);a.pin()
    I,P,M=D.values()
    SY="async()=>{const Y=await import('/js/sync.js');for(let i=0;i<400&&Y.syncing;i++)await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});await Y.sync()}"
    def sync(n=3):
        for _ in range(n):
            for a in D.values():a.pg.evaluate(SY)
    cl=lambda:{k[1]:v[0] for k,v in sv.rows.items() if k[0]=='plays' and not v[1]}
    def same():c=cl();return all(mem(a)==c and disk(a)==c for a in D.values())
    sync();ok('os três começam iguais',same(),len(cl()))
    K=[f's|{i}|a|b{i}' for i in range(300)];M.off=False
    # os três enviam ao mesmo tempo: a sincronização de cada um começa antes de a dos outros terminar
    import itertools
    def junto():
        for a in D.values():a.pg.evaluate("()=>{import('/js/sync.js').then(Y=>Y.sync())}")
        for _ in range(12):
            for a in D.values():a.pg.wait_for_timeout(15)
    def st(k):return cl().get(k)
    n=0;bad=[]
    acts={'edita':lambda k,x:f"P.editPlay('{k}',p=>{{p[3]='{x}'}})",'exclui':lambda k,x:f"P.delPlay('{k}');S.deleted['{k}']=1",'nada':lambda k,x:''}
    for idx,combo in enumerate(itertools.product(acts,repeat=3)):
        k=K[100+idx]
        for a,x,c in zip(D.values(),D,combo):
            j=acts[c](k,x)
            if j:a.pg.evaluate("async()=>{const {S}=await import('/js/state.js'),P=await import('/js/plays.js'),L=await import('/js/library.js'),Y=await import('/js/sync.js');%s;L.rebuild();await Y.save('plays','deleted')}"%j)
        junto();sync(3);n+=1
        v=[mem(a).get(k) for a in D.values()]
        if not(v[0]==v[1]==v[2]==st(k)) or (st(k) is None and combo.count('exclui')==0) or (combo.count('exclui')==0 and combo.count('edita') and st(k)[3]=='D'):bad.append((combo,v,st(k)))
    ok(f'mesmo registro, os três ao mesmo tempo: {n} combinações de editar, excluir e não mexer',not bad and same(),bad[:2])
    R=random.Random(4);A=list(D.values())
    for r in range(6):
        for a in A:
            a.off=R.random()<.35
            for _ in range(R.randint(0,3)):
                k=R.choice(K[10:60]);t=R.random()
                do(a,f"if('{k}' in S.plays){{{'P.delPlay' if t<.3 else 'P.editPlay'}('{k}'{'' if t<.3 else ',p=>{p[3]=%s}'%json.dumps('r%d'%r+str(R.random()))});{'S.deleted[%s]=1'%json.dumps(k) if t<.3 else ''}}}else P.putPlay('{k}',[1.7e12,'A','volta','D',1,'s'])")
        for a in A:
            if R.random()<.6:a.pg.evaluate(SY)
        if r==6:M.pg.reload();M.pg.wait_for_selector('#lock');M.pin()
    for a in A:a.off=False
    sync(4);c=cl();ok('12 rodadas sorteadas com quedas e reabertura: os três iguais à nuvem',same(),(len(c),[sum(mem(a).get(k)!=c.get(k) for k in {*c,*mem(a)}) for a in A]))
    for a in A:a.err=[e for e in a.err if 'fetch' not in e.lower() and 'conex' not in e.lower()]
    print('erros',[a.err[:2] for a in A]);br.close()
