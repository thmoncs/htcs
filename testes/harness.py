# compara original e nova: DOM, estilos calculados, pseudo-elementos, armazenamento, ordem dos eventos
import sys,json,re,time,threading,functools,http.server,io,hashlib,datetime
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
if __import__('os').environ.get('MOTOR')=='webkit': # o motor do Safari: MOTOR=webkit python3 testes/entrar.py
    from playwright.sync_api import Playwright
    class _W:
        def __init__(s,m):s.m=m
        def launch(s,**k):return s.m.launch()
    Playwright.chromium=property(lambda s:_W(s.webkit))
def srv(d):
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start();return f'http://localhost:{s.server_port}/index.html'
PASTA=__import__('os').environ.get('PASTA') or __import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'..','fonte')
# sem internet de verdade: o que escapar das respostas de mentira (preconnect, envio ao sair) não chega a servidor nenhum
ARGS=['--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost , EXCLUDE 127.0.0.1']
NOW=datetime.datetime(2026,12,25,15,0,0)
def seed():
    import random;R=random.Random(7);arts=['Artista Um','Banda Dois','BROCKHAMPTONLONGO','Tyler, The Creator','Maria & João','Quarto Nome','Zé Cinco','Fulano, Beltrano & Sicrano']
    P={};cov={};t=int(NOW.timestamp()*1000)
    for i in range(1500):
        a=R.choice(arts);al=f'Disco {R.randint(1,9)} de {a}'+(' - Single' if R.random()<.2 else '')
        tr=f'Faixa {R.randint(1,14)}'+R.choice(['',' (Remix)',' com um nome bem comprido que quebra a linha',' (feat. Quarto Nome)'])
        tt=t-R.randint(0,900)*86400000-R.randint(0,86400)*1000
        P[f'm|{tt}|{a.lower()}|{tr.lower()}']=[tt,a,tr,al,R.choice([0,180000,200500,241000]),'m']
    for d in(365,730):
        tt=t-d*86400000;P[f'm|{tt}|x']=[tt,'Zé Cinco','Neste Dia','Disco 1 de Zé Cinco',200000,'m']
    px='https://e-cdns-images.dzcdn.net/images/cover/%s/1000x1000-000000-80-0-0.jpg'
    for p in P.values():
        k=(p[1]+'|'+p[3]).lower()
        if int(hashlib.md5(k.encode()).hexdigest(),16)%3:cov[k]=px%hashlib.md5(k.encode()).hexdigest()
    for a in arts[:5]:cov['@'+a.lower()]=px%hashlib.md5(a.encode()).hexdigest()
    a1='artista um|disco 1 de artista um'
    L={'l1':{'name':'Minha lista','desc':'Descrição da lista','banner':next(iter(cov)),'bpos':{'x':30,'y':60,'z':130},'t':2,'items':[{'kind':'album','k':a1,'n':'Disco 1'},{'kind':'album','k':'banda dois|disco 2 de banda dois','n':'x'},{'kind':'song','k':'artista um|faixa 1','n':'Faixa 1'},{'kind':'song','k':'artista um|faixa 2','n':'Faixa 2'},{'kind':'artist','k':'zé cinco','n':'Zé Cinco'},{'kind':'artist','k':'nada','n':'Nada'}]},'l2':{'name':'Vazia','desc':'','banner':'','items':[],'t':1}}
    lib={f'l{i}':[ 'Artista Um',f'Só na biblioteca {i}','Disco Biblioteca','Artista Um',210000,'Rock'] for i in range(6)}
    gen={k:['Rock','Pop','Brazilian'][len(k)%3] for k in {(p[1]+'|'+p[3]).lower() for p in P.values()}}
    agen={a.lower():['indie rock','bedroom pop','art pop'] for a in arts}
    geo={a.lower():[-23.5,-46.6,2] for a in ['artista um','banda dois']}
    car={'e1':{'t':t-86400000*3,'ms':5400000,'n':20,'cp':True},'e2':{'t':t-86400000*4,'ms':1800000,'n':8,'cp':False}}
    return dict(plays=P,covers=cov,lists=L,lib=lib,genre=gen,agen=agen,geo=geo,car=car,cfg={'cv2':1,'vis1':1,'sk0':1,'ap1':1})
