# publicar.mjs: roda numa pasta temporária com arquivos inventados; a fonte/ de verdade só é lida (copiada). Precisa do node
import subprocess,tempfile,shutil,hashlib,json,re,struct,zlib
from pathlib import Path
RAIZ=Path(__file__).resolve().parent.parent
MARCAS=("'__VERSAO__'","{/*__ARQUIVOS__*/}","[/*__EXTRAS__*/]")
def png(w,h):
    p=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    return b'\x89PNG\r\n\x1a\n'+p(b'IHDR',struct.pack('>IIBBBBB',w,h,8,0,0,0,0))+p(b'IDAT',zlib.compress((b'\0'+b'\0'*w)*h))+p(b'IEND',b'')
FONTE={
    'index.html':'<link rel="manifest" href="app.webmanifest?v=2">\n<link rel="icon" href="icone-1.png">\n<link rel="stylesheet" href="style.css">\n<script type="module" src="js/app.js"></script>\n',
    'style.css':'body{color:red}\n','js/app.js':"import './data/a.js'\n",'js/data/a.js':'export default 1\n',
    'app.webmanifest':json.dumps({'icons':[{'src':'icone-1.png','sizes':'4x4','type':'image/png'},{'src':'icone-2.png','sizes':'16x16 8x8'}]}),
    'icone-1.png':png(4,4),'icone-2.png':png(8,8),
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
def pastas(d):return {p.name for p in d.glob('v-*')}
def lista(d):return json.loads((d/'versoes.json').read_text())
def resolve(d,html): # tudo que um index.html cita existe no site
    c=re.findall(r'(?:href|src)="([^"?]+)',html);return bool(c) and all((d/x).is_file() for x in c)
def novo(t,nome):
    src,out=t/nome/'fonte',t/nome/'site';out.mkdir(parents=True)
    for f,c in FONTE.items():(src/f).parent.mkdir(parents=True,exist_ok=True);(src/f).write_bytes(c if isinstance(c,bytes) else c.encode())
    return src,out

with tempfile.TemporaryDirectory() as tmp:
    t=Path(tmp)
    # publicação normal
    s,o=novo(t,'normal');antes=foto(s);r=publicar(s,o);ok('publicação normal sai com 0',r.returncode==0,r.stderr);v,l,x=le_sw(o)
    ok('gera exatamente os arquivos esperados',arqs(o)=={'index.html','sw.js','versoes.json',*SOLTOS,*(f'{v}/{f}' for f in('style.css','js/app.js','js/data/a.js'))},sorted(arqs(o)))
    ok('sw.js lista a versão inteira, com os hashes certos',integro(o) and set(l)=={k for k in arqs(o) if k.startswith('v-')}|{'index.html'},l)
    ok('sw.js lista o manifesto e os ícones',set(x)=={'app.webmanifest?v=2','icone-1.png','icone-2.png'},x)
    h=(o/'index.html').read_text();ok('index.html aponta só para a pasta da versão',f'href="{v}/style.css"' in h and f'src="{v}/js/app.js"' in h and '"style.css"' not in h and '"js/' not in h,h)
    ok('arquivos copiados sem alteração',all((o/f).read_bytes()==(s/f).read_bytes() for f in SOLTOS) and all((o/v/f).read_bytes()==(s/f).read_bytes() for f in('style.css','js/app.js','js/data/a.js')))
    ok('não mexe na origem',foto(s)==antes)
    a=foto(o);r=publicar(s,o);ok('publicar de novo sem mudar nada dá o mesmo site',r.returncode==0 and foto(o)==a,r.stderr)

    # versões novas e antigas
    vs=[v];htmls={v:(o/'index.html').read_text()};fotos={v:foto(o/v)}
    for i,f in enumerate(('style.css','js/data/a.js','js/app.js','style.css')):
        (o/'v-minha-pasta').mkdir(exist_ok=True);(o/'CNAME').write_text('site')
        if i==0:(o/'versoes.json').unlink() # site publicado antes de existir a lista: a anterior vem do sw.js
        if i==1:(o/'v-0123456789').mkdir() # sobra que não está na lista
        (s/f).write_text((s/f).read_text()+'/* mudou */');r=publicar(s,o);v=le_sw(o)[0]
        ok(f'{i+1}ª mudança ({f}): gera uma versão nova e íntegra',r.returncode==0 and v not in vs and integro(o),(v,r.stderr))
        vs.insert(0,v);htmls[v]=(o/'index.html').read_text();fotos[v]=foto(o/v);k=vs[:3]
        ok(f'{i+1}ª mudança: ficam a atual e até duas anteriores',lista(o)==k and pastas(o)=={*k,'v-minha-pasta'},(lista(o),pastas(o)))
        ok(f'{i+1}ª mudança: as pastas antigas não mudam e o index.html antigo acha tudo',all(foto(o/x)==fotos[x] and resolve(o,htmls[x]) for x in k))
    a=foto(o);r=publicar(s,o);ok('com três versões, publicar de novo não muda nada',r.returncode==0 and foto(o)==a,r.stderr)
    (s/'style.css').write_text((s/'style.css').read_text().removesuffix('/* mudou */'));r=publicar(s,o)
    ok('voltar a uma versão guardada a põe na frente, sem repetir',r.returncode==0 and lista(o)==[vs[1],vs[0],vs[2]] and integro(o) and all(foto(o/x)==fotos[x] for x in vs[:3]),lista(o))
    for ruim in('{','{"a":1}','[1,"../fora","v-ffffffffff"]'):
        (o/'versoes.json').write_text(ruim);r=publicar(s,o);ok(f'versoes.json estragado ({ruim}) é refeito',r.returncode==0 and lista(o)==[vs[1]] and integro(o),r.stderr)
    (o/vs[1]/'style.css').write_text('estragado');r=publicar(s,o);ok('pasta da versão estragada é refeita',r.returncode==0 and foto(o/vs[1])==fotos[vs[1]],r.stderr)
    (o/'.publicando'/'velho').mkdir(parents=True);r=publicar(s,o);ok('limpa a .publicando que sobrou',r.returncode==0 and not (o/'.publicando').exists(),r.stderr)
    ok('não apaga o que não é versão',(o/'CNAME').read_text()=='site' and (o/'v-minha-pasta').is_dir())

    # erros: param com 1, avisam e deixam o site byte a byte igual. A fonte também muda o CSS, então publicar mesmo assim apareceria
    def tira(f):return lambda s,o:(s/f).unlink()
    def troca(f,a,b):return lambda s,o:(s/f).write_text((s/f).read_text().replace(a,b))
    erros=[(f'sem o marcador {m}',troca('sw.js',m,'0'),m) for m in MARCAS]
    erros+=[('marcador repetido',troca('sw.js',MARCAS[0],MARCAS[0]+'+'+MARCAS[0]),MARCAS[0]),('sw.js já preenchido na origem',lambda s,o:shutil.copy(o/'sw.js',s/'sw.js'),'marcador')]
    erros+=[(f'sem {f}',tira(f),f) for f in('index.html','sw.js','style.css','js/app.js','app.webmanifest','icone-1.png','icone-2.png')]
    erros+=[('sw.js com erro de sintaxe',lambda s,o:(s/'sw.js').write_text((s/'sw.js').read_text()+'const = ;'),'sintaxe'),('nome de arquivo que não vira endereço',lambda s,o:(s/'js/a#b.js').write_text('1'),'a#b.js')]
    erros+=[('manifesto inválido',lambda s,o:(s/'app.webmanifest').write_text('{'),'JSON'),('manifesto sem ícones',lambda s,o:(s/'app.webmanifest').write_text('{}'),'ícones'),
            ('ícone com outro tamanho',lambda s,o:(s/'icone-1.png').write_bytes(png(5,4)),'5x4'),('ícone de vários tamanhos sem o certo',lambda s,o:(s/'icone-2.png').write_bytes(png(9,9)),'9x9'),
            ('PNG falso',lambda s,o:(s/'icone-1.png').write_text('não sou um PNG, mas tenho mais de 33 bytes'),'não é um PNG')]
    for i,(n,estraga,aviso) in enumerate(erros):
        s,o=novo(t,f'erro{i}');r=publicar(s,o);assert r.returncode==0,r.stderr
        a=foto(o);(s/'style.css').write_text('body{color:blue}');estraga(s,o);r=publicar(s,o)
        ok(f'{n}: para e não toca no site',r.returncode==1 and 'Nada foi publicado' in r.stderr and aviso in r.stderr and foto(o)==a,(r.returncode,r.stderr[-200:]))
    s,_=novo(t,'mesma');a=foto(s);r=publicar(s,s);ok('origem igual ao destino: para e não toca em nada',r.returncode==1 and foto(s)==a,r.stderr)

    for z in('any',None): # sem tamanho fixo declarado, qualquer dimensão serve
        s,o=novo(t,f'livre-{z}');(s/'app.webmanifest').write_text(json.dumps({'icons':[{'src':'icone-1.png',**({'sizes':z} if z else {})}]}))
        r=publicar(s,o);ok(f'ícone com sizes={z} publica',r.returncode==0 and integro(o),r.stderr)

    # falha no meio da troca (uma pasta no lugar de um arquivo): o site volta byte a byte
    for f in('icone-2.png','versoes.json','index.html','sw.js'):
        s,o=novo(t,'disco-'+f);publicar(s,o);(o/f).unlink();(o/f).mkdir();(o/'icone-1.png').write_text('antigo');a=foto(o)
        (s/'style.css').write_text('body{color:blue}');r=publicar(s,o)
        ok(f'falha ao trocar {f}: sai com 1 e o site volta igual',r.returncode==1 and 'O site voltou a ser como estava.' in r.stderr and foto(o)==a,(r.returncode,r.stderr[-200:]))

    # a fonte/ de verdade, copiada
    s,o=t/'real'/'fonte',t/'real'/'site';shutil.copytree(RAIZ/'fonte',s);o.mkdir();r=publicar(s,o)
    ok('a fonte/ do projeto publica íntegra',r.returncode==0 and integro(o),r.stderr)
    ok('nenhuma .publicando sobra',not list(t.rglob('.publicando')))
