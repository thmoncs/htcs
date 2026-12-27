import sys,harness as h,json,re,urllib.parse as up
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
G="()=>document.querySelector('#msg').textContent";SS="async()=>{const {S}=await import('/js/state.js');return JSON.parse(JSON.stringify(S))}"
L="async()=>(await (await import('/js/copies.js')).copyList())"
KV={};N=[0]
class A(h.App):
    def route(s,r):
        u=r.request.url;H={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Expose-Headers':'*'}
        if 'supabase.co/rest' in u and r.request.method!='OPTIONS':
            if r.request.method=='POST':
                for x in json.loads(r.request.post_data):N[0]+=1;x['updated_at']=f'2026-12-26T00:00:00.{N[0]:06d}Z';KV[x['store'],x['k']]=x
                return r.fulfill(status=201,body='',headers=H)
            q=up.parse_qs(up.urlparse(u).query);st=q.get('store',[''])[0];l=[]
            for (a,k),x in KV.items():
                if st.startswith('eq.') and a!=st[3:]:continue
                if st.startswith('not.in.') and a in st[8:-1].split(','):continue
                kk=q.get('k',[''])[0]
                if kk.startswith('eq.') and k!=kk[3:]:continue
                if kk.startswith('like.') and not k.startswith(kk[5:-1]):continue
                if q.get('deleted')==['eq.false'] and x.get('deleted'):continue
                l.append(x)
            if 'updated_at' in q:l=[x for x in l if x['updated_at']>=re.sub(r'^gte?\.','',q['updated_at'][0])]
            l.sort(key=lambda x:x['updated_at']);n=len(l);g=re.match(r'(\d+)-(\d+)',r.request.headers.get('range',''))
            if g:l=l[int(g[1]):int(g[2])+1]
            return r.fulfill(json=l,headers={**H,'Content-Range':f'0-0/{n}'})
        return super().route(r)
def wait(a,f,n=120):
    for _ in range(n):
        if f():return True
        a.pg.clock.run_for(60);a.pg.wait_for_timeout(50)
    return False
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);a=A(br,h.srv(h.PASTA),{'width':390,'height':844});a.pin();p=a.pg
    def diaria(): # daily() desiste (false) se pegar uma sincronização no meio: tenta de novo
        for _ in range(20):
            if p.evaluate("async()=>await (await import('/js/copies.js')).daily()"):return
            a.settle(500)
    wait(a,lambda:len([1 for k in KV if k[0]=='plays'])>=1500);s0=p.evaluate(SS);n0=len(s0['plays'])
    p.evaluate("async()=>{(await import('/js/copies.js')).daily()}");wait(a,lambda:p.evaluate(L) and ('snap','cmeta') in KV and KV['snap','cmeta']['v'].get('v'))
    l=p.evaluate(L);ok('cópia automática do dia',len(l)==1 and l[0]['n']==n0,l);m=KV.get(('snap','cmeta'));ok('cópia semanal na nuvem',bool(m and m['v']['v']),m and m['v'])
    diaria();ok('não repete no mesmo dia',len(p.evaluate(L))==1)
    # estraga o diário: apaga 700, muda 1, cria 1, apaga listas
    p.evaluate("async()=>{const {S}=await import('/js/state.js'),P=await import('/js/plays.js'),l=await import('/js/library.js'),y=await import('/js/sync.js');const k=Object.keys(S.plays);k.slice(0,700).forEach(x=>P.delPlay(x));P.putPlay(k[800],[...S.plays[k[800]].slice(0,2),'Mudada',...S.plays[k[800]].slice(3)]);P.putPlay('m|1|z',[1.6e12,'N','N','',1,'m']);S.lists={};l.rebuild();await y.save('plays','lists')}");a.settle(3000)
    ok('diário estragado',len(p.evaluate(SS)['plays'])==n0-699)
    h.tab('Buscar')(a);h.c('[data-hub="Opções"]')(a);p.evaluate("document.querySelector('[data-sec=obak]').open=true");wait(a,lambda:p.query_selector('[data-volta=c0]'))
    pass
    def volta(sel,yes=True):
        p.evaluate("()=>{document.querySelector('#msg').textContent=''}");p.evaluate("q=>document.querySelector(q).click()",sel);wait(a,lambda:p.query_selector('#ask'));t=p.inner_text('#ask p');p.evaluate("y=>document.querySelector(y?'#ask [type=submit]':'#ask [data-no]').click()",yes)
        if yes:wait(a,lambda:re.search('Pronto|Não consegui',p.evaluate(G)))
        a.settle(1500);return t,p.evaluate(G)
    idd=l[0]['id'];b=p.evaluate(SS);t,_=volta(f'[data-volta="{idd}"]',False);c=p.evaluate(SS);ok('cancelar não muda nada',{k:v for k,v in c.items() if k not in ('cvm','lest','len')}=={k:v for k,v in b.items() if k not in ('cvm','lest','len')},[(k,str({x:(b[k].get(x),c[k].get(x)) for x in {*b[k],*c[k]} if b[k].get(x)!=c[k].get(x)})[:200]) for k in b if b[k]!=c[k]])
    t,g=volta(f'[data-volta="{idd}"]');s=p.evaluate(SS);ok('volta exatamente ao que era',s['plays']==s0['plays'] and s['lists']==s0['lists'],g)
    ok('gravado igual no banco',p.evaluate(h.STORE)['plays']==s0['plays'])
    wait(a,lambda:len([1 for k,x in KV.items() if k[0]=='plays' and not x.get('deleted')])==n0);ok('nuvem acompanha',{k[1]:x['v'] for k,x in KV.items() if k[0]=='plays' and not x.get('deleted')}==s0['plays'])
    risk=[x for x in p.evaluate(L) if x['why']=='risco'];ok('guardou a versão de antes',len(risk)==1 and risk[0]['n']==n0-699)
    wait(a,lambda:p.query_selector(f'[data-volta="{risk[0]["id"]}"]'),20)
    if not p.query_selector(f'[data-volta="{risk[0]["id"]}"]'):p.evaluate("async()=>(await import('/js/copies.js')).drawCopies()");a.settle()
    t,g=volta(f'[data-volta="{risk[0]["id"]}"]');ok('dá para desfazer a volta',p.evaluate(SS)['plays']==b['plays'],g)
    p.evaluate("async()=>(await import('/js/copies.js')).drawCopies()");a.settle();wait(a,lambda:p.query_selector('[data-volta=c0]'));t,g=volta('[data-volta=c0]');ok('volta pela cópia da nuvem',p.evaluate(SS)['plays']==s0['plays'],g)
    # integridade
    p.evaluate("()=>{const d=document.querySelector('[data-sec=odiag]');d.open=true}");a.settle(1500)
    def ver():
        p.evaluate("()=>{document.querySelector('#msg').textContent='';document.querySelector('[data-dcheck]').click()}");wait(a,lambda:re.search('íntegros|Problema|Não consegui',p.evaluate(G)));return p.evaluate(G)
    g=ver();ok('verificação: íntegro',g.startswith('Dados íntegros') and 'mesmas' in g,g);print(p.inner_text('[data-sec=odiag] .card'));pass
    p.evaluate("async()=>{const d=await new Promise(ok=>{const r=indexedDB.open('htcs-plays');r.onsuccess=()=>ok(r.result)});const t=d.transaction('b','readwrite'),s=t.objectStore('b');await new Promise(ok=>{const c=s.openCursor();c.onsuccess=()=>{const v=c.result.value;delete v.d[Object.keys(v.d)[0]];c.result.update(v).onsuccess=ok}});d.close()}")
    g=ver();ok('verificação: acha 1 play perdido no banco',g.startswith('Problema'),g)
    # lembrete e troca de conta
    p.evaluate("()=>{for(const k of ['htcs-bk','htcs-bk-1','htcs-bk-aviso'])localStorage.removeItem(k)}");KV.pop(('snap','bk'),None)
    p.evaluate("()=>{localStorage.setItem('htcs-bk',Date.now()-40*864e5);localStorage.removeItem('htcs-bk-aviso');document.querySelector('#msg').textContent=''}");diaria();g=p.evaluate(G);ok('lembrete de backup antigo','40 dias' in g,g)
    p.evaluate("()=>{document.querySelector('#msg').textContent=''}");diaria();ok('não insiste',p.evaluate(G)=='')
    ok('datas do backup ficam na conta',KV['snap','bk']['v']['d'][0]>0)
    p.evaluate("async()=>{await (await import('/js/copies.js')).wipeCopies()}");ok('trocar de conta apaga as cópias',p.evaluate(L)==[]);print('erros:',a.err[:5]);
    # aba anônima: começa vazia, a conta tem 40 dias sem backup e nenhuma cópia; fecha com mudança recém-feita
    a.settle(1500);a.ctx.close()
    KV.pop(('snap','cmeta'),None);KV['snap','bk']['v']={'d':[KV['snap','bk']['v']['d'][0],1,0]};n1=len([1 for k,x in KV.items() if k[0]=='plays' and not x.get('deleted')])
    b2=A(br,h.srv(h.PASTA),{'width':390,'height':844},empty=True);b2.pin();q=b2.pg
    wait(b2,lambda:len(q.evaluate(SS)['plays'])==n1);ok('anônima: baixa o diário inteiro',len(q.evaluate(SS)['plays'])==n1)
    for _ in range(60):
        b2.settle(1000);m=KV.get(('snap','cmeta'))
        if m and m['v']['v'] and re.search('(39|40) dias',q.evaluate(G)):break
    ok('anônima: cópia completa na nuvem sozinha',bool(m and m['v']['v']) and m['v']['v'][0]['n']==n1,m and m['v']);ok('anônima: lembrete vem da conta',bool(re.search('(39|40) dias',q.evaluate(G))),q.evaluate(G))
    for _ in range(20):b2.settle(1000)
    q.evaluate("async()=>{const P=await import('/js/plays.js'),Y=await import('/js/sync.js');P.putPlay('m|9|sair',[1.7e12,'X','Y','',1,'m']);Y.save('plays');Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}")
    for _ in range(40):
        if ('plays','m|9|sair') in KV:break
        q.wait_for_timeout(50)
    ok('anônima: ao sair, a mudança sobe na hora',('plays','m|9|sair') in KV);print('erros:',b2.err[:5]);br.close()

sys.exit(bool(BAD))
