# Durações preenchidas pela pessoa: digitadas na lista e por tabela (baixar, preencher, enviar)
import harness as h,sys,io,openpyxl
from playwright.sync_api import sync_playwright
BAD=[]
def ok(n,c,x=''):
    print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
    if not c:BAD.append(n)
def S(a,q):return a.pg.evaluate("async q=>{const {S}=await import('/js/state.js');return JSON.parse(JSON.stringify(S[q]))}",q)
def abre(a):a.pg.evaluate("async()=>{const {state,OPEN}=await import('/js/state.js'),{render}=await import('/js/screens.js');OPEN.nodur=true;state.tab='Estatísticas';state.rMode='tudo';render()}");a.settle()
def manda(a,n,b,sim=True):
    a.pg.set_input_files('#durfile',{'name':n,'mimeType':'application/octet-stream','buffer':b});a.settle(800);q=a.pg.inner_text('#ask') if a.pg.query_selector('#ask') else ''
    if q:h.c('#ask [type=submit]' if sim else '#ask [data-no]')(a);a.settle(900)
    return q,a.pg.inner_text('#msg')
T=1700000000000
P=[('m|1',[T,'Banda','Tem',"D",200000,'m']),('m|4',[T+4,'Banda','Média','D',0,'m'])]+[(f'm|x{i}',[T+10+i,'Beyoncé & Zé',f'Faltá "{i}" <b> (feat. Ana)','D',0,'m']) for i in range(70)]
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);a=h.App(br,h.srv(h.PASTA),{'width':390,'height':844},empty=True);a.pin();a.settle(1000)
    a.pg.evaluate("async l=>{const {S}=await import('/js/state.js'),{putPlay}=await import('/js/plays.js'),L=await import('/js/library.js');for(const [k,p] of l)putPlay(k,p);S.lest['banda|média']=180001;L.rebuild()}",[list(x) for x in P]);abre(a)
    H=lambda:a.pg.inner_text('[data-sec=nodur] summary');n=lambda:a.pg.locator('[data-dur]').count()
    ok('lista as sem duração e as que só têm a média','(71)' in H() and n()==60,(H(),n()))
    i=a.pg.locator('[data-dur]').first;k=i.get_attribute('data-dur');i.fill('345');i.press('Enter');a.settle(500)
    ok('digitar 345 grava 3:45, passa para a próxima e desconta',S(a,'len').get(k)==225000 and i.input_value()=='3:45' and '(70)' in H() and a.pg.evaluate("()=>document.activeElement===document.querySelectorAll('[data-dur]')[1]"),(S(a,'len'),H()))
    j=a.pg.locator('[data-dur]').nth(1);j.fill('abc');j.press('Tab');a.settle(300);ok('texto inválido não grava',len(S(a,'len'))==1 and 'inválida' in a.pg.inner_text('#msg'),a.pg.inner_text('#msg'))
    i.fill('');i.press('Tab');a.settle(300);ok('apagar desfaz',S(a,'len')=={} and '(71)' in H(),H())
    a.pg.evaluate("()=>document.querySelector('[data-durmais]').click()");a.settle();ok('Ver mais mostra o resto',n()==71,n())
    with a.pg.expect_download(timeout=8000) as d:a.pg.evaluate("()=>document.querySelector('[data-durdown]').click()")
    b=open(d.value.path(),'rb').read();W=openpyxl.load_workbook(io.BytesIO(b));w=W['Durações'];R=list(w.iter_rows(values_only=True))
    ok('a tabela traz as 71 e a coluna Duração em texto, vazia',R[0]==('Música','Artista','Álbum','Duração') and len(R)==72 and all(r[3] is None for r in R[1:]) and w['D2'].number_format=='@',(R[:2],len(R),w['D2'].number_format))
    q,m=manda(a,'d.xlsx',b);ok('enviar sem preencher não muda nada',not q and '71 linhas estão sem duração' in m and S(a,'len')=={},(q,m))
    q,m=manda(a,'x.csv',b'Musica,Artista\na,b\n');ok('sem a coluna Duração, avisa','coluna Duração' in m,m)
    for r in range(2,71):w.cell(r,4).value='4:28'
    w.cell(71,4).value='xx';w.cell(72,4).value='2:00';o=io.BytesIO();W.save(o)
    q,m=manda(a,'d.xlsx',o.getvalue(),False);ok('cancelar não muda nada',S(a,'len')=={},m)
    q,m=manda(a,'d.xlsx',o.getvalue());L=S(a,'len');ok('ida e volta pelo Excel: preenche todas, e a média dá lugar à certa','Preencher 70 durações' in q and '1 duração não foi entendida' in q and len(L)==70 and L.get('banda|média')==120000 and list(L.values()).count(268000)==69 and '(1)' in H(),(q,m,len(L),H()))
    q,m=manda(a,'d.csv','musica;artista;duracao\nTem;Banda;9:00\nNada;Ninguém;1:00\nMEDIA;banda;2:30\n'.encode());L=S(a,'len')
    ok('CSV: corrige a preenchida, sem acento; a do histórico e a que não existe ficam de fora',L['banda|média']==150000 and 'banda|tem' not in L and '1 música não está' in q and '1 já tem' in q,(q,m))
    a.pg.reload();a.settle(1500);a.pin() if a.pg.query_selector('#lock') else None;a.settle(1000);ok('continua depois de reabrir',len(S(a,'len'))>=70,len(S(a,'len')))
    ok('sem erros na página',not [e for e in a.err if 'coluna Duração' not in str(e)],a.err[:4]);br.close()
print('falhas:',len(BAD));sys.exit(bool(BAD))
