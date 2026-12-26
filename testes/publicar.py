# publicar.mjs: roda numa pasta temporária com arquivos inventados; a fonte/ de verdade só é lida (copiada). Precisa do node
import subprocess,tempfile,shutil,hashlib,json,re,os
from pathlib import Path
RAIZ=Path(__file__).resolve().parent.parent
MARCAS=("'__VERSAO__'","{/*__ARQUIVOS__*/}","[/*__EXTRAS__*/]")
FONTE={
    'index.html':'<link rel="manifest" href="app.webmanifest?v=2">\n<link rel="icon" href="icone-1.png">\n<link rel="stylesheet" href="style.css">\n<script type="module" src="js/app.js"></script>\n',
    'style.css':'body{color:red}\n','js/app.js':"import './data/a.js'\n",'js/data/a.js':'export default 1\n',
    'app.webmanifest':json.dumps({'icons':[{'src':'icone-1.png'},{'src':'icone-2.png'}]}),
    'icone-1.png':'um','icone-2.png':'dois',
    'sw.js':f'const VERSAO={MARCAS[0]},ARQUIVOS={MARCAS[1]},EXTRAS={MARCAS[2]};\n'}
SOLTOS={'app.webmanifest','icone-1.png','icone-2.png'}
def ok(n,c,x=''):print(('OK   ' if c else 'FALHA'),n,x if not c else '',flush=True)
def sha(b):return hashlib.sha256(b).hexdigest()
def foto(d):return {p.relative_to(d).as_posix():p.read_bytes() if p.is_file() else None for p in d.rglob('*')} # None = pasta
def arqs(d):return {k for k,v in foto(d).items() if v is not None}
def publicar(src,out):return subprocess.run(['node',str(RAIZ/'publicar.mjs'),str(src),str(out)],capture_output=True,text=True,timeout=60,cwd=src.parent)
def le_sw(d):
    m=re.search(r'const VERSAO=("[^"]*"),ARQUIVOS=(\{.*?\}),.*?EXTRAS=(\[.*?\]);',(d/'sw.js').read_text(),re.S)
    return [json.loads(x) for x in m.groups()]
def integro(d): # tudo que o sw.js lista existe e bate com o hash
    v,l,_=le_sw(d);return bool(l) and all((d/k).is_file() and sha((d/k).read_bytes())==h for k,h in l.items()) and all(k=='index.html' or k.startswith(v+'/') for k in l)
def novo(t,nome):
    src,out=t/nome/'fonte',t/nome/'site';out.mkdir(parents=True)
    for f,c in FONTE.items():(src/f).parent.mkdir(parents=True,exist_ok=True);(src/f).write_text(c)
    return src,out

