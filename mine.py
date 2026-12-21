"""Quantelligence Q94. Explicit, finite CPU mining. No real assets."""
import argparse, sys, time, os, hashlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import lan, ciclo, ensayo_rules as r

def validate(doc):
    cfg=doc['config']
    r.require(cfg['profile']=='cpu' and cfg['plan']=='4m')
    r.require(len(doc['blocks'])==7)
    return r.verify(doc,cfg)

def main():
    parser=argparse.ArgumentParser(description='Quantelligence Q94 | CPU test only. No value.')
    parser.add_argument('mode',choices=['solo','host','join','check','test'],nargs='?',default='solo')
    parser.add_argument('file',nargs='?',type=Path)
    opt=parser.parse_args()
    print('Q94 | Experimental CPU mining / Prueba CPU sin valor economico',flush=True)
    if opt.mode=='check':
        if not opt.file:parser.error('check requires a JSON file')
        doc=r.read(opt.file)
    elif opt.mode=='solo':
        key=ciclo.Key.generate()
        addr=ciclo.address(key)
        cfg=r.network(ciclo.address(ciclo.Key.generate()),start=int(time.time())-90)
        doc=dict(config=cfg,blocks=[r.genesis(cfg)])
        for i in range(6):
            ciclo.bloque(doc,addr)
            b=doc['blocks'][-1]
            print('Block %d/6 | %s'%(b['height'],b['hash']),flush=True)
        print('Test balance / saldo simulado:',r.amount(validate(doc).balances[addr]))
    elif opt.mode=='test':
        doc=lan.demo()
        print('Loopback test only. Modified history rejected.')
    else:
        entries=[]
        doc=lan.network(opt.mode=='host',entries)
        for msg in entries:print(msg)
    validate(doc)
    raw=r.data(doc)
    print('History SHA256',hashlib.sha256(raw).hexdigest())
    if opt.mode not in ['check','test']:
        folder=Path.home()/'Quantelligence-Q94'
        folder.mkdir(exist_ok=True,mode=0o700)
        path=folder/(opt.mode+'-'+os.urandom(8).hex()+'.json')
        with path.open('xb') as f:f.write(raw)
        saved=r.read(path)
        r.require(saved==doc)
        validate(saved)
        print('File / archivo:',path)
    print('OK | Session finished. No cash value. No persistent keys.')

if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:sys.exit('Stopped.')
    except Exception as e:sys.exit('Session incomplete / sesion incompleta: '+type(e).__name__)
