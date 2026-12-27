# Playlists do Spotify exportadas no Exportify: só entra a música que ainda não tem play, 1 play sem data cada
import harness as h,sys,json
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
C='Track URI,ISRC,Track Name,Album Name,Artist Name(s),Release Date,Duration (ms),Popularity,Explicit,Added By,Added At,Genres\n'
def csv(*l):return C+''.join(f'spotify:track:{i},X,"{t}","{al}","{ar}",2020-01-01,{ms},1,false,eu,2024-01-01T00:00:00Z,"mpb,samba"\n' for i,(t,ar,al,ms) in enumerate(l))
def plays(a):return a.pg.evaluate("async()=>Object.fromEntries(Object.entries((await import('/js/state.js')).S.plays).map(([k,p])=>[k,[...p]]))")
def manda(a,*fs,diz=True):
    a.pg.set_input_files('#tabela',[{'name':n,'mimeType':'text/csv','buffer':t.encode()} for n,t in fs]);a.settle(900)
    q=a.pg.inner_text('#ask') if a.pg.query_selector('#ask') else ''
    if q:h.c('#ask [type=submit]' if diz else '#ask [value=cancel], #ask button:not([type=submit])')(a);a.settle(1200)
    return q,a.pg.inner_text('#msg')
def poe(a,*l):a.pg.evaluate("async l=>{const {putPlay}=await import('/js/plays.js'),{rebuild}=await import('/js/library.js');for(const [k,p] of l)putPlay(k,p);rebuild()}",[list(x) for x in l])
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);a=h.App(br,h.srv(h.PASTA),{'width':390,'height':844},empty=True);a.pin();a.settle(1200)
    T=1700000000000
    poe(a,('s|1',[T,'Banda Um','Ouvida','Disco',200000,'s']),('s|2',[T+1e6,'Banda Um','Ouvida','Disco',200000,'s']),('s|3',[T+2e6,'Convidada','Dueto','Outro',200000,'s']),('s|4',[T+3e6,'Banda Um','Antiga - Remastered 2011','Disco',200000,'s']),('tb|frank|perdida|',[1,'Frank','Perdida','',0,'x','','frank']))
    a.pg.evaluate("async()=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');state.tab='Buscar';state.sub1='add';render()}");a.settle()
    A=plays(a)
    P1=csv(('Ouvida','Banda Um','Disco',200000),('Dueto (feat. Convidada)','Banda Um;Convidada','Outro',200000),('Antiga','Banda Um','Disco',1),('Perdida','Frank','X',1),('Nova','Tyler, The Creator;Kali Uchis','Flor',180386),('Ouvida','Outra Banda','Disco',5))
    P2=csv(('Nova - Ao Vivo','Tyler, The Creator','Show',9),('さよなら','歌手','本',7))
    q,m=manda(a,('um.csv',P1),('dois.csv',P2),diz=False);ok('cancelar não muda nada',plays(a)==A,m)
    q,m=manda(a,('um.csv',P1),('dois.csv',P2));B=plays(a);N={k:p for k,p in B.items() if k not in A}
    ok('uma pergunta só para todas, com as contas certas','Adicionar 3 músicas novas?' in q and '8 músicas em 2 playlists' in q and '4 já têm play' in q and '1 aparece repetida' in q,q)
    ok('os plays que já existiam não mudam',all(B.get(k)==p for k,p in A.items()))
    ok('entram só as novas, com 1 play cada',sorted(p[2] for p in N.values())==['Nova','Ouvida','さよなら'] and '3 músicas novas adicionadas' in m,(N,m))
    p=next(p for p in N.values() if p[2]=='Nova');ok('artistas, álbum, duração e sem data',p[1:]==['Tyler, The Creator feat. Kali Uchis','Nova','Flor',180386,'x','Tyler, The Creator','um'] and p[0]<1e6,p)
    q,m=manda(a,('um.csv',P1),('vazia.csv',C),('dois.csv',P2));ok('mandar de novo (com uma playlist vazia no meio) não muda nada',not q and 'Nada novo: 8 músicas em 2 playlists' in m and plays(a)==B,m)
    q,m=manda(a,('t.csv','Música,Artista\nDe Tabela,Fulano\n'),('tres.csv',csv(('Mais Uma','Gente','',3))));h.c('#ask [type=submit]')(a);a.settle(1200);V=[p[2] for p in plays(a).values()];ok('tabela comum e playlist juntas','Mais Uma' in V and 'De Tabela' in V,m)
    # o play de verdade que chega depois toma o lugar do play sem data
    r=[{'ts':'2024-05-05T12:00:00Z','ms_played':180000,'master_metadata_track_name':'Nova','master_metadata_album_artist_name':'Tyler, The Creator','master_metadata_album_album_name':'Flor','spotify_track_uri':'spotify:track:abc','platform':'ios','conn_country':'BR'}]
    a.pg.evaluate("async t=>{const {importFiles}=await import('/js/import.js');await importFiles([new File([t],'Streaming_History_Audio_2024.json')])}",json.dumps(r));a.settle(1500)
    V=[p for p in plays(a).values() if p[2]=='Nova'];ok('histórico importado depois não duplica',len(V)==1 and V[0][0]>1e11,V)
    a.pg.evaluate("async()=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');state.tab='Buscar';state.sub1='add';render()}");a.settle()
    h.c('[data-tirar=dois]')(a);h.c('#ask [type=submit]')(a);a.settle(900);V=plays(a);ok('Tirar leva só as que vieram dessa playlist',not any(p[2]=='さよなら' for p in V.values()) and any(p[2]=='Mais Uma' for p in V.values()) and all(k in V for k in A))
    ok('sem erros na página',not a.err,a.err[:4]);br.close()
print('falhas:',len(BAD));sys.exit(bool(BAD))