SEED=seed()
from PIL import Image
def img():
    b=io.BytesIO();Image.new('RGB',(200,200),(150,60,40)).save(b,'JPEG');return b.getvalue()
IMG=img()
INIT='''(()=>{let s=1;Math.random=()=>{s=s*16807%2147483647;return s/2147483647};
 window.__ev=[];const A=EventTarget.prototype.addEventListener;EventTarget.prototype.addEventListener=function(t,f,o){
  if(this===window||this===document)__ev.push((this===window?'w':'d')+' '+t+' '+(o===true||o?.capture?'cap':'')+' '+String(f).replace(/state\\./g,'').replace(/\\s+/g,'').slice(0,60));return A.call(this,t,f,o)};
 const D=Element.prototype.animate;Element.prototype.animate=function(k,o){return D.call(this,k,typeof o==='object'?{...o,duration:1}:1)};
 localStorage.setItem('htcs-tip','1')})()'''
SNAP='''()=>{const out=[];const cs=(e,p)=>{const c=getComputedStyle(e,p),o={};for(const k of c)if(!/^(margin-(left|right|inline)|perspective-origin|transform-origin|height|block-size)/.test(k))o[k]=c.getPropertyValue(k);return o};
 const vars=['--bg','--card','--tx','--e','--n','--i','--p','--pb','--side','--g','--r','--barh','--barb'];
 const path=e=>{const l=[];for(;e&&e.nodeType===1&&l.length<5;e=e.parentElement)l.unshift(e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.classList.length?'.'+[...e.classList].join('.'):''));return l.join('>')};
 for(const e of document.querySelectorAll('html,body,body *')){if(/^(SCRIPT|LINK|STYLE)$/.test(e.tagName)||e.id==='mz'||e.closest('defs')||e.matches('.vs')||e.closest('p:has([data-more])')||e.closest('[data-sec=obak]')&&e.closest('.lk,.mu'))continue;
  {const x=e.closest(':is(#sres,#res,#alist)>.row,:is(#sres,#res,#alist) .grid>*');if(x){const q=x.getBoundingClientRect();if(q.bottom<100||q.top>innerHeight-80)continue}}
  const a={};for(const x of e.attributes)a[x.name]=x.value;const q=e.getBoundingClientRect(),o={path:path(e),a,s:cs(e)};o.s.rect=[q.left,q.top,q.width,q.height].map(x=>x.toFixed(1)).join();
  for(const p of ['::before','::after','::placeholder','::first-letter']){const c=getComputedStyle(e,p);if(p==='::placeholder'?/INPUT|TEXTAREA/.test(e.tagName):p==='::first-letter'?e.closest('.kpi')&&e.tagName==='B':c.content!=='none'&&c.content!=='normal')o[p]=cs(e,p)}
  if(!e.children.length)o.t=e.textContent;out.push(o)}return out}'''
