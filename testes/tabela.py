# Tabela (CSV, TSV, Excel): músicas que não estão em catálogo nenhum entram com 1 play sem data cada, com segundo artista, capa e duração
import harness as h,sys,io,json,zipfile
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
CV='https://is1-ssl.mzstatic.com/x/%s.jpg'
def xlsx(linhas,antes=()):
    # planilha mínima, com textos compartilhados, células puladas e uma aba vazia na frente
    ss=[];e=lambda t:str(t).replace('&','&amp;').replace('<','&lt;')
    def cel(v,i,r):
        a=f'{chr(65+i)}{r}'
        if isinstance(v,(int,float)):return f'<c r="{a}"><v>{v}</v></c>'
        if v not in ss:ss.append(v)
        return f'<c r="{a}" t="s"><v>{ss.index(v)}</v></c>'
    L=[*antes,*linhas];sh=''.join(f'<row r="{r}">'+''.join(cel(v,i,r) for i,v in enumerate(l) if v!='')+'</row>' for r,l in enumerate(L,1))
    N='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';R='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
    b=io.BytesIO()
    with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('xl/workbook.xml',f'<workbook {N} xmlns:r="{R}"><sheets><sheet name="Vazia" sheetId="1" r:id="rId1"/><sheet name="B" sheetId="2" r:id="rId2"/></sheets></workbook>')
        z.writestr('xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>')
        z.writestr('xl/worksheets/sheet1.xml',f'<worksheet {N}><sheetData/></worksheet>');z.writestr('xl/worksheets/sheet2.xml',f'<worksheet {N}><sheetData>{sh}</sheetData></worksheet>')
        z.writestr('xl/sharedStrings.xml',f'<sst {N}>'+''.join(f'<si><r><t>{e(t[:2])}</t></r><r><t xml:space="preserve">{e(t[2:])}</t></r><rPh><t>fonetica</t></rPh></si>' for t in ss)+'</sst>')
    return b.getvalue()
