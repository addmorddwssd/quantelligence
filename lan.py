import os,time,socket,ipaddress,hashlib,hmac,struct,copy,concurrent.futures
import ciclo,ensayo_rules as r
PORT=33990
def private(ip):
    x=ipaddress.IPv4Address(ip)
    r.require(any(x in ipaddress.ip_network(net) for net in ('192.168.0.0/16','10.0.0.0/8','172.16.0.0/12')))
    return str(x)
def exact(s,n):
    buf=bytearray()
    while len(buf)<n:
        part=s.recv(n-len(buf))
        if not part:raise EOFError()
        buf.extend(part)
    return bytes(buf)
class Channel:
    def __init__(self,s,secret,host):
        self.s=s
        self.i=0
        s.settimeout(25)
        nonce=os.urandom(32)
        s.sendall(nonce)
        peer=exact(s,32)
        self.key=hmac.digest(secret,b'Q94 LAN'+(nonce+peer if host else peer+nonce),'sha256')
        self.out=b'A' if host else b'B'
        self.inc=b'B' if host else b'A'
    def tag(self,who,data):
        return hmac.digest(self.key,who+struct.pack('!I',self.i)+data,'sha256')
    def send(self,x):
        raw=r.data(x)
        r.require(0<len(raw)<=16384)
        self.s.sendall(struct.pack('!I',len(raw))+self.tag(self.out,raw)+raw)
        self.i+=1
    def read(self):
        n=struct.unpack('!I',exact(self.s,4))[0]
        r.require(0<n<=16384)
        tag=exact(self.s,32)
        data=exact(self.s,n)
        r.require(hmac.compare_digest(self.tag(self.inc,data),tag),'codigo incorrecto')
        self.i+=1
        return r.parse(data)
def run(s,secret,host,log):
    c=Channel(s,secret,host)
    k=ciclo.Key.generate()
    me=ciclo.address(k)
    if host:
        other=c.read()
        r.public(other)
        cfg=r.network(ciclo.address(ciclo.Key.generate()),start=int(time.time())-120)
        c.send([me,cfg])
    else:
        c.send(me)
        other,cfg=c.read()
        r.public(other)
    r.ident(cfg)
    r.require(cfg['profile']=='cpu' and cfg['plan']=='4m' and len({me,other,cfg['reserve']})==3)
    r.require(abs(int(time.time())-cfg['start']-120)<100,'revisar hora')
    d=dict(config=cfg,blocks=[r.genesis(cfg)])
    log.append('Sesion autenticada. Genesis '+r.ident(cfg))
    for h in range(1,7):
        mine=(h%2==1)==host
        sender,to=(me,other) if mine else (other,me)
        tx=None
        if h>=3:
            tx=dict(network=r.ident(cfg),sender=sender,recipient=to,units=h*10,sequence=(h-1)//2)
        if mine:
            if tx:tx['sig']=k.sign(r.tx_message(tx)).hex()
            ciclo.bloque(d,me,tx)
            c.send(d['blocks'][-1])
        else:
            b=c.read()
            r.require(b['miner']==other)
            if tx:
                r.require(b['tx']==dict(tx,sig=b['tx']['sig']))
            else:r.require(b['tx'] is None)
            d['blocks'].append(b)
        state=r.verify(d,cfg)
        if h>=3:
            ciclo.rechazar(lambda:r.tx_check(cfg,d['blocks'][-1]['tx'],state.balances,state.sequences))
        log.append('Altura %d | %s | bloque y saldo verificados'%(h,'CPU local' if mine else 'recibido'))
    r.require(state.sequences=={me:2,other:2})
    a,b=(me,other) if host else (other,me)
    for who,indices,delta in ((a,(1,3,5),20),(b,(2,4,6),-20)):
        r.require(state.balances[who]==sum(r.split(j,'4m')[0] for j in indices)+delta)
    digest=hashlib.sha256(r.data(d)).hexdigest()
    receipt=[digest,state.balances,state.sequences]
    if host:
        r.require(c.read()==receipt)
        c.send(receipt)
        r.require(c.read()==digest)
    else:
        c.send(receipt)
        r.require(c.read()==receipt)
        c.send(digest)
    log.append('Coinciden los historiales, saldos y secuencias. SHA256 '+digest)
    log.append('6 bloques CPU, 4 pagos firmados y 4 repeticiones rechazadas por este nodo. Claves desechables.')
    return d
def demo():
    with socket.socket() as server, socket.socket() as client:
        server.bind(('127.0.0.1',0))
        server.listen(1)
        client.connect(server.getsockname())
        key=os.urandom(16)
        with server.accept()[0] as s, concurrent.futures.ThreadPoolExecutor(1) as pool:
            f=pool.submit(run,s,key,True,[])
            d=run(client,key,False,[])
            r.require(d==f.result())
            bad=copy.deepcopy(d)
            bad['blocks'][-1]['nonce']^=1
            ciclo.rechazar(lambda:r.verify(bad,d['config']))
            return d
def network(host,log):
    if host:
        ips=sorted({ip for ip in socket.gethostbyname_ex(socket.gethostname())[2] if valid(ip)})
        ip=ips[0] if len(ips)==1 else private(input('IP privada de este PC '+str(ips)+': ').strip())
        with socket.socket() as server:
            server.bind((ip,PORT))
            server.listen(1)
            server.settimeout(300)
            key=os.urandom(16)
            print('En el otro PC elige 2. Copia esta invitacion privada (5 minutos):',flush=True)
            print(ip+'/'+key.hex(),flush=True)
            s,addr=server.accept()
            with s:
                private(addr[0])
                r.require(addr[0]!=ip)
                return run(s,key,True,log)
    ip,token=input('Pega la invitacion privada del otro PC: ').strip().split('/')
    key=bytes.fromhex(token)
    r.require(len(key)==16)
    with socket.create_connection((private(ip),PORT),timeout=10) as s:
        r.require(s.getsockname()[0]!=ip)
        return run(s,key,False,log)
def valid(ip):
    try:private(ip)
    except ValueError:return False
    return True
