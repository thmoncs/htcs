# defeitos achados na auditoria: cada conferência falha no código de antes e passa no de agora
import syncbug as s,harness as h,json,re,sys
from urllib.parse import unquote
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
HD={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'*'}
class A(s.A):
    prende='';antes=None;deezer=None
    def route(self,r):
        q=r.request;u=q.url
        if 'rest/v1/kv' in u and q.method=='POST' and self.prende and self.prende in (q.post_data or ''):self.preso=r;self.prende='';return
        if 'rest/v1/kv' in u and q.method=='DELETE':self.apagou.append(unquote(u));return r.fulfill(status=204,body='',headers=HD)
        if 'rest/v1/kv' in u and q.method=='GET' and self.antes:self.antes(q)
        if 'updated_at=lte.' in u: # a nuvem de mentira só sabe o "a partir de": tira o que passa do "até"
            ate=unquote(re.search(r'updated_at=lte\.([^&]+)',u)[1]);V=self.sv;todas=V.rows;V.rows={k:v for k,v in todas.items() if v[2]<=ate}
            try:return super().route(r)
            finally:V.rows=todas
        if 'api.deezer' in u and self.deezer:return r.fulfill(body=re.search('callback=([^&]+)',u)[1]+'('+json.dumps({'data':self.deezer})+')',content_type='text/javascript')
        return super().route(r)
def ev(a,b,x=None):return a.pg.evaluate("async x=>{const S=(await import('/js/state.js')).S,P=await import('/js/plays.js'),Y=await import('/js/sync.js'),L=await import('/js/library.js');"+b+"}",x)
def novo(n=0,empty=False,pin=True):
    A.sv=s.Srv(n);A.apagou=[];a=A(br,U,{'width':390,'height':844},empty=empty)
    if pin:a.pin();[a.settle(2000) for _ in range(3)]
    return a
