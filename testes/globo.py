# o globo que foi salvo incompleto na nuvem se completa sozinho, e a versão boa substitui a ruim. Com FOTO=nome, guarda imagens da Ásia
import harness as h,syncbug as s,base64,struct,io,os,random,sys,json,gzip
from PIL import Image,ImageDraw
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):print('OK   ' if c else 'FALHA',n,'' if c else x,flush=True);c or BAD.append(n)
N=5000;VP={'width':390,'height':760}
KN='Caetano Veloso|Gilberto Gil|Gal Costa|Maria Bethânia|Chico Buarque|Milton Nascimento|Djavan|Tim Maia|Frank Ocean|Harry Styles|Kanye West|Beyoncé|Miley Cyrus|Kendrick Lamar|Taylor Swift|Björk'.split('|')
def cap(i):
    r=random.Random(i);m=Image.new('RGB',(56,56),tuple(r.randint(60,255) for _ in '123'));ImageDraw.Draw(m).ellipse((10,10,46,46),fill=tuple(r.randint(0,255) for _ in '123'));b=io.BytesIO();m.save(b,'JPEG');return b.getvalue()
CAP=[cap(i) for i in range(64)]
def nuvem():
    v=s.Srv(0)
    for i in range(N):
        a=KN[i%len(KN)];t=f'T00:{i//60%60:02d}:{i%60:02d}.{i:06d}Z';v.rows['plays',f's|{i}|x']=[[1.7e12+i*1000,a,f'F{i}',f'Disco {i}',200000,'s'],False,'2026-12-01'+t]
        v.rows['covers',f'{a.lower()}|disco {i}']=[f'https://e-cdns-images.dzcdn.net/images/cover/{i:032x}/1000x1000-000000-80-0-0.jpg',False,'2026-12-02'+t]
    return v
def nomapa(v): # quantos álbuns com capa o pacote guardado tem no mapa
    p=v.rows.get(('mz','pack'));b=base64.b64decode(p[0]['tab']) if p else b'';return sum(x>0 for x in struct.unpack(f'<{len(b)//4}I',b)[::3])
class App(s.A):
    lim=None;n=0 # lim: só as primeiras capas chegam (o app foi fechado no meio do download)
    def route(self,r):
        if 'dzcdn' not in r.request.url:return super().route(r)
        self.n+=1
        if self.lim is None or self.n<=self.lim:return r.fulfill(body=CAP[self.n%64],content_type='image/jpeg',headers={'Access-Control-Allow-Origin':'*'})
        return r.abort()
def asia(a):
    a.pg.evaluate("""()=>{const e=document.querySelector('#mz'),p=(t,x)=>e.dispatchEvent(new PointerEvent(t,{pointerId:9,clientX:x,clientY:330,bubbles:true}));
     for(let k=0;k<1;k++){p('pointerdown',330);for(let x=330;x>=60;x-=10)p('pointermove',x);p('pointermove',60);p('pointerup',60)}
     for(let i=0;i<6;i++)e.dispatchEvent(new WheelEvent('wheel',{deltaY:-35,clientX:195,clientY:330,bubbles:true,cancelable:true}))}""");a.settle(2500)
def foto(a,n):
    if os.environ.get('FOTO'):a.pg.screenshot(path=os.environ['FOTO']+n+'.png',timeout=120000)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS+['--use-gl=swiftshader','--enable-unsafe-swiftshader']);U=h.srv(h.PASTA);App.sv=V=nuvem()
    def abre(lim=None):
        App.lim=lim;a=App(br,U,VP,empty=True);a.pin();a.settle(1500);return a
    def espera(a,f,n=30):
        for _ in range(n):
            if f():return True
            a.settle(4000)
        return f()
    a=abre(2200);espera(a,lambda:nomapa(V));ruim=nomapa(V);ok('preparo: o globo foi salvo pela metade',0<ruim<N*.6,ruim);a.ctx.close()
    a=abre(0);asia(a);foto(a,'-sem-internet-para-capas');a.ctx.close()
    a=abre();asia(a);espera(a,lambda:nomapa(V)>N*.9);foto(a,'-completo');bom=nomapa(V);ok('o globo se completa com o app aberto e de perto, e a versão boa vai para a nuvem',bom>N*.9,(ruim,bom));ok('sem erros',not a.err,a.err[:3]);a.ctx.close()
    # folhas que o índice cita e a nuvem não tem (o app foi fechado no meio do envio): são refeitas
    folhas=lambda:{k for k in V.rows if k[0]=='mz' and '-' in k[1]};todas=folhas();some=sorted(todas)[1:5];[V.rows.pop(k) for k in some]
    a=abre();a.settle(8000)
    for x in range(8): # passeia de perto pela Terra toda: é aí que as folhas são pedidas
        a.pg.evaluate("z=>{const e=document.querySelector('#mz'),p=(t,x)=>e.dispatchEvent(new PointerEvent(t,{pointerId:9,clientX:x,clientY:330,bubbles:true}));if(z)for(let i=0;i<9;i++)e.dispatchEvent(new WheelEvent('wheel',{deltaY:-35,clientX:195,clientY:330,bubbles:true,cancelable:true}));p('pointerdown',330);for(let x=330;x>=30;x-=10)p('pointermove',x);p('pointerup',30)}",x==0);a.settle(3000)
    espera(a,lambda:len(folhas())>=len(todas) and nomapa(V)>N*.9,20)
    ix=json.loads(gzip.decompress(base64.b64decode(V.rows['mz','ix'][0]['z'])));lin=V.rows['mz','ix'][0]['lin'];orfas=sum(1 for n,x in enumerate(ix) if x and ('mz',f'{lin}-{n>>8}') not in V.rows)
    ok('folhas perdidas na nuvem são refeitas',len(some)==4 and not orfas and sum(map(bool,ix))>N*.9,(len(todas),len(folhas()),orfas,sum(map(bool,ix))));ok('sem erros no reparo',not a.err,a.err[:3]);a.ctx.close();bom=nomapa(V)
    a=abre();asia(a);foto(a,'-reaberto');a.settle(4000);ok('ao reabrir já vem completo',nomapa(V)==bom,nomapa(V));a.ctx.close();br.close()
sys.exit(bool(BAD))
