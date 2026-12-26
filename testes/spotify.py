# Spotify: a mesma música mais de uma vez no mesmo minuto conta todas as vezes, e importar de novo não duplica
import harness as h,sys,itertools
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
def e(s,tr='Som',m='10:00',ms=9000):return {'ts':f'2024-05-05T{m}:{s:02}Z','master_metadata_track_name':tr,'master_metadata_album_artist_name':'Fulana','master_metadata_album_album_name':'Disco','ms_played':ms}
def b(tr='Som',m='10:00',ms=9000):return {'endTime':f'2024-05-05 {m}','trackName':tr,'artistName':'Fulana','msPlayed':ms}
MIN=1714903200000//60000;K=f's|{MIN}|fulana|som';T=MIN*60000
def play(s):return [T+s*1000,'Fulana','Som','Disco',9000,'s']
JS="""async([plays,deleted,lotes])=>{const {S}=await import('/js/state.js'),P=await import('/js/plays.js'),L=await import('/js/library.js'),I=await import('/js/import.js');
 P.setPlays(plays);S.deleted=deleted;L.rebuild();const n=[],m=[];
 for(const l of lotes){const a=Object.keys(S.plays).length;await I.importFiles(l.map((x,i)=>new File([typeof x==='string'?x:JSON.stringify(x)],'Streaming_History_Audio_'+i+'.json')));n.push(Object.keys(S.plays).length-a);m.push(document.querySelector('#msg').textContent)}
 return {n,m,k:Object.keys(S.plays).sort(),t:Object.values(S.plays).map(p=>(p[0]-%d)/1000).sort((a,b)=>a-b),p:S.plays,pend:P.pend.size}}"""%T
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);a=h.App(br,h.srv(h.PASTA),{'width':390,'height':844},empty=True);a.pin()
    def imp(*lotes,plays={},deleted={}):return a.pg.evaluate(JS,[plays,deleted,lotes])
    tres=[e(5),e(20),e(50)]
    r=imp([tres],[tres]);ok('3 plays no mesmo minuto contam 3, e importar de novo soma 0',r['n']==[3,0] and r['t']==[5,20,50],r)
    ok('o 1º play fica com a chave de sempre',r['p'].get(K,[0])[0]==T+5000 and all(k.startswith('s|') and r['p'][k][5]=='s' for k in r['k']),r['k'])
    ks=[imp([list(o)])['k'] for o in itertools.permutations(tres)]+[imp([[x] for x in o])['k'] for o in itertools.permutations(tres)]
    ok('a ordem dos registros e dos arquivos não muda as chaves',len(ks[0])==3 and all(k==ks[0] for k in ks),ks)
    for s in (5,20,50):
        r=imp([tres],[tres],plays={K:play(s)});ok(f'diário da versão antiga (play do segundo {s}): só entram os que faltavam',r['n']==[2,0] and r['t']==[5,20,50] and r['p'][K][0]==T+s*1000,r)
    r=imp([[e(5),e(20)],[e(20),e(50)]]);ok('mesmo play em dois arquivos conta uma vez',r['n']==[3],r)
    r=imp([[e(20),e(50)]],[[e(5),e(20)]],[tres]);ok('em importações separadas também',r['n']==[2,1,0] and r['t']==[5,20,50],r)
    bas=[b(),b(ms=8000)]
    r=imp([bas],[tres],[bas],[tres]);ok('básico e depois completo não duplica',r['n']==[1,2,0,0],r)
    r=imp([tres],[bas],[tres]);ok('completo e depois básico não duplica',r['n']==[3,0,0],r)
    x=[imp([bas,tres]),imp([tres,bas])];ok('os dois juntos, em qualquer ordem, dão o mesmo',all(r['n']==[3] for r in x) and x[0]['k']==x[1]['k'],x)
    r=imp([tres],[bas],deleted={K:1});ok('apagado não volta, nem as repetições dele',r['n']==[0,0],r)
    r=imp([tres]);rep=[k for k in r['k'] if k!=K]
    if rep:
        q=dict(r['p']);q.pop(rep[0]);r2=imp([tres],[bas],plays=q,deleted={rep[0]:1});ok('repetição apagada não volta',r2['n']==[0,0],r2)
        q=dict(r['p']);q.pop(K);r2=imp([tres],[bas],plays=q,deleted={K:1});ok('1º apagado não volta, e as repetições ficam',r2['n']==[0,0] and len(r2['k'])==2,r2)
    else:ok('repetição apagada não volta',False,'nem entrou')
    r=imp([[e(5,'#41'),e(20,'#41'),e(5),e(5,m='10:01')]]);ok('outras músicas e outros minutos seguem separados',r['n']==[4],r)
    r=imp([tres,'[{"ts":']);ok('arquivo ruim: nada entra',r['n']==[0] and not r['pend'] and 'Erro na importação' in r['m'][0],r)
    man={f'm|{i}':[T+i*3600000,'Fulana','Som','Disco',9000,'m'] for i in (1,2,3)}
    r=imp([[e(5),e(20)]],[[e(5),e(20)]],plays=man);ok('manuais trocados um por um: 3 manuais e 2 importados deixam 1 manual',sum(k[0]=='m' for k in r['k'])==1 and len(r['k'])==3,r)
    # markLib: a senha sai das 40 primeiras chaves; as repetições não podem entrar nela
    a.pg.evaluate("""()=>{window.__h=[];const d=crypto.subtle.digest.bind(crypto.subtle);crypto.subtle.digest=(n,x)=>{__h.push(new TextDecoder().decode(x));return d(n,x)}}""")
    mk="async()=>{const {S}=await import('/js/state.js');S.cfg.jo1=0;S.lib={lx:['Fulana','Som','','',1,'']};document.querySelector('#lock')?.remove();__h.length=0;await (await import('/js/import.js')).markLib();return [__h.find(x=>x.startsWith('s|')),Object.keys(S.plays).length]}"
    um=[e(5,m=f'10:{i:02}') for i in range(45)];imp([um]);v1=a.pg.evaluate(mk);imp([um+[e(s,m=f'10:{i:02}') for i in range(45) for s in (20,50)]]);v2=a.pg.evaluate(mk)
    ok('a chave da biblioteca não muda com as repetições',v1[0] and v1[0]==v2[0] and v2[1]==135,(v1[1],v2[1],v1[0]==v2[0]))
    ok('sem erros na página',not [x for x in a.err if 'JSON' not in x],a.err[:5]);br.close()
sys.exit(bool(BAD))
