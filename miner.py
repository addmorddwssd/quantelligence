"""Quantelligence Q95 public testnet. One bounded mining session per launch."""
import hashlib,json,os,secrets,sys,time,urllib.request,urllib.error,datetime
from pathlib import Path
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey,Ed25519PublicKey
from cryptography.hazmat.primitives import serialization
from cryptography.exceptions import InvalidSignature

API='https://cfouzxvxxnescntwyoeh.supabase.co/functions/v1/q95-testnet'
GENESIS='80149fb7a1281a9a1b66fca0c4f3c115d06db48d6ab4c36926bff6f1eb4be5de'
NET='Q95-test-v1'
def require(ok):
    if not ok:raise ValueError('Invalid response or chain / respuesta o cadena incorrecta')
def api(start=None,body=None):
    url=API if start is None else API+'?start='+str(start)
    data=None if body is None else json.dumps(body).encode()
    req=urllib.request.Request(url,data=data,headers={'Content-Type':'application/json','Cache-Control':'no-cache','User-Agent':'Quantelligence-Q95/1'})
    with urllib.request.urlopen(req,timeout=15) as res:
        require(res.geturl()==url)
        raw=res.read(100001)
        require(len(raw)<=100000)
        return json.loads(raw)
def prefix(h,prev,who):return f'{NET}|{h}|{prev}|{who}|'.encode('ascii')
def verify(block,height,prev):
    require(block['height']==height and type(block['height']) is int and block['prev']==prev)
    for k,n in [('hash',64),('miner',64),('nonce',16),('sig',128)]:
        x=block[k]
        require(type(x) is str and len(x)==n and bytes.fromhex(x).hex()==x)
    msg=prefix(height,prev,block['miner'])+block['nonce'].encode('ascii')
    require(hashlib.sha256(msg).hexdigest()==block['hash'] and block['hash'].startswith('00000'))
    Ed25519PublicKey.from_public_bytes(bytes.fromhex(block['miner'])).verify(bytes.fromhex(block['sig']),msg)
    return block['hash']
def sync(chain):
    for _ in range(102):
        page=api(len(chain))
        tip=page['tip']
        require(page['network']==NET and page['limit']==10000 and len(chain)-1<=tip['height']<=10000)
        require(len(page['blocks'])<=100)
        for block in page['blocks']:
            chain.append(verify(block,len(chain),chain[-1]))
        if len(chain)==tip['height']+1:
            require(chain[-1]==tip['hash'] and 0<=page['wait']<=15)
            return page
        require(page['blocks'])
    raise ValueError('Sync limit')
def mine(chain,key,deadline):
    who=key.public_key().public_bytes(serialization.Encoding.Raw,serialization.PublicFormat.Raw).hex()
    h=len(chain)
    base=prefix(h,chain[-1],who)
    n=secrets.randbits(63)
    while time.monotonic()<deadline:
        for i in range(n,n+10000):
            nonce=f'{i:016x}'
            msg=base+nonce.encode()
            proof=hashlib.sha256(msg).digest()
            if proof[:2]==b'\0\0' and proof[2]<16:
                return dict(h=h,parent=chain[-1],who=who,n=nonce,signature=key.sign(msg).hex()),proof.hex()
        n+=10000
    raise TimeoutError('CPU time limit')
def run(log):
    chain=[GENESIS]
    key=Ed25519PrivateKey.generate()
    check=sys.argv[1:]==['--check']
    require(check or not sys.argv[1:])
    deadline=time.monotonic()+120
    for _ in range(6):
        page=sync(chain)
        log('Verified height / Altura verificada %d | %s'%(len(chain)-1,chain[-1]))
        if check or len(chain)>10000:return
        if time.monotonic()>=deadline:break
        time.sleep(page['wait'])
        log('Mining / Minando en CPU...')
        body,proof=mine(chain,key,deadline)
        log('Candidate / Candidato '+proof)
        result=api(body=body)['result']
        require(result in ('accepted','stale','wait'))
        if result=='accepted':
            sync(chain)
            require(len(chain)>body['h'] and chain[body['h']]==proof)
            log('ACCEPTED / ACEPTADO | Q95 #%d | %s'%(body['h'],proof))
            return
        log('Retry / Nuevo intento: '+result)
    raise TimeoutError('Session ended without confirmed block')
if __name__=='__main__':
    lines=[]
    def log(s):
        lines.append(s)
        print(s,flush=True)
    code=0
    log('Q95 | PUBLIC TESTNET / RED DE PRUEBA | No monetary value / Sin valor economico')
    try:run(log)
    except KeyboardInterrupt:code=1; log('Stopped / Detenido')
    except Exception as e:
        code=1
        log('INCOMPLETE / SIN CONFIRMAR | '+type(e).__name__+' '+str(e)[:120])
    folder=Path.home()/'Downloads'
    try:
        folder.mkdir(exist_ok=True)
        path=folder/('Q95-Informe-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')+'.txt')
        path.write_text('\n'.join(lines)+'\n',encoding='utf-8-sig')
        print(path)
    except OSError:print('Report unavailable / No se pudo guardar el informe')
    sys.exit(code)
