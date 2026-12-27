# entrada por e-mail + código e PIN de 6 números
import syncbug as s,harness as h,json,re
from playwright.sync_api import sync_playwright
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
h.SEED={**h.SEED,'plays':dict(list(h.SEED['plays'].items())[:40])}
VP={'width':390,'height':844};M='ana1@teste.com'
def L(a):return a.pg.evaluate(h.LOCK)
def ls(a,k):return a.pg.evaluate("k=>localStorage.getItem(k)",k)
def ate(a,f,n=40): # espera uma condição, andando o relógio de mentira
    for _ in range(n):
        if f():return True
        a.settle(150)
    return bool(f())
def passo(a,p):return ate(a,lambda:L(a)['step']==p)
def aberto(a):return ate(a,lambda:not L(a)['lock'] and L(a)['email'])
def plays(a):return a.pg.evaluate("async()=>(await import('/js/state.js')).S.plays")
def disco(a):return a.pg.evaluate(h.STORE)['plays'] or {}
def lk(a,q):a.pg.click(f'#lock [data-lk="{q}"]',timeout=5000)
def reabre(a):a.pg.reload();a.pg.wait_for_selector('#lock');a.settle(200)
def msg_nova(a,m):return ate(a,lambda:L(a)['msg'] not in('',m,'Conferindo…'))
def ha(a,q):return a.pg.evaluate("q=>{const e=document.querySelector('#lock [data-lk=\"'+q+'\"]');return !!e&&e.getClientRects().length>0}",q)
def novo_pin(a,p):
    r=passo(a,'novo');h.tecla(a,p);r=passo(a,'repete') and r;h.tecla(a,p);return aberto(a) and r
def bloco(n,f):
    try:f()
    except Exception as e:ok(n+': foi até o fim',False,str(e)[:220].replace('\n',' '))
