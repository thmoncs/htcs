# Se está na biblioteca, foi ouvida: música da biblioteca sem play conta 1, sem data, uma vez só, e só depois de receber a nuvem
import harness as h,sys,json
from playwright.sync_api import sync_playwright
BAD=[];h.SEED={**h.SEED,'deleted':{}}
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
LB='''async()=>{const {S}=await import('/js/state.js');return Object.fromEntries(Object.entries(S.plays).filter(([k])=>k.startsWith('lb|')))}'''
N='async()=>Object.keys((await import("/js/state.js")).S.plays).length'
IMP='''async fs=>{const {importFiles}=await import('/js/import.js');await importFiles(fs.map(([n,x])=>new File([JSON.stringify(x)],n)));return document.querySelector('#msg').textContent}'''
def lib(*l):return ['Apple Music Library Tracks.json',[{'Title':t,'Artist':a,'Album':'Disco','Track Identifier':i,'Track Duration':200000} for i,(a,t) in enumerate(l,1)]]
def sp(a,t,m):return {'ts':f'2024-05-05T10:{m:02}:00Z','master_metadata_track_name':t,'master_metadata_album_artist_name':a,'master_metadata_album_album_name':'Disco','ms_played':90000}
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA)
    a=h.App(br,U,{'width':390,'height':844});tot=len(h.SEED['plays'])
    ok('antes de entrar, nada muda',a.pg.evaluate(N)==tot);a.pin();a.settle(3000);a.settle(3000);v=a.pg.evaluate(LB)
    ok('diário antigo: as 6 da biblioteca sem play passam a contar 1, sem data',len(v)==6 and all(p[0]==1 and p[5]=='x' and p[4]==210000 for p in v.values()),v)
    ok('os outros plays ficam como estavam',a.pg.evaluate(N)==tot+6,a.pg.evaluate(N))
    a.pg.evaluate('async()=>{const {sync}=await import("/js/sync.js");await sync();await sync()}');a.settle(2000);ok('sincronizar de novo não soma mais',a.pg.evaluate(N)==tot+6)
    ok('vão para a nuvem',sum(b.count('"k":"lb|') for b in a.kv)>=6)
    ok('sem erros na página',not a.err,a.err[:5]);a.ctx.close()
    a=h.App(br,U,{'width':390,'height':844},empty=True);a.pin();a.settle(1500)
    m=a.pg.evaluate(IMP,[lib(('Fulana','Um'),('Fulana & Beltrano','Dois (Remix)'),('Fulana','Três')),['Streaming_History_Audio_1.json',[sp('Fulana','Dois',1)]]]);v=a.pg.evaluate(LB)
    ok('na importação: só as que não têm play, e a versão conta como a mesma música',sorted(v)==['lb|fulana|tres','lb|fulana|um'] and '2 músicas da biblioteca não tinham play' in m,(m,v))
    L=[lib(('Fulana','Um'),('Fulana & Beltrano','Dois (Remix)'),('Fulana','Três'))]
    n=a.pg.evaluate(N);a.pg.evaluate(IMP,L);ok('importar de novo não soma',a.pg.evaluate(N)==n)
    a.pg.evaluate(IMP,[['Streaming_History_Audio_2.json',[sp('Fulana','Um',2),sp('Fulana','Um',3)]]]);v=a.pg.evaluate(LB)
    ok('chegaram os plays de verdade: o sem data sai, e ficam os 2',list(v)==['lb|fulana|tres'] and a.pg.evaluate(N)==n+1,(v,a.pg.evaluate(N)))
    n=a.pg.evaluate(N);a.pg.evaluate('''async()=>{const {importTables}=await import('/js/table.js');importTables([new File(['Música;Artista;Plays\\nTrês;Fulana;5\\n'],'t.csv')])}''');a.settle(600);h.c('#ask [type=submit]')(a);a.settle(900)
    ok('a tabela vale no lugar do play automático',a.pg.evaluate(N)==n+4 and not a.pg.evaluate(LB),(n,a.pg.evaluate(N),a.pg.evaluate(LB)));a.pg.evaluate('''async()=>{const {S}=await import('/js/state.js'),{delPlay}=await import('/js/plays.js'),{libPlays,rebuild}=await import('/js/library.js');for(const k in S.plays)if(k.startsWith('tb|'))delPlay(k);rebuild();libPlays();rebuild()}''')
    a.pg.evaluate('''async()=>{const {S}=await import('/js/state.js'),{delPlay}=await import('/js/plays.js'),{rebuild}=await import('/js/library.js');delPlay('lb|fulana|tres');S.deleted['lb|fulana|tres']=1;rebuild()}''')
    a.pg.evaluate(IMP,L);ok('excluída não volta',not a.pg.evaluate(LB));ok('sem erros na página (importar)',not a.err,a.err[:5]);a.ctx.close();br.close()
print('falhas:',len(BAD));sys.exit(bool(BAD))