VE='''async()=>{const {S}=await import('/js/state.js');return JSON.parse(JSON.stringify({lib:Object.fromEntries(Object.entries(S.plays).filter(([k])=>k.startsWith('tb|')).map(([k,p])=>[k.slice(3),p.slice(1)])),outros:Object.keys(S.lib).length,datas:Object.entries(S.plays).filter(([k])=>k.startsWith('tb|')).map(([,p])=>p[0]),plays:Object.fromEntries(Object.entries(S.plays).filter(([k])=>!k.startsWith('tb|'))),covers:S.covers,deleted:S.deleted,cfg:S.cfg}))}'''
def tira(a,n): # tira o que veio de uma tabela, para o teste seguinte começar limpo (a tela não tem mais esse botão)
    a.pg.evaluate("async n=>{const {S}=await import('/js/state.js'),{delPlay}=await import('/js/plays.js'),{rebuild}=await import('/js/library.js'),{save}=await import('/js/sync.js');for(const k of Object.keys(S.plays))if(/^(tb|lb)\\|/.test(k)&&S.plays[k][7]===n)delPlay(k);rebuild();await save('plays')}",n);a.settle(900)
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA)
    def novo(**k):
        a=h.App(br,U,{'width':390,'height':844},**k);a.pin();a.settle(1500);h.tab('Buscar')(a);h.c('[data-hub=add]')(a);return a
    def manda(a,nome,corpo,sim=True,onde='#tabela'):
        if isinstance(corpo,str):corpo=corpo.encode()
        a.pg.evaluate('()=>{document.querySelector("#msg").textContent=""}')
        a.pg.set_input_files(onde,{'name':nome,'mimeType':'application/octet-stream','buffer':corpo});a.settle(600);p=''
        if a.pg.query_selector('#ask'):
            p=a.pg.inner_text('#ask p');a.tit=a.pg.inner_text('#ask h3');h.c('#ask [type=submit]' if sim else '#ask [data-no]')(a);a.settle(900)
        return p,a.pg.evaluate('()=>document.querySelector("#msg").textContent')
    T=lambda a:a.tit
    val=lambda a:a.pg.evaluate(VE)
    a=novo();antes=val(a)
    CSV='\ufeff'+'\r\n'.join(['Título;Artista principal;Segundo artista;Outros artistas;Álbum;Versão;Duração;Capa URL;Data',
      f'Nunca Lançada;Frank Teste;;;;;3:45;{CV%"a"};2012','Nunca Lançada;Frank Teste;;;;V2 (demo);;;',
      f'"Sinto; Muito";Diva;Frank Teste;"Frank Teste; Outra Pessoa";Disco 4;Oficial;2:59;{CV%"b"};2011-06-24','Sem artista;;;;;;;;',';;;;;;;;',f'Nunca Lançada;Frank Teste;;;;;3:45;{CV%"a"};2012'])
    p,m=manda(a,'minha lista.csv',CSV,sim=False);v=val(a)
    ok('a pergunta diz quantas entram e o que fica de fora','Importar 3' in T(a) and 'conta 1 play' in p and 'sem data' in p and '1 linha sem música ou artista fica de fora' in p and '1 linha repetida' in p,p)
    ok('cancelar não muda nada',v==antes,m)
    p,m=manda(a,'minha lista.csv',CSV);v=val(a);L=v['lib']
    ok('entram 3 músicas, com 1 play sem data cada, e os outros plays ficam iguais',len(L)==3 and all(0<x<1e4 for x in v['datas']) and v['plays']==antes['plays'] and '3 músicas adicionadas, com 1 play cada' in m,(m,L))
    ok('segundo artista entra uma vez, e os outros depois',L.get('diva feat. frank teste, outra pessoa|sinto; muito|disco 4',[None])[0]=='Diva feat. Frank Teste, Outra Pessoa',L)
    ok('versão vai para o nome; "Oficial" não',sorted(x[1] for x in L.values())==['Nunca Lançada','Nunca Lançada (V2, demo)','Sinto; Muito'],L)
    ok('duração lida',L.get('frank teste|nunca lançada|',[0]*5)[3]==225000,L)
    ok('capas: a da música e a do álbum',v['covers'].get('frank teste|nunca lançada')==CV%'a' and v['covers'].get('diva|disco 4')==CV%'b',{k:x for k,x in v['covers'].items() if 'diva' in k or 'frank' in k})
    ok('a data de lançamento não vira data de play',not any('nunca' in k for k in v['plays']))
    ok('o que já estava na biblioteca fica',v['outros']==antes['outros']==6)
    p,m=manda(a,'minha lista.csv',CSV.replace('3:45','4:00'));v=val(a);ok('mandar de novo atualiza, sem repetir',len(v['lib'])==3 and v['lib']['frank teste|nunca lançada|'][3]==240000 and 'atualizadas' in m,(m,v['lib']))
    a.pg.evaluate('''async()=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');state.artist='frank teste';render()}''');a.settle();t=a.pg.text_content('#main')
    ok('a página do artista mostra as dele e a participação','Nunca Lançada' in t and 'Disco 4' in t,t[:300])
    a.pg.evaluate('''async()=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');state.artist='';state.song='frank teste|nunca lançada';render()}''');a.settle();t=a.pg.inner_text('#main')
    ok('a página da música abre como ouvida','ainda não ouviu' not in t and 'Plays' in a.pg.text_content('#main'),t[:300])
    h.c('.hero [data-menu]')(a);h.c('#pop [data-act=now]')(a);v=val(a);ok('"Acabei de escutar" registra o play com a duração',any(x[2].startswith('Nunca Lançada') and x[4]==240000 for x in v['plays'].values()))
    # importar da Apple troca a biblioteca da Apple, mas não mexe nas tabelas
    a.pg.evaluate('''async()=>{const {importFiles}=await import('/js/import.js');await importFiles([new File([JSON.stringify([{Title:'Da Apple',Artist:'Maçã',Album:'Verde','Track Identifier':9}])],'Apple Music Library Tracks.json')])}''');a.settle(1500);v=val(a)
    ok('importar da Apple não apaga as músicas da tabela',len(v['lib'])==3 and v['outros']==1,(len(v['lib']),v['outros']))
    b=a.pg.evaluate('''async()=>{const B=await import('/js/backup.js'),{S}=await import('/js/state.js');const {blob}=await B.build({...S}),r=await B.readBackup(blob);return [r.bad,Object.keys(r.data.plays).filter(k=>k.startsWith('tb|')).length]}''')
    ok('vão no backup, e voltam inteiras',b==[0,3],b)
    a.pg.evaluate('''async()=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');state.song='';state.tab='Buscar';state.sub1='add';render()}''');a.settle()
    t=a.pg.inner_text('.tbx');ok('a tela só tem o botão da tabela padrão e o de escolher, sem a lista do que já entrou','minha lista' not in t and not a.pg.query_selector('.tbx .row, [data-tirar]') and 'Baixar tabela padrão' in t and 'Escolher tabela' in t,t)
    tira(a,'minha lista');v=val(a);ok('sem a tabela, os outros plays continuam',not v['lib'] and v['outros']==1 and any(x[2].startswith('Nunca Lançada') for x in v['plays'].values()),v['lib'])
    # Excel: título antes do cabeçalho, aba vazia, hora do Excel, segundos e data
    X=[['Música','Artista','Segundo artista','Duração','Quando ouvi'],['Faixa & Um','Pessoa','Convidada',225/1440,''],['Faixa Dois','Pessoa','',225/86400,45413.75],['Faixa Três','Pessoa','','5:10','31/02/2024'],['Faixa Quatro','Pessoa','',1.0833333333,'']]
    p,m=manda(a,'planilha.xlsx',xlsx(X,antes=[['Minhas músicas']]));v=val(a);d={x[1]:x for x in v['lib'].values()}
    ok('Excel: textos, células vazias e & certos',set(d)=={'Faixa & Um','Faixa Três','Faixa Quatro'} and d['Faixa & Um'][0]=='Pessoa feat. Convidada',(m,d))
    ok('Excel: 3:45 digitado vira 3 min 45 s, e 26:00 vira 26 min',d.get('Faixa & Um',[0]*5)[3]==225000 and d.get('Faixa Quatro',[0]*5)[3]==1560000,d)
    q=[x for x in v['plays'].values() if x[2]=='Faixa Dois'];ok('com "Quando ouvi" entra como play naquela data',len(q)==1 and q[0][4]==225000 and a.pg.evaluate('t=>{const d=new Date(t);return [d.getFullYear(),d.getMonth()+1,d.getDate(),d.getHours()]}',q[0][0])==[2024,5,1,18],q)
    ok('data impossível avisa e entra sem data','data não foi entendida' in p,p)
    # CSV do Excel em português (Windows-1252), TSV e as recusas
    p,m=manda(a,'antigo.csv','Música;Artista;Duração\r\nCoração;João;2:00\r\n'.encode('cp1252'));ok('CSV do Excel em português: acentos certos',any(x[1]=='Coração' and x[0]=='João' for x in val(a)['lib'].values()),m)
    p,m=manda(a,'t.tsv','title\tartist\tduration_ms\nTabbed\tSome One\t61000\n');ok('TSV em inglês, duração em ms',any(x[1]=='Tabbed' and x[3]==61000 for x in val(a)['lib'].values()),m)
    n=val(a)
    for nome,c,q in (('x.csv','um;dois\n1;2\n','não achei as colunas'),('x.xlsx',b'nada','ZIP inválido'),('x.xls',b'nada','formato antigo'),('x.csv','Música;Artista\n;\n','não tem nenhuma música')):
        p,m=manda(a,nome,c);ok(f'recusa {nome}: {q}',q in m and val(a)==n,m)
    # já no diário com os mesmos artistas: não repete; com o segundo artista a mais: entra
    p,m=manda(a,'r.csv','Música,Artista,Segundo artista\nFaixa 1,Banda Dois,\nFaixa 2,Banda Dois,Frank Teste\n');v=val(a)
    ok('música que você já ouviu não entra de novo, a não ser com artista a mais',[x[0] for x in v['lib'].values() if 'Banda' in x[0]]==['Banda Dois feat. Frank Teste'] and '1 já tinha play no diário' in m,m)
    a.pg.evaluate('''async()=>{const {S}=await import('/js/state.js');S.cfg['cm|joão|coração']=1;S.covers['joão|coração']='https://a.b/minha.jpg'}''')
    p,m=manda(a,'antigo.csv',f'Música;Artista;Capa\nCoração;João;{CV%"z"}\n');ok('capa escolhida à mão não muda',val(a)['covers']['joão|coração']=='https://a.b/minha.jpg',m)
    p,m=manda(a,'mau.csv','Música;Artista;Capa\n<img src=x onerror=alert(1)>;"<b>A</b>";javascript:alert(1)\n');v=val(a);ok('endereço de capa que não é https fica de fora',not any('javascript' in str(x) for x in v['covers'].values()),m)
    # coluna Plays: quantas vezes ouviu, sem data; mandar de novo troca o número, não soma
    def conta(t):return a.pg.evaluate("async t=>{const {ALL}=await import('/js/library.js');return ALL.filter(p=>p[2]===t).length}",t)
    CP='Música;Artista;Plays;Quando ouvi\nMuitas;Vezes;%s;\nUma;Vezes;;\nZero;Vezes;0;\nNo Dia;Vezes;3;10/05/2024 21:30\n'
    p,m=manda(a,'plays.csv',CP%'50');ok('Plays 50 conta 50, e vazio ou 0 conta 1',[conta(x) for x in ('Muitas','Uma','Zero','No Dia')]==[50,1,1,3] and 'São 55 plays' in p and '4 músicas adicionadas, com 55 plays' in m,(p,m))
    d=sorted(k for k,x in val(a)['plays'].items() if x[2]=='No Dia');ok('Plays com data: todos no mesmo dia',len(d)==3,d)
    r=[]
    for q in ('60','60','7','1.200'):manda(a,'plays.csv',CP%q);r.append((conta('Muitas'),conta('No Dia')))
    ok('mandar de novo troca o número de plays, para mais ou para menos',r==[(60,3),(60,3),(7,3),(1200,3)],r)
    a.pg.evaluate('''async()=>{const {state}=await import('/js/state.js'),{render}=await import('/js/screens.js');state.tab='Buscar';state.sub1='add';render()}''');a.settle()
    tira(a,'plays')
    # tabela padrão: baixa pelo botão, abre no Excel, tem todas as colunas, e cada uma chega no lugar certo
    import openpyxl
    def baixa():
        b64=a.pg.evaluate("async()=>{const {modelo}=await import('/js/table-model.js');return btoa(String.fromCharCode(...new Uint8Array(await modelo().arrayBuffer())))}");return __import__('base64').b64decode(b64)
    with a.pg.expect_download(timeout=8000) as dl:a.pg.evaluate("()=>document.querySelector('[data-modelo]').click()")
    ok('o botão baixa a tabela padrão',dl.value.suggested_filename=='tabela-htcs.xlsx' and open(dl.value.path(),'rb').read()==baixa(),dl.value.suggested_filename)
    W=openpyxl.load_workbook(io.BytesIO(baixa()));w=W['Músicas'];C=[c.value for c in w[1]]
    ok('abre no Excel, com 17 colunas e uma aba que explica todas',len(C)==17 and C[:2]==['Música','Artista'] and [r[0].value for r in W['Como preencher'].iter_rows(min_row=2)]==C,C)
    ok('todas as colunas são reconhecidas',a.pg.evaluate("async()=>{const {MODELO}=await import('/js/table-model.js'),{colunas}=await import('/js/table.js');return MODELO.length===Object.keys(colunas(MODELO.map(x=>x[0]))).length}"))
    p,m=manda(a,'vazia.xlsx',baixa());ok('a tabela padrão vazia avisa que não tem música','não tem nenhuma música' in m,m)
    ex=[r[3].value for r in W['Como preencher'].iter_rows(min_row=2)]
    w.append(ex);w.append(['Só O Básico','Novata']);w.append(['Outra','Novata']+['']*13+['Narnia','favoritas'])
    b=io.BytesIO();W.save(b);p,m=manda(a,'cheia.xlsx',b.getvalue());v=val(a);X=a.pg.evaluate("async()=>{const {S}=await import('/js/state.js');return JSON.parse(JSON.stringify({alt:S.alt,agen:S.agen,geo:S.geo,lists:S.lists,genre:S.genre}))}")
    q=[x for x in v['plays'].values() if x[2]=='Pink Matter (Demo)'];ok('linha com tudo: plays na data, artistas, álbum e duração',len(q)==12 and q[0][1]=='Frank Ocean feat. André 3000, Fulano, Beltrano' and q[0][3]=='channel ORANGE' and q[0][4]==268000,(m,q[:1]))
    ok('só música e artista já basta','novata|só o básico|' in v['lib'],sorted(v['lib']))
    ok('capa, foto, estilos, país, gênero e faixas no lugar certo',v['covers'].get('vários artistas|channel orange')=='https://site.com/capa.jpg' and v['covers'].get('@frank ocean')=='https://site.com/foto.jpg' and X['agen'].get('frank ocean')==['neo soul','art pop'] and X['geo'].get('frank ocean')==[39,-98,2] and X['genre'].get('vários artistas|channel orange')=='R&B' and X['alt'].get('vários artistas|channel orange')==17,(X['geo'].get('frank ocean'),X['agen'].get('frank ocean')))
    t=a.pg.evaluate("async()=>{const L=await import('/js/library.js');return L.group(L.ALLX,L.albKey).filter(o=>o.p[3]==='channel ORANGE').map(o=>[o.k,L.albArt(o.p)])}");ok('a linha com data fica no álbum do artista do álbum, onde está a capa',t==[['vários artistas|channel orange','Vários artistas']],t)
    F=[l for l in X['lists'].values() if l['name'].lower()=='favoritas'];ok('listas: cria a que falta, e junta na mesma sem ligar para maiúsculas',len(F)==1 and [i['n'] for i in F[0]['items']]==['Pink Matter','Outra'] and any(l['name']=='Para viagem' for l in X['lists'].values()),F)
    ok('país que não existe avisa','1 país não foi reconhecido' in p,p)
    manda(a,'cheia.xlsx',b.getvalue());F=a.pg.evaluate("async()=>Object.values((await import('/js/state.js')).S.lists).filter(l=>l.name==='Favoritas').map(l=>l.items.length)");ok('mandar de novo não repete na lista',F==[2],F)
    # pelas Opções também, sem confundir com os arquivos de histórico
    h.c('#main [data-back]')(a);h.c('[data-hub="Opções"]')(a)
    p,m=manda(a,'lista.csv','Música,Artista\nPelas Opções,Fulana\n',onde='#files');ok('o Importar das Opções aceita tabela',any(x[1]=='Pelas Opções' for x in val(a)['lib'].values()),m)
    n=len(val(a)['plays']);h.upload('#files','Streaming_History_Audio_2024.json',h.SP,'application/json')(a);ok('histórico do Spotify continua entrando',len(val(a)['plays'])>n)
    ok('sem erros na página',not [x for x in a.err if 'ZIP' not in x and 'Error: ' not in x],a.err[:5]);a.ctx.close()
    a=novo(empty=True);p,m=manda(a,'p.csv','Música;Artista\nPrimeira;Alguém\n');ok('funciona num diário vazio',len(val(a)['lib'])==1 and '1 música adicionada, com 1 play.' in m,m)
    if len(sys.argv)>1:manda(a,'frank.csv',open(sys.argv[1],'rb').read())and print(p,m)
    a.ctx.close();br.close()
print('falhas:',len(BAD));sys.exit(bool(BAD))
