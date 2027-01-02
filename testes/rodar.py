# Roda todos os testes contra a pasta fonte/ (dados inventados, nuvem de mentira). Uso: python3 testes/rodar.py
# Precisa de: pip install playwright pillow openpyxl && playwright install chromium; e do node, para o publicar
import subprocess,sys,os,time
D=os.path.dirname(os.path.abspath(__file__));bad=0
for t in('publicar','versoes','copias','backup','artistas','adicionar','recentes','contas','entrar','salvou','excluir','perdas','auditoria','abas','spotify','tabela','playlists','duracoes','ranking','modoprint','biblioteca','tres','painel','cai','abrir','globo','piscar'):
    t0=time.time();r=subprocess.run([sys.executable,t+'.py'],cwd=D,capture_output=True,text=True,timeout=600);o=r.stdout
    f=[l for l in o.splitlines() if l.startswith('FALHA')];ok=not f and not r.returncode;bad+=not ok
    print(f"{'OK   ' if ok else 'FALHA'} {t}: {o.count('OK   ')} conferências, {time.time()-t0:.0f} s");[print('     ',l[:300]) for l in f]
    if r.returncode and not f:print(r.stderr[-800:])
sys.exit(bool(bad))