HASH='()=>{const l=('+SNAP+')();let h=5381,g=7;for(const o of l){const t=JSON.stringify(o);for(let i=0;i<t.length;i++){h=(h*33^t.charCodeAt(i))|0}g=(g*31+h)|0}return l.length+"/"+h+"/"+g}'
COJS='''()=>{const r=new Set();for(const e of document.querySelectorAll('html,body,body *')){const t=['<'+e.tagName.toLowerCase(),...(e.id?['#'+e.id]:[]),...[...e.classList].map(x=>'.'+x)];for(const a of t)for(const b of t)if(a!==b)r.add(a+'|'+b)}return [...r]}'''
# Contas de mentira: responde aos pedidos de /auth/v1/ como o Supabase. fixo: toda conta vira a mesma (testes que não tratam de login)
CODIGO='482913'
def _sha(t):return hashlib.sha256(t.encode()).hexdigest()
class Auth:
    def __init__(s,fixo=None):s.fixo=fixo;s.us={};s.log=[];s.ult=None;s.erro={};s.fora=False;s.falha=None
    def conta(s,email,id=None,senha=None):return s.us.setdefault(email,{'id':s.fixo or id or 'conta-'+_sha(email)[:6],'senha':senha,'troca':None})
    def legado(s,codigo,id): # conta do tempo do código de 4 números: e-mail e senha saem do código
        url=re.search(r"SB_URL\s*=\s*['\"]([^'\"]+)",open(PASTA+'/js/config.js').read())[1]
        return s.conta('u'+_sha(f'htcs-email|{url}|{codigo}')[:24]+'@htcs.app',id,_sha(f'htcs-pass|{url}|{codigo}'))
    def sabe(s,email,pin): # a conta existe e estes são os 6 números dela
        url=re.search(r"SB_URL\s*=\s*['\"]([^'\"]+)",open(PASTA+'/js/config.js').read())[1]
        return bool(s.fixo) or s.us.get(email,{}).get('senha')==_sha(f'htcs-conta|{url}|{email}|{pin}')
    def passa(s,q): # a função htcs_por_email do banco: e-mail e senha de uma vez
        b=json.loads(q.post_data);i=(q.headers.get('authorization') or '')[7:];s.log.append(('POST','rpc',b))
        if s.falha:return s.falha
        m=next((k for k,v in s.us.items() if v['id']==i and k.endswith('@htcs.app')),None)
        if not m:return 400,{'code':'P0001','message':'Esta conta não precisa trocar.'}
        if b['novo'] in s.us:return 400,{'code':'P0001','message':'Esse e-mail já está em uso em outro diário.'}
        s.us[b['novo']]=s.us.pop(m);s.us[b['novo']]['senha']=b['senha'];return 200,b['novo']
    def pedidos(s,ini):return [x for x in s.log if x[1].startswith(ini)]
    def sessao(s,email):
        i=s.ult=s.us[email]['id'];return 200,{'access_token':i,'refresh_token':'r'+i,'token_type':'bearer','expires_in':999999,'user':{'id':i,'email':email}}
    def responde(s,q):
        cam=q.url.split('/auth/v1/')[1];b=json.loads(q.post_data or '{}');s.log.append((q.method,cam,b));e=b.get('email','')
        for k,v in s.erro.items():
            if cam.startswith(k):return v
        if cam.startswith('otp'):
            if e not in s.us:
                if not b.get('create_user',True):return 422,{'code':422,'error_code':'otp_disabled','msg':'Signups not allowed for otp'}
                s.conta(e)
            return 200,{}
        if cam.startswith('verify'):
            tr=next((k for k,v in s.us.items() if v['troca']==e),None) if b.get('type')=='email_change' else None
            if b.get('token')!=CODIGO or (tr is None if b.get('type')=='email_change' else e not in s.us):return 403,{'code':403,'error_code':'otp_expired','msg':'Token has expired or is invalid'}
            if tr:
                s.us[e]=s.us.pop(tr);s.us[e]['troca']=None
            return s.sessao(e)
        if cam.startswith('user'):
            i=(q.headers.get('authorization') or '')[7:];m=next((k for k,v in s.us.items() if v['id']==i),None)
            if not m:return 401,{'code':401,'msg':'invalid JWT'}
            if e and e!=m:
                if e in s.us:return 422,{'code':422,'error_code':'email_exists','msg':'A user with this email address has already been registered'}
                s.us[m]['troca']=e
            if b.get('password'):s.us[m]['senha']=b['password']
            return 200,{'id':i,'email':m,'new_email':s.us[m]['troca']}
        if 'grant_type=refresh' in cam:
            m=next((k for k,v in s.us.items() if 'r'+v['id']==b.get('refresh_token')),None)
            return s.sessao(m) if m else (400,{'code':400,'error_code':'refresh_token_not_found','msg':'Invalid Refresh Token: Refresh Token Not Found'})
        if 'grant_type=password' in cam:
            if s.fixo:s.conta(e);return s.sessao(e)
            if e in s.us and s.us[e]['senha'] and s.us[e]['senha']==b.get('password'):return s.sessao(e)
            return 400,{'code':400,'error_code':'invalid_credentials','msg':'Invalid login credentials'}
        if cam.startswith('logout'):return 200,{}
        return 500,{'code':500,'msg':'pedido inesperado: '+cam}
# Tela de entrada: lê o passo que está na tela e faz o que ele pede
LOCK="""()=>{const l=document.querySelector('#lock');let e='';try{e=JSON.parse(localStorage.getItem('mbx-sess')).user.email}catch(x){}
 return {lock:!!l,ask:!!document.querySelector('#ask [type=submit]'),step:l?.dataset.step||'',msg:l?.querySelector('.lm')?.textContent||'',email:e}}"""