with sync_playwright() as pw:
    br=pw.chromium.launch(args=h.ARGS);U=h.srv(h.PASTA);A=s.Contas
    def novato():
        A.C={};A.sv=s.Srv(0);a=A(br,U,VP);t=a.auth;P0=disco(a)
        ok('aparelho novo pede o e-mail',passo(a,'email'),L(a))
        a.pg.focus('#lock form.em input[type=email]');a.pg.keyboard.type('123456');a.settle(300)
        ok('números digitados no e-mail não mexem no teclado do código',a.pg.input_value('#lock form.em input[type=email]')=='123456' and L(a)['step']=='email' and not t.log,(L(a),t.log))
        t.erro['otp']=(429,{'code':429,'error_code':'over_email_send_rate_limit','msg':'email rate limit exceeded'});h.poe_email(a,M);r=passo(a,'conta');a.settle(500);ok('pôr o e-mail não manda mensagem: pede os 6 números',r and not t.pedidos('otp'),(L(a),t.log));m=L(a)['msg'];h.tecla(a,'111111');ate(a,lambda:t.pedidos('token'));msg_nova(a,m);ok('conta que não existe: não abre, não cria e explica',L(a)['step']=='conta' and 'Primeira vez' in L(a)['msg'] and not t.us,L(a));a.settle(500);m=L(a)['msg'];lk(a,'codigo');ate(a,lambda:t.pedidos('otp'));a.settle(500);e=L(a)
        ok('muitos pedidos (429): avisa em português e fica na tela',e['step']=='conta' and bool(re.search('muit|aguard|esper|minut|segund|pouco|limite',e['msg'],re.I)) and 'rate' not in e['msg'],e)
        t.erro={};a.settle(500);lk(a,'codigo');ok('e-mail enviado: pede o código',passo(a,'codigo') and t.pedidos('otp')[-1][2]['email']==M,(L(a),t.log[-1:]))
        n=len(t.pedidos('verify'));h.tecla(a,'000000');ate(a,lambda:len(t.pedidos('verify'))>n);a.settle(500)
        e=L(a);ok('código do e-mail errado: avisa e continua pedindo o código',e['step']=='codigo' and e['msg'] and 'Token' not in e['msg'] and not e['email'],e)
        h.tecla(a,h.CODIGO);ok('código certo: pede para criar o PIN',passo(a,'novo'),L(a))
        h.tecla(a,'111111');r=passo(a,'repete');h.tecla(a,'222222');ok('PIN repetido diferente volta para a escolha',r and passo(a,'novo') and L(a)['lock'],L(a))
        ok('PIN repetido igual: abre o diário',novo_pin(a,'111111'),L(a));a.settle(1500)
        v=ls(a,'mbx-lock') or '';ok('PIN guardado só embaralhado, dono certo, sem cadastro antigo',v.startswith('v2:') and '111111' not in v and ls(a,'mbx-owner')==t.us[M]['id'] and not t.pedidos('signup'),v[:12])
        # reabrir
        t.fora=True;n=len(t.log);reabre(a);r=passo(a,'pin');h.tecla(a,'111111');ok('reabrir pede só os 6 números, mesmo com o servidor de contas fora do ar',r and aberto(a) and len(t.log)==n and plays(a)==P0,L(a));t.fora=False
        # 10 erros
        reabre(a);passo(a,'pin')
        for i in range(10):
            if L(a)['step']!='pin':break
            h.tecla(a,'999999');ate(a,lambda:(ls(a,'mbx-erros') or '0')==str(i+1) or L(a)['step']=='email');a.settle(300)
            if i==8:ok('9 erros: ainda aceita o PIN',L(a)['step']=='pin' and bool(L(a)['email']),L(a))
        ok('10 erros: exige o e-mail e guarda o diário',i==9 and passo(a,'email') and not ls(a,'mbx-sess') and disco(a)==P0,(i,L(a),len(disco(a))))
        h.entrar(a,troca=None,email=M,pin='222222');ok('depois dos 10 erros, o mesmo e-mail reabre o mesmo diário',aberto(a) and plays(a)==P0,L(a))
        # esqueci
        reabre(a);passo(a,'pin');lk(a,'esqueci');r=passo(a,'email');h.poe_email(a,M);r=passo(a,'codigo') and r;h.tecla(a,h.CODIGO);r=novo_pin(a,'333333') and r
        ok('esqueci o PIN: mesmo e-mail cria outro e o diário fica',r and plays(a)==P0,L(a))
        reabre(a);passo(a,'pin');h.tecla(a,'222222');ate(a,lambda:ls(a,'mbx-erros')=='1');r=L(a)['lock'];a.settle(300);h.tecla(a,'333333');ok('o PIN anterior não abre mais, o novo abre',r and aberto(a),L(a))
        print('erros:',a.err[:3]);C=A.C;a.ctx.close()
        # aba anônima: começa vazia toda vez
        n=len(t.pedidos('otp'))
        for i in(1,2):
            a=A(br,U,VP,empty=True);a.auth=t;A.C=C;passo(a,'email');h.poe_email(a,M);r=passo(a,'conta')
            if i==1:
                m=L(a)['msg'];k=len(t.pedidos('token'));h.tecla(a,'222222');ate(a,lambda:len(t.pedidos('token'))>k);msg_nova(a,m);a.settle(500);ok('números antigos não entram em outro aparelho',L(a)['step']=='conta' and not L(a)['email'],L(a))
            a.settle(300);h.tecla(a,'333333');r=aberto(a) and r;ate(a,lambda:len(plays(a))==len(P0));ok(f'aba anônima, {i}ª vez: abre com e-mail e 6 números, sem mandar e-mail',r and plays(a)==P0 and len(t.pedidos('otp'))==n,(L(a),len(plays(a))))
            if i==2:
                r=ate(a,lambda:a.pg.query_selector('#msg [data-meulink]'))
                if r:a.pg.click('#msg [data-meulink]')
                F=a.pg.url;ok('oferece o favorito com a conta',bool(r) and '#conta=' in F and '@' not in F and '333333' not in F,F)
            a.ctx.close()
        a=A(br,F,VP,empty=True);a.auth=t;A.C=C;k=len(t.log);r=passo(a,'conta');e=L(a);ok('pelo favorito, a aba anônima pede só os 6 números, e não abre sem eles',r and M in e['msg'] and e['lock'] and not e['email'] and len(t.log)==k,(e,t.log[k:]))
        h.tecla(a,'333333');r=aberto(a);ate(a,lambda:len(plays(a))==len(P0));ok('e abre o diário inteiro, sem mandar e-mail',r and plays(a)==P0 and len(t.pedidos('otp'))==n,(L(a),len(plays(a))));a.ctx.close()
        a=A(br,U+'#conta=%%%',VP,empty=True);a.auth=t;ok('favorito estragado: volta a pedir o e-mail',passo(a,'email'),L(a));a.ctx.close()
    def trava(): # aparelho que ficou com a trava do tempo dos 4 números: pede o e-mail e não perde o diário
        A.C={};A.sv=s.Srv(0);a=A(br,U,VP);a.pin();a.settle(1500);P0=plays(a)
        a.pg.evaluate("()=>localStorage.setItem('mbx-lock','a'.repeat(64))");reabre(a);r=passo(a,'email')
        ok('trava antiga: pede o e-mail, sem oferecer os 4 números',r and not ha(a,'antigo') and '4 números' not in a.pg.inner_text('#lock'),L(a))
        h.entrar(a,1);ok('e o mesmo e-mail reabre o mesmo diário',aberto(a) and plays(a)==P0 and len(P0)>0,(L(a),len(P0)));a.ctx.close()
    bloco('conta nova',novato);bloco('trava antiga',trava);br.close()