with tempfile.TemporaryDirectory() as tmp:
    t=Path(tmp)
    # publicação normal
    s,o=novo(t,'normal');antes=foto(s);r=publicar(s,o);ok('publicação normal sai com 0',r.returncode==0,r.stderr);v,l,x=le_sw(o)
    ok('gera exatamente os arquivos esperados',arqs(o)=={'index.html','sw.js',*SOLTOS,*(f'{v}/{f}' for f in('style.css','js/app.js','js/data/a.js'))},sorted(arqs(o)))
    ok('sw.js lista a versão inteira, com os hashes certos',integro(o) and set(l)=={k for k in arqs(o) if k.startswith('v-')}|{'index.html'},l)
    ok('sw.js lista o manifesto e os ícones',set(x)=={'app.webmanifest?v=2','icone-1.png','icone-2.png'},x)
    h=(o/'index.html').read_text();ok('index.html aponta só para a pasta da versão',f'href="{v}/style.css"' in h and f'src="{v}/js/app.js"' in h and '"style.css"' not in h and '"js/' not in h,h)
    ok('arquivos copiados sem alteração',all((o/f).read_bytes()==(s/f).read_bytes() for f in SOLTOS) and all((o/v/f).read_bytes()==(s/f).read_bytes() for f in('style.css','js/app.js','js/data/a.js')))
    ok('não mexe na origem',foto(s)==antes)
    a=foto(o);r=publicar(s,o);ok('publicar de novo sem mudar nada dá o mesmo site',r.returncode==0 and foto(o)==a,r.stderr)

    # versões novas e antigas
    vs=[v]
    for f in('style.css','js/data/a.js'):
        (o/'v-minha-pasta').mkdir(exist_ok=True);(o/'CNAME').write_text('site')
        (s/f).write_text((s/f).read_text()+'/* mudou */');r=publicar(s,o);v=le_sw(o)[0]
        ok(f'mudar {f} gera uma versão nova e íntegra',r.returncode==0 and v not in vs and integro(o),(v,r.stderr))
        ok(f'mudar {f}: só fica a pasta da versão nova',{p.name for p in o.glob('v-*')}=={v,'v-minha-pasta'},[p.name for p in o.glob('v-*')]);vs.append(v)
    ok('não apaga o que não é versão',(o/'CNAME').read_text()=='site' and (o/'v-minha-pasta').is_dir())

    # erros: param com 1, avisam e deixam o site byte a byte igual. A fonte também muda o CSS, então publicar mesmo assim apareceria
    def tira(f):return lambda s,o:(s/f).unlink()
    def troca(f,a,b):return lambda s,o:(s/f).write_text((s/f).read_text().replace(a,b))
    erros=[(f'sem o marcador {m}',troca('sw.js',m,'0'),m) for m in MARCAS]
    erros+=[('marcador repetido',troca('sw.js',MARCAS[0],MARCAS[0]+'+'+MARCAS[0]),MARCAS[0]),('sw.js já preenchido na origem',lambda s,o:shutil.copy(o/'sw.js',s/'sw.js'),'marcador')]
    erros+=[(f'sem {f}',tira(f),f) for f in('index.html','sw.js','style.css','js/app.js','app.webmanifest','icone-1.png','icone-2.png')]
    erros+=[('manifesto inválido',lambda s,o:(s/'app.webmanifest').write_text('{'),'JSON'),('manifesto sem ícones',lambda s,o:(s/'app.webmanifest').write_text('{}'),'ícones')]
    for i,(n,estraga,aviso) in enumerate(erros):
        s,o=novo(t,f'erro{i}');r=publicar(s,o);assert r.returncode==0,r.stderr
        a=foto(o);(s/'style.css').write_text('body{color:blue}');estraga(s,o);r=publicar(s,o)
        ok(f'{n}: para e não toca no site',r.returncode==1 and 'Nada foi publicado' in r.stderr and aviso in r.stderr and foto(o)==a,(r.returncode,r.stderr[-200:]))
    s,_=novo(t,'mesma');a=foto(s);r=publicar(s,s);ok('origem igual ao destino: para e não toca em nada',r.returncode==1 and foto(s)==a,r.stderr)

    # falha de gravação antes do index.html (uma pasta no lugar de um ícone): o que está no ar continua inteiro
    s,o=novo(t,'disco');publicar(s,o);v=le_sw(o)[0];(o/'icone-2.png').unlink();(o/'icone-2.png').mkdir();a=foto(o)
    (s/'style.css').write_text('body{color:blue}');r=publicar(s,o);d=foto(o)
    ok('falha ao gravar: sai com erro e a versão no ar continua inteira',r.returncode!=0 and integro(o) and all(d.get(k)==a[k] for k in a if k in('index.html','sw.js') or k.startswith(v)),r.stderr[-200:])

    # a fonte/ de verdade, copiada
    s,o=t/'real'/'fonte',t/'real'/'site';shutil.copytree(RAIZ/'fonte',s);o.mkdir();r=publicar(s,o)
    ok('a fonte/ do projeto publica íntegra',r.returncode==0 and integro(o),r.stderr)