def tecla(a,s):
    for x in s:a.pg.click(f'#lock [data-pk="{x}"]',timeout=5000)
def poe_email(a,m):a.pg.fill('#lock form.em input[type=email]',m,timeout=5000);a.pg.click('#lock form.em [type=submit]',timeout=5000)
def entrar(a,d=1,troca=True,n=20,email=None,pin=None):
    """Entra na conta do dígito d (d@teste.com, PIN dddddd). Outro diário: troca=True confirma, None para na pergunta.
    Cada passo é feito uma vez só; se a tela não muda por n voltas, desiste e quem chamou confere o que ficou."""
    email=email or f'{d}@teste.com';pin=pin or str(d)*6;feitos=set();ant=None;parado=0
    while parado<n:
        try:
            e=a.pg.evaluate(LOCK)
            if e['ask']:
                if not troca or 'ask' in feitos:break
                feitos.add('ask');a.pg.click('#ask [type=submit]',timeout=5000);a.settle(300);continue
            if not e['lock'] and e['email']:break # sem sessão ainda: a página está recarregando na troca de conta
            t=(e['lock'],e['step'],e['msg']);parado=0 if t!=ant else parado+1;ant=t;p=e['step']
            if e['lock'] and p not in feitos:
                feitos.add(p)
                if p=='email':poe_email(a,email)
                elif p=='pin' and e['email']!=email:a.pg.click('#lock [data-lk="esqueci"]',timeout=5000)
                elif p=='conta' and not a.auth.sabe(email,pin):a.pg.click('#lock [data-lk="codigo"]',timeout=5000)
                else:tecla(a,{'codigo':CODIGO,'':str(d)*4,'antigo':str(d)*4}.get(p,pin))
            a.settle(300)
        except Exception as x:
            if not re.search('navigat|context was destroyed|detached',str(x)):raise
            a.pg.wait_for_load_state();parado+=1
    a.settle(700)
class App:
    fixo='u1'
    def __init__(s,br,url,vp,empty=False,touch=False):
        s.url=url;s.ctx=br.new_context(viewport=vp,has_touch=touch,locale='pt-BR',timezone_id='America/Sao_Paulo',service_workers='block');s.err=[];s.req=[];s.auth=Auth(s.fixo)
        s.pg=s.ctx.new_page();p=s.pg;p.on('pageerror',lambda e:s.err.append(str(e)[:300]));p.on('console',lambda m:s.err.append(m.text[:200]) if m.type=='error' and 'Failed to load' not in m.text else None)
        p.route('**/*',s.route);p.add_init_script(INIT);p.clock.install(time=NOW);p.clock.set_system_time(NOW)
        s.kv=[]
        if not empty:
            p.goto(url.replace('index.html','manifest.webmanifest'))
            p.evaluate('''async S=>{const db=await new Promise(ok=>{const r=indexedDB.open('diario-musical',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result)});
              const t=db.transaction('kv','readwrite');for(const k in S)t.objectStore('kv').put(S[k],k);await new Promise(r=>t.oncomplete=r);db.close()}''',SEED)
        p.goto(url);p.wait_for_selector('#lock')
    def route(s,r):
        u=r.request.url
        if u.startswith('http://localhost'):return r.continue_()
        s.req.append(r.request.method+' '+re.sub(r'it\d+_\d+','CB',u)[:200])
        h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'*','Access-Control-Allow-Headers':'*','Access-Control-Expose-Headers':'*'}
        if 'supabase.co' in u:
            if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=h)
            if '/rpc/htcs_por_email' in u:
                st,j=s.auth.passa(r.request);return r.fulfill(status=st,json=j,headers=h)
            if '/rpc/htcs_excluir_conta' in u:
                s.excluiu=getattr(s,'excluiu',0)+1;return r.fulfill(status=getattr(s,'excluir',204),body='',headers=h)
            if '/auth/' in u:
                if s.auth.fora:return r.abort('internetdisconnected')
                st,j=s.auth.responde(r.request);return r.fulfill(status=st,json=j,headers=h)
            if r.request.method=='POST':
                s.kv.append(r.request.post_data[:100000]);return r.fulfill(status=201,body='',headers=h)
            return r.fulfill(json=[],headers=h)
        if 'dzcdn' in u or 'weserv' in u:return r.fulfill(body=IMG,content_type='image/jpeg',headers=h)
        if 'itunes.apple' in u:
            cb=re.search('callback=([^&]+)',u)[1];return r.fulfill(body=cb+'('+json.dumps({'results':[{'trackId':11,'trackName':'Catálogo','artistName':'Fulana','collectionName':'Disco Cat','artworkUrl60':'https://is1-ssl.mzstatic.com/x/60x60bb.jpg','artworkUrl100':'https://is1-ssl.mzstatic.com/x/100x100bb.jpg','trackTimeMillis':123000}] if 'entity=song' in u else []})+')',content_type='text/javascript')
        if 'mzstatic' in u:return r.fulfill(body=IMG,content_type='image/jpeg',headers=h)
        if 'deezer' in u:
            cb=re.search('callback=([^&]+)',u)[1];return r.fulfill(body=cb+'({"data":[]})',content_type='text/javascript')
        return r.abort()
    def settle(s,ms=700):
        s.pg.clock.run_for(ms);s.pg.wait_for_timeout(120);s.pg.clock.run_for(100);s.pg.wait_for_timeout(60)
    def pin(s,d=1):entrar(s,d)
    def snap(s):return s.pg.evaluate(SNAP)
