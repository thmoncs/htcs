# servidor de mentira com memória; falha no meio do download, depois volta, depois o app é reaberto
import harness as h,json,re,sys
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
class Srv:
    def __init__(s,n):
        s.rows={('plays',f's|{i}|a|b{i}'):[[1.7e12+i*1000,'A',f'B{i}','D',200000,'s'],False,f'2026-12-01T00:{i//60%60:02d}:{i%60:02d}.{i:06d}Z'] for i in range(n)};s.fail=None;s.c=0
    def alive(s):return sum(not v[1] for k,v in s.rows.items() if k[0]=='plays')
class A(h.App):
    def route(s,r):
        q=r.request;u=q.url
        if 'rest/v1/kv' not in u or q.method=='OPTIONS':return super().route(r)
        H={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'*'};V=s.sv
        if V.fail and V.fail(q):return r.fulfill(status=503,json={'message':'fora do ar'},headers=H)
        if q.method=='POST':
            for x in json.loads(q.post_data):
                V.c+=1;V.rows[(x['store'],x['k'])]=[x['v'],x['deleted'],f'2026-12-26T00:00:00.{V.c:06d}Z']
            return r.fulfill(status=201,body='',headers=H)
        P=parse_qs(urlparse(u).query);L=[{'store':k[0],'k':k[1],'v':v[0],'deleted':v[1],'updated_at':v[2]} for k,v in V.rows.items()]
        st=P.get('store',[''])[0]
        if st.startswith('eq.'):L=[x for x in L if x['store']==st[3:] and ('k' not in P or P['k'][0]=='eq.'+x['k'])]
        elif st.startswith('not.in'):L=[x for x in L if x['store'] not in('snap','mz','countries')]
        if 'updated_at' in P:L=[x for x in L if x['updated_at']>=P['updated_at'][0][4:]]
        L.sort(key=lambda x:x['updated_at']);n=len(L);m=re.match(r'(\d+)-(\d+)',q.headers.get('range',''))
        if m:L=L[int(m[1]):int(m[2])+1]
        return r.fulfill(status=206,json=L,headers={**H,'Content-Range':f'0-0/{n}'})
class Contas(A): # uma nuvem para cada conta (self.C)
    fixo=None
    def route(self,r):
        t=(r.request.headers.get('authorization') or '')[7:]
        if t.startswith('conta-') and 'rest/v1' in r.request.url:self.sv=self.C.setdefault(t,Srv(0))
        return super().route(r)
def main(d):
    with sync_playwright() as pw:
        br=pw.chromium.launch(args=h.ARGS);sv=Srv(3500);A.sv=sv;url=h.srv(d)
        a=A(br,url,{'width':390,'height':844},empty=True)
        sv.fail=lambda q:q.headers.get('range','').startswith('2000-')     # cai no 3º pedaço
        a.pin();a.settle(1500);sv.fail=None                                  # a internet volta
        for _ in range(6):a.settle(31000)
        mem=a.pg.evaluate("document.querySelector('#synct')?.textContent");disk=len(a.pg.evaluate(h.STORE)['plays'] or {})
        print(d,'| nuvem antes de reabrir',sv.alive(),'| no aparelho',disk)
        a.pg.reload();a.pg.wait_for_selector('#lock');a.pin()
        for _ in range(4):a.settle(31000)
        print(d,'| nuvem depois de reabrir',sv.alive(),'de 3500 | no aparelho',len(a.pg.evaluate(h.STORE)['plays'] or {}));br.close();return sv.alive()
if __name__=='__main__':main(sys.argv[1])
