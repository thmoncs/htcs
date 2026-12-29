# O app só aparece pronto: nada de números antigos primeiro e certos depois, nem no aparelho que já tem o diário, nem na aba anônima
import syncbug as s,harness as h,base64,gzip,io,json,struct,time
from PIL import Image
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
# a cada mudança anota: a entrada cobre a tela? que número de plays está escrito no Início? em que formato está a barra?
OLHO='''(()=>{const L=window.__vi=[];let u='';const f=()=>{const l=document.querySelector('#lock');if(l&&getComputedStyle(l).backgroundColor!=='rgba(0, 0, 0, 0)')return;
 const p=[...document.querySelectorAll('body *')].find(e=>e.children.length===0&&e.textContent==='Plays')?.parentElement?.querySelector('b')?.textContent||'',x=JSON.stringify([p,!!document.querySelector('#bar.sm')]);if(x!==u){u=x;L.push([p,!!document.querySelector('#bar.sm')])}};
 new MutationObserver(f).observe(document,{childList:true,subtree:true,attributes:true,characterData:true})})()'''
def vi(a): # a 1ª anotação vazia é a página em branco, antes de a entrada existir
    v=a.pg.evaluate("()=>window.__vi");return v[1:] if v and v[0]==['',False] else v
T0=1.7e12
def linha(i,t):return [[T0+i*1000,'A',f'B{i}','D',200000,'s'],False,t]
def nuvem(n,novos,pacote=False):
    v=s.Srv(n);pull=max(x[2] for x in v.rows.values());data={'plays':{k[1]:x[0] for k,x in v.rows.items()}}
    z=base64.b64encode(gzip.compress(json.dumps({'data':data,'old':{}}).encode())).decode()
    for i in range(novos):v.rows[('plays',f'n|{i}')]=linha(9000+i,f'2026-12-20T00:00:0{i}.000000Z')
    p=lambda k,x:v.rows.__setitem__(k,[x,False,'2026-12-10T00:00:00Z']);p(('snap','meta'),{'slot':'a','n':1,'len':len(z),'pull':pull});p(('snap','a0'),z)
    if pacote: # a prévia do globo, com um número velho
        b=io.BytesIO();Image.new('RGB',(2048,32)).save(b,'JPEG');p(('mz','pack'),{'ver':1,'lin':'abc','rev':1,'n0':16,'c':3,'items':[['Tempo','1D'],['Plays','777']],'img':base64.b64encode(b.getvalue()).decode(),'tab':base64.b64encode(struct.pack('<9I',5,1,1,6,2,2,7,3,3)).decode()})
    return v
def abre(a,n=60):
    for _ in range(n):
        if not a.pg.query_selector('#lock'):return True
        a.settle(200)
    return False
class Lenta(s.A): # a nuvem demora (em tempo de verdade) ou nunca responde
    presa=False;fila=[]
    def route(self,r):
        if self.presa and 'rest/v1/kv' in r.request.url and r.request.method=='GET':self.fila.append(r);return
        return super().route(r)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS+['--use-gl=swiftshader','--enable-unsafe-swiftshader']);h.INIT+=';'+OLHO;U=h.srv(h.PASTA);VP={'width':390,'height':844}
    s.A.sv=nuvem(300,5,True);a=Lenta(br,U,VP,empty=True);a.pin();r=abre(a);a.settle(4000);v=vi(a)
    ok('aba anônima: abre',r and bool(v),v);ok('aba anônima: o primeiro número já é o certo e não muda',{x[0] for x in v}=={'305'},v);ok('aba anônima: a barra já nasce certa',not any(x[1] for x in v),v);ok('sem erros',not a.err,a.err[:3])
    a.settle(25000) # o diário vai para o aparelho
    def volta():a.pg.reload();a.pg.wait_for_selector('#lock');a.settle(200)
    s.A.sv.rows[('plays','n|z')]=linha(9900,'2026-12-27T00:00:00.000000Z')
    volta();a.pin();r=abre(a);a.settle(4000);v=vi(a);ok('aparelho que já tem o diário: abre com o que chegou enquanto estava fechado',r and {x[0] for x in v}=={'306'},v)
    volta();a.presa=True;t=a.pg.evaluate('Date.now()');h.entrar(a,1);r=abre(a);d=a.pg.evaluate('Date.now()')-t;v=vi(a);ok('nuvem que não responde: abre mesmo assim, em poucos segundos',r and v[-1][0]=='306' and d<15000,(v,d));a.presa=False;[x.abort() for x in a.fila]
    volta();a.ctx.set_offline(True);t=a.pg.evaluate('Date.now()');h.entrar(a,1);r=abre(a);v=vi(a);ok('sem internet: abre com o que está aqui',r and v and v[-1][0]=='306',v);a.ctx.set_offline(False)
    ok('sem erros na página',not [x for x in a.err if 'fetch' not in x and 'ERR_' not in x],a.err[:4]);br.close()