def c(sel):
    def f(a):
        a.pg.evaluate('q=>{const e=document.querySelector(q);if(!e)throw Error("sem "+q);e.click()}',sel);a.settle()
    return f
def fill(sel,v):
    def f(a):
        a.pg.evaluate('([q,v])=>{const e=document.querySelector(q);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}',[sel,v]);a.settle()
    return f
def choose(sel,v):
    def f(a):
        a.pg.evaluate('([q,v])=>{const e=document.querySelector(q);e.value=v;e.dispatchEvent(new Event("change",{bubbles:true}))}',[sel,v]);a.settle()
    return f
def scroll(y):
    def f(a):a.pg.evaluate('y=>{const b=document.querySelector("#main .sb.fill");b?b.scrollTop=y:scrollTo(0,y)}',y);a.settle()
    return f
def key(k):
    def f(a):a.pg.keyboard.press(k);a.settle()
    return f
def upload(sel,name,body,ty):
    def f(a):
        a.pg.set_input_files(sel,{'name':name,'mimeType':ty,'buffer':body});a.settle(1500);a.settle(1500)
    return f
def tab(t):return c(f'#bar .bm [data-tab="{t}"]')
SP=json.dumps([{'ts':'2024-05-05T10:00:00Z','master_metadata_track_name':f'Spot {i%4}','master_metadata_album_artist_name':'Importado','master_metadata_album_album_name':'Disco Imp','ms_played':100000+i} for i in range(1,30)]).encode()
STEPS=[('inicio',lambda a:a.settle()),
 ('musicas',tab('Músicas')),('mus-rola',scroll(300)),('mus-busca',fill('#sq','faixa 3')),('mus-limpa',fill('#sq','')),('mus-lista',c('[data-view=list]')),('ordem',choose('#sortby','az')),('mus-cards',c('[data-view=cards]')),
 ('albuns',tab('Álbuns')),('alb-lista',c('[data-view=list]')),('alb-cards',c('[data-view=cards]')),('album',c('#main [data-alb]')),('alb-estat',c('[data-tb=st]')),
 ('menu',c('.hero [data-menu]')),('menu-lista',c('#pop [data-act=lists]')),('menu-lista-ok',c('#pop [data-act=lto]')),('undo',c('[data-undol]')),
 ('menu2',c('.hero [data-menu]')),('capa',c('#pop [data-act=cover]')),('capa-busca',fill('#cq','banda')),('capa-ok',c('#pop [data-cu]')),
 ('menu3',c('.hero [data-menu]')),('banner',c('#pop [data-act=ban]')),('banner-aba',c('#bsh [data-bt="1"]')),('banner-item',c('#bsh .bk:nth-child(2)')),('banner-ok',c('#bsh [data-bsave]')),
 ('menu4',c('.hero [data-menu]')),('ren',c('#pop [data-act=ren]')),('ren-ok',lambda a:(a.pg.fill('#ask input','Nome Novo'),c('#ask [type=submit]')(a))),
 ('volta',c('#main [data-back]')),('artistas',tab('Artistas')),('artista',c('#main [data-art]')),('art-mus',c('[data-tb=sg]')),('art-est',c('[data-tb=st]')),('art-mus2',c('[data-tb=sg]')),('musica',c('#main .row [data-song]')),
 ('m-menu',c('.hero [data-menu]')),('agora',c('#pop [data-act=now]')),('agora-undo',c('[data-undo]')),('volta2',c('#main [data-back]')),
 ('buscar',tab('Buscar')),('busca',fill('#find-all','artista')),('busca-erro',fill('#find-all','bnada dois')),('busca-nada',fill('#find-all','qqqqq')),('limpa',c('[data-clr]')),
 ('listas',c('[data-hub=listas]')),('lista',c('[data-list=l1]')),('l-mus',c('[data-tb=lm]')),('l-art',c('[data-tb=lt]')),('l-ord',c('[data-lord]')),('l-ord-fim',c('#lsh [data-lx]')),('l-add',c('[data-ladd]')),('l-add-m',c('#lsh [data-lt=song]')),('l-add-q',fill('#lsq','faixa 7')),('l-add1',c('#lsh [data-lk]')),('l-fim',c('#lsh [data-lx]')),
 ('l-menu',c('.lb [data-menu]')),('l-edit',c('#pop [data-act=ledit]')),('l-zoom',fill('#lz','180')),('l-pick',c('#lsh [data-lp]')),('l-voltar',c('#lsh [data-lb]')),('l-esc',key('Escape')),('l-volta',c('#main [data-back]')),('l-nova',c('[data-lnew]')),('l-nova-ok',lambda a:(fill('#lsn','Outra')(a),c('[data-lsave]')(a))),
 ('casa',c('.bq [data-tab]')),('buscar2',tab('Buscar')),('dia',c('[data-hub=dia]')),('dia-volta',c('#main [data-back]')),('add',c('[data-hub=add]')),
 ('add-mao',lambda a:(a.pg.fill('#add [name=tr]','Manual'),a.pg.fill('#add [name=ar]','Pessoa'),a.pg.fill('#add [name=dur]','3:45'),c('#add .go')(a))),
 ('add-busca',lambda a:(a.pg.select_option('#find [name=kind]','song'),a.pg.fill('#find [name=q]','cat'),c('#find .go')(a),a.settle(4000),a.settle(4000),a.settle(3000))),('add-ouvi',c('[data-pick]')),('add-volta',c('#main [data-back]')),
 ('estat',c('[data-hub="Estatísticas"]')),('est-plays',c('[data-gm=p]')),('est-rola',scroll(500)),('est-ano',c('[data-rmode=ano]')),('est-ant',c('[data-rstep="1"]')),('est-mes',c('[data-rmode=mes]')),('est-livre',c('[data-rmode=livre]')),('est-7',c('[data-rp="7d"]')),('est-tudo',c('[data-rmode=tudo]')),('est-nodur',lambda a:a.pg.evaluate('()=>{const d=document.querySelector("[data-sec=nodur]");if(d)d.open=true}') or a.settle()),
 ('est-volta',c('.hbk')),('opcoes',c('[data-hub="Opções"]')),('op-imp',c('[data-sec=oimp] summary')),('op-bak',c('[data-sec=obak] summary')),('op-sync',c('[data-sec=osyn] summary')),('op-capas',c('[data-opt=capas]')),('op-fotos',c('[data-opt=fotos]')),('sem-mus',tab('Músicas')),('sem-art',tab('Artistas')),('sem-hero',c('#main [data-art]')),
 ('casa2',tab('Buscar')),('op2',c('[data-hub="Opções"]')),('op-c2',c('[data-opt=capas]')),('importar',upload('#files','Streaming_History_Audio_2024.json',SP,'application/json')),('bloq',c('[data-lock]')),]