def espera(a,f,n=60):
    for _ in range(n):
        if f():return True
        a.settle(300)
    return False
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS+['--use-gl=swiftshader','--enable-unsafe-swiftshader']);U=h.srv(h.PASTA)
    # 1) play desfeito com o envio no caminho
    a=novo();a.prende='m|77';ev(a,"P.putPlay('m|77',[1.79e12,'A','Desfeito','D',1,'m']);L.rebuild();Y.save('plays')")
    espera(a,lambda:not a.prende);ev(a,"P.delPlay('m|77');L.rebuild();Y.save('plays')");r=a.preso;a.preso=None;A.route(a,r)
    for _ in range(4):a.settle(16000)
    v=a.sv.rows.get(('plays','m|77'));ok('play desfeito durante o envio não volta',v and v[1] and not ev(a,"return 'm|77' in S.plays") and 'm|77' not in a.pg.evaluate(h.STORE)['plays'] and not ev(a,"return P.pend.size"),v)
    # 1b) o servidor gravou, mas a resposta se perdeu
    a.prende='m|78';ev(a,"P.putPlay('m|78',[1.79e12,'A','Perdido','D',1,'m']);L.rebuild();Y.save('plays')")
    espera(a,lambda:not a.prende);ev(a,"P.delPlay('m|78');L.rebuild();Y.save('plays')");a.sv.rows['plays','m|78']=[[1.79e12,'A','Perdido','D',1,'m'],False,'2026-12-26T00:00:01.000000Z'];a.preso.abort()
    for _ in range(5):a.settle(16000)
    ok('nem quando a resposta do envio se perde',a.sv.rows['plays','m|78'][1] and not ev(a,"return 'm|78' in S.plays"),a.sv.rows['plays','m|78'])
    # 3) importação que quebra no meio
    E="await P.flushPlays();return JSON.stringify([S.plays,S.lib,S.tid,S.deleted,S.scm,S.covers,S.genre,S.car,[...P.pend]])"
    lib=json.dumps([{'Title':'Nova','Artist':'Fulana','Album':'Z','Track Identifier':5,'Audio Matched Track Identifier':9}])
    ev(a,"P.putPlay('m|79',[1.79e12,'A','Pendente','D',1,'m']);L.rebuild();await P.flushPlays()");a.sv.fail=lambda q:True
    I="const I=await import('/js/import.js');await I.importFiles(x.map(([n,t])=>new File([t],n)));return document.querySelector('#msg').textContent"
    for nome,l in (('registro estranho no fim',[['Streaming_History_Audio_1.json',h.SP.decode()[:-1]+',{"msPlayed":5,"trackName":"T","artistName":"A"}]']]),
                   ('arquivo cortado',[['Streaming_History_Audio_1.json',h.SP.decode()],['Streaming_History_Audio_2.json','[{"ts":']]),
                   ('biblioteca trocada e arquivo ruim depois',[['Apple Music Library Tracks.json',lib],['ja-ouvi.json','{']])):
        x=ev(a,E);m=ev(a,I,l);y=ev(a,E);ok('importação com erro não muda nada: '+nome,x==y and 'Erro na importação' in m and json.loads(x)[0]==a.pg.evaluate(h.STORE)['plays'],(m,len(x),len(y)))
    m=ev(a,I,[['Streaming_History_Audio_1.json',h.SP.decode()]]);ok('importação certa entra inteira','4 plays novos' in m,m)
    csvs=[['play-history.csv','play_time,track_title,track_url\n2024-01-01 10:00:00 UTC,Som,https://soundcloud.com/fulano/som\n'],['tracks.csv','url,title,published_at,duration,genre\nhttps://soundcloud.com/eu/minha,Minha,2023-01-01 10:00:00 +0000,1000,funk\n'],['user.csv','username,permalink\nEu,eu\n'],
          ['CarPlay and Android Auto History.csv','Event Date Time,Event ID,Play Duration\n2024-01-01T10:00:00Z,ev9,5\n'],
          ['Apple Music - Play History Daily Tracks.csv','Date Played,Track Description,Play Count,Play Duration Milliseconds,Hours,Track Identifier\n20240102,Fulana - Nova,2,200000,10,5\n'],['Apple Music Library Tracks.json',lib]]
    m=ev(a,"setTimeout(()=>0);"+I,csvs);z=json.loads(ev(a,E));ok('SoundCloud, Apple e carro continuam entrando','4 plays novos' in m and 'ev9' in z[7] and z[2].get('fulana|nova')=='5' and len(z[1])==1 and 'Funk' in z[6].values(),m)
    a.sv.fail=None
    # 4) data do backup só quando salva
    CS="Object.defineProperty(navigator,'maxTouchPoints',{value:5,configurable:true});navigator.canShare=()=>true;"
    def bk(js):
        ev(a,CS+"localStorage.removeItem('htcs-bk');navigator.share=async()=>{"+js+"};(await import('/js/backup.js')).exportBackup()");espera(a,lambda:a.pg.evaluate("/Backup conferido|Ainda não|Não consegui/.test(document.querySelector('#msg').textContent)"),40);a.settle(300)
        return a.pg.evaluate("[+localStorage.getItem('htcs-bk')||0,!!document.querySelector('[data-savebk]')]")
    a.sv.fail=lambda q:'eq.bk' in q.url or '"bk"' in (q.post_data or '')
    x=bk("throw new DOMException('x','AbortError')");ok('fechar o menu de salvar não conta como backup',x[0]==0 and x[1],x)
    x=bk("throw new DOMException('x','NotAllowedError')");y=x[0]==0 and x[1];ev(a,"navigator.share=async()=>{};document.querySelector('[data-savebk]').click()");a.settle(300);ok('novo toque pedido: a data só entra ao salvar',y and a.pg.evaluate("+localStorage.getItem('htcs-bk')")>0,x)
    x=bk("");ok('salvo: a data entra',x[0]>0,x);a.sv.fail=None
    # 5) duração de outra música
    def dur(tr,achados):
        espera(a,lambda:not ev(a,"return (await import('/js/durations.js')).durBusy"),900);a.deezer=[{'title':t,'duration':d,'artist':{'name':'Cantora'}} for t,d in achados]
        return ev(a,"for(const k in S.plays)P.delPlay(k);S.len={};S.lest={};P.putPlay('m|80',[1.7e12,'Cantora',x,'D',0,'m']);L.rebuild();(await import('/js/durations.js')).autoDurations();return 0",tr) or espera(a,lambda:ev(a,"return !(await import('/js/durations.js')).durBusy"),200) and ev(a,"return Object.values(S.len)[0]||0")
    x=dur('Go',[('Goodbye Forever',99)]);ok('"Goodbye Forever" não é "Go"',x!=99000,x)
    x=dur('Go',[('Goodbye Forever',99),('Go (Deluxe)',50)]);ok('"Go (Deluxe)" é "Go"',x==50000,x)
    x=dur('Doces Sonhos',[('Doces Sonhos (São Feitos Disto)',60)]);ok('complemento entre parênteses é a mesma música',x==60000,x)
    a.ctx.close()
    # 2) outro aparelho grava enquanto este baixa tudo pela primeira vez
    for nome,quantas,volta in (('uma linha',1,'1'),('muitas linhas',1500,'2')):
        a=novo(5500,empty=True,pin=False);feito=[]
        def antes(q,feito=feito,V=a.sv,quantas=quantas):
            g=q.headers.get('range','')
            if feito or 'not.in' not in q.url or not re.match(r'[1-9]\d*-',g):return
            feito.append(g)
            for i in range(quantas):V.c+=1;V.rows['plays',f's|{i}|a|b{i}'][2]=f'2026-12-26T00:00:00.{V.c:06d}Z';V.rows['plays',f's|{i}|a|b{i}'][0]=[1.7e12+i*1000,'A',f'Mudou{i}','D',200000,'s']
        a.antes=antes;a.pin();[a.settle(3000) for _ in range(5)]
        n,m=ev(a,"return [Object.keys(S.plays).length,Object.values(S.plays).filter(p=>/^Mudou/.test(p[2])).length]");ok(f'primeiro download com outro aparelho gravando ({nome}): nada falta',feito and n==5500 and m==quantas,(feito,n,m));a.ctx.close()
    # mexe no meio da leitura em paralelo, com pedaços velhos e novos misturados
    a=novo(5500,empty=True,pin=False);c=[0]
    def antes(q,V=a.sv):
        if 'not.in' in q.url:
            c[0]+=1
            if c[0]<=7:
                k='plays',f's|{c[0]*3}|a|b{c[0]*3}';V.c+=1;V.rows[k][2]=f'2026-12-26T00:00:00.{V.c:06d}Z'
    a.antes=antes;a.pin();[a.settle(3000) for _ in range(5)];n=ev(a,"return Object.keys(S.plays).length");ok('gravações espalhadas durante o download: nada falta',n==5500,n);a.ctx.close()
    a=novo(5500,empty=True);ok('sem ninguém gravando: baixa tudo',ev(a,"return Object.keys(S.plays).length")==5500);a.ctx.close()
    # 6) miniaturas da família antiga. n negativo: este aparelho tem bem mais miniaturas que a nuvem, então começa uma família nova
    a=novo(pin=False);V=a.sv
    for k in ('ix','pack','packi','velha1-0','velha1-1'):V.rows['mz',k]=[{'lin':'velha1','rev':3,'n':-1000,'z':''} if k=='ix' else {'c':0},False,'2026-01-01T00:00:00Z']
    a.pin();h.tab('Início')(a);espera(a,lambda:a.apagou,150);x=[u.split('?')[1] for u in a.apagou];lin=(V.rows['mz','ix'][0] or {}).get('lin')
    ok('miniaturas antigas saem da nuvem, e só elas',x==['store=eq.mz&k=like.velha1-*'] and lin!='velha1',(x,lin));print('erros:',a.err[:5]);br.close()
sys.exit(bool(BAD))