STORE='''async()=>{const op=n=>new Promise(ok=>{const r=indexedDB.open(n);r.onsuccess=()=>ok(r.result)});const db=await op('diario-musical');const s=db.transaction('kv').objectStore('kv'),o={};
 for(const k of ['plays','covers','cfg','lists','lib','deleted','ban','genre','cvx','len','lest'])o[k]=await new Promise(r=>{const q=s.get(k);q.onsuccess=()=>r(q.result)});db.close();
 if((await indexedDB.databases()).some(d=>d.name==='htcs-plays')){const d=await op('htcs-plays'),l=await new Promise(r=>{const q=d.transaction('b').objectStore('b').getAll();q.onsuccess=()=>r(q.result)});o.plays=Object.assign({},...l.map(x=>x.d));d.close()}return o}'''
def norm(x):
    j=json.dumps(x,sort_keys=True,ensure_ascii=False);return j
def dif(A,B):
    out=[]
    if len(A)!=len(B):return [f'nº de elementos {len(A)} x {len(B)}']
    for a,b in zip(A,B):
        if a['path']!=b['path'] or a.get('t')!=b.get('t'):out.append(f"nó {a['path']} {a.get('t')!r} x {b['path']} {b.get('t')!r}");continue
        if a['a']!=b['a']:out.append(f"atributos {a['path']}: "+str([(k,a['a'].get(k),b['a'].get(k)) for k in {*a['a'],*b['a']} if a['a'].get(k)!=b['a'].get(k)])[:300])
        for q in ('s','::before','::after','::placeholder','::first-letter'):
            x,y=a.get(q) or {},b.get(q) or {}
            d=[(k,x.get(k),y.get(k)) for k in sorted({*x,*y}) if x.get(k)!=y.get(k)]
            if d:out.append(f"{a['path']} {q if q!='s' else ''} {d[:6]}")
    return out
import os
BASE=os.environ.get('BASE','o')
CO=set(json.load(open('co.json'))) if os.path.exists('co.json') else set()
def run(new,vp,steps=None,shots=None,only=None):
    tot=0;n=0
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=ARGS+['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        A=App(br,srv(BASE),vp);B=App(br,srv(new),vp)
        def cmp(name):
            nonlocal tot,n
            CO.update(A.pg.evaluate(COJS))
            for t in range(6):
                d=[] if A.pg.evaluate(HASH)==B.pg.evaluate(HASH) else dif(A.snap(),B.snap())
                if not d:break
                A.settle(400);B.settle(400)
            n+=1
            if d:tot+=len(d);print('  DIF',name,len(d));[print('     ',x[:420]) for x in d[:5]]
            if shots:
                for k,a in (('a',A),('b',B)):a.pg.screenshot(path=f'{shots}/{name}-{k}.png')
        cmp('codigo');A.pin();B.pin()
        for name,f in STEPS:
            try:f(A)
            except Exception as e:print('  passo falhou no ORIGINAL',name,str(e)[:160])
            try:f(B)
            except Exception as e:print('  passo falhou no NOVO',name,str(e)[:160])
            cmp(name)
        sa,sb=A.pg.evaluate(STORE),B.pg.evaluate(STORE)
        for k in sa:
            if norm(sa[k])!=norm(sb[k]):print('  DIF armazenamento',k);tot+=1
        ea,eb=[a.pg.evaluate('__ev') for a in(A,B)]
        def grp(l):
            g={}
            for x in l:
                k=' '.join(x.split(' ')[:3]);g.setdefault(k,[]).append(x)
            return g
        ga,gb=grp(ea),grp(eb)
        for k in {*ga,*gb}:
            if ga.get(k)!=gb.get(k):print('  ordem de eventos',k,'\n    ','\n     '.join(ga.get(k,[])),'\n   x','\n     '.join(gb.get(k,[])))
        print('erros original',A.err[:5]);print('erros novo',B.err[:5]);print(f'{vp} telas {n} diferenças {tot} | plays {len(sa["plays"])} x {len(sb["plays"])} | pedidos de rede {len(A.req)} x {len(B.req)}')
        json.dump(sorted(CO),open('co.json','w'));br.close()
    return tot
if __name__=='__main__':
    w,h=map(int,sys.argv[2].split('x'));run(sys.argv[1],{'width':w,'height':h},shots=sys.argv[3] if len(sys.argv)>3 else None)
