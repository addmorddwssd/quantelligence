"""QAI-CPU-94. Standalone toy ledger. No public assets, keys or chain compatibility."""
from dataclasses import dataclass
import hashlib
import json
import re
import struct
import time
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from cryptography.exceptions import InvalidSignature

UNIT = 100_000_000
CAP = 21_000_000 * UNIT
ERA = 210_000
LIMIT = 256
MAX_FILE = 512 * 1024
BASE = 0x20000000
MASK = 0x1fffe000
DIFF1 = 0xffff << 208
SCHEME = 'QAI-CPU-94'
PLANS = ('10pct', '4m', '4m630')
PROFILES = {'cpu': 0x1f07ffff, 'asic': 0x1a7fff80}
# ASERT with a 10-minute target and a 1-hour half-life, lab anchor and easy bounds.


def require(ok, message='invalid'):
    if not ok:
        raise ValueError(message)


def uint(v, highest=0xffffffff):
    require(type(v) is int and 0 <= v <= highest, 'entero inválido')
    return v


def hexd(s, size):
    require(type(s) is str and len(s) == 2*size and re.fullmatch('[0-9a-f]+', s), 'hex inválido')
    return bytes.fromhex(s)


def exact(obj, fields):
    require(type(obj) is dict and obj.keys() == set(fields.split()), 'campos incorrectos')


def data(x):
    return json.dumps(x, sort_keys=True, ensure_ascii=True, separators=(',', ':'), allow_nan=False).encode()


def parse(raw):
    return _parse(raw, MAX_FILE)


MAX_HISTORY = 2 * 1024 * 1024


def read_history(path):
    """Solo archivos locales de historial. No amplía el tamaño de las tramas."""
    with path.open('rb') as f:
        return _parse(f.read(MAX_HISTORY+1), MAX_HISTORY)


def _parse(raw, limit):
    require(len(raw) <= limit, 'límite de tamaño')
    def unique(pairs):
        obj = dict(pairs)
        require(len(obj) == len(pairs), 'campo duplicado')
        return obj
    def forbidden(_):
        raise ValueError('solo enteros')
    return json.loads(raw.decode('ascii'), object_pairs_hook=unique, parse_float=forbidden, parse_constant=forbidden)


def read(path):
    with path.open('rb') as f:
        return parse(f.read(MAX_FILE+1))


def sha(x):
    return hashlib.sha256(x).digest()


def h2(x):
    return sha(sha(x))


def address(pub):
    require(len(pub) == 32)
    return 'tq2_' + pub.hex() + sha(b'tq2'+pub)[:4].hex()


def public(addr):
    require(type(addr) is str and len(addr) == 76, 'dirección de laboratorio inválida')
    raw = hexd(addr[4:68], 32)
    require(addr == address(raw), 'comprueba la dirección tq2')
    return raw


def issued(h):
    """Round the cumulative geometric schedule once. No premine, no floating point."""
    uint(h)
    periods, i = divmod(h, ERA)
    if periods >= 51:
        return CAP
    return CAP - (CAP * (2*ERA-i) // ((2*ERA) << periods))


def split_total(h, plan):
    require(plan in PLANS)
    total = issued(h)
    if plan == '4m630':
        # Optional, disclosed cap reached after three complete test-model eras.
        reserve = min(total,issued(3*ERA))*(4_000_000*UNIT)//issued(3*ERA)
    else:
        reserve = total*4//21 if plan == '4m' else total//10
    return total-reserve, reserve


def split(h, plan):
    return tuple(a-b for a,b in zip(split_total(h,plan), split_total(max(h-1,0),plan)))


def amount(n):
    return f'{n//UNIT}.{n%UNIT:08d}'


def compact(n):
    require(0 < n < 1<<256)
    size = (n.bit_length()+7)//8
    word = (n << 24) >> (8*size)
    if word & 0x800000:
        word >>= 8
        size += 1
    return (size << 24) | word


def target(bits):
    uint(bits)
    size, word = bits >> 24, bits & 0xffffff
    require(1 <= size <= 33 and 0 < word < 0x800000)
    n = (word << (8*size)) >> 24
    require(compact(n) == bits, 'nBits no canónico')
    return n


def next_bits(cfg, prev):
    start = target(PROFILES[cfg['profile']])
    drift = prev['time']-cfg['start']-prev['height']*600
    exponent = (abs(drift)*65536//3600) * (-1 if drift < 0 else 1)
    whole, f = divmod(exponent, 65536)
    # ASERT integer polynomial. Work limited for this closed experiment.
    scale = 65536 + ((195766423245049*f+971821376*f*f+5127*f*f*f+(1<<47)) >> 48)
    shifted = (start*scale) >> (16-max(-8,min(3,whole)))
    return compact(min(start*4,max(start//32,shifted)))


def network(owner, plan='4m', profile='cpu', start=None):
    cfg = dict(protocol=SCHEME, reserve=owner, plan=plan, profile=profile,
               start=int(time.time())-1 if start is None else start)
    ident(cfg)
    return cfg


def ident(cfg):
    exact(cfg,'protocol reserve plan profile start')
    require(cfg['protocol']==SCHEME and cfg['profile'] in PROFILES and cfg['plan'] in PLANS)
    public(cfg['reserve'])
    require(uint(cfg['start']) > 0)
    return sha(b'QAI2-GENESIS\0'+data(cfg)).hex()


def genesis(cfg):
    # The genesis is a configuration checkpoint. It has no proof or subsidy.
    return dict(height=0, time=cfg['start'], hash=ident(cfg))


def coinbase(cfg, height, miner):
    pay, held = split(height,cfg['plan'])
    h = height.to_bytes((height.bit_length()+8)//8,'little')
    script = bytes([len(h)])+h+b'\x04QAI2\x20'+bytes.fromhex(ident(cfg))+b'\x08'
    # Final script push = extraNonce1 and extraNonce2. Outputs are lab commitments.
    pre = b'\x01\0\0\0\x01' + bytes(32) + b'\xff'*4 + bytes([len(script)+8])+script
    post = b'\xff'*4+b'\x02'
    for number,who in ((pay,miner),(held,cfg['reserve'])):
        post += struct.pack('<Q',number)+b'\x22\x6a\x20'+public(who)
    return pre,post+bytes(4)


def tx_message(tx):
    return b'QAI2-TEST-TRANSFER\0'+data({k:v for k,v in tx.items() if k != 'sig'})


def branches(tx):
    return [] if tx is None else [h2(b'QAI2-TRANSFER\0'+data(tx))]


def header(cfg, b):
    left,right = coinbase(cfg,b['height'],b['miner'])
    root = h2(left+hexd(b['extra'],8)+right)
    for branch in branches(b['tx']):
        root = h2(root+branch)
    return (struct.pack('<I',b['version']) + hexd(b['prev'],32)[::-1] + root
            + struct.pack('<III', b['time'], b['bits'], b['nonce']))


def tx_check(cfg, tx, balances, sequences):
    exact(tx,'network sender recipient units sequence sig')
    require(tx['network']==ident(cfg),'otra red')
    sender = tx['sender']
    key = Ed25519PublicKey.from_public_bytes(public(sender))
    public(tx['recipient'])
    require(sender!=tx['recipient'],'mismo origen y destino')
    require(0 < uint(tx['units'], CAP) <= balances.get(sender,0), 'saldo de prueba insuficiente')
    require(uint(tx['sequence']) == 1+sequences.get(sender,0),'secuencia o repetición')
    try:
        key.verify(hexd(tx['sig'],64), tx_message(tx))
    except InvalidSignature:
        raise ValueError('firma incorrecta') from None


@dataclass
class State:
    balances: dict
    sequences: dict
    work: int
    rank: tuple


def verify(doc, trusted, now=None):
    exact(doc,'config blocks')
    require(ident(doc['config'])==ident(trusted),'configuración ajena')
    cfg = trusted
    now = int(time.time()) if now is None else now
    chain = doc['blocks']
    require(type(chain) is list and 1 <= len(chain) <= LIMIT+1,'longitud incorrecta')
    require(data(chain[0])==data(genesis(cfg)) and cfg['start']<=now+3,'génesis o reloj incorrecto')
    prev = chain[0]
    state = initial(prev)
    for b in chain[1:]:
        state = advance(cfg, prev, state, b, now)
        prev = b
    return state


def initial(genesis_block):
    return State({}, {}, 0, (0, -int(genesis_block['hash'], 16)))


def advance(cfg, prev, state, b, now):
    """Apply one block to an already verified parent. The caller retains the old state."""
    h = prev['height'] + 1
    balances, seq, work = state.balances.copy(), state.sequences.copy(), state.work
    exact(b,'height time version bits hash prev miner extra nonce tx')
    require(uint(b['height'])==h and b['prev']==prev['hash'],'enlace incorrecto')
    require(prev['time'] < uint(b['time']) <= now+3,'hora de bloque incorrecta')
    require(uint(b['version']) & ~MASK == BASE,'versión incorrecta')
    require(uint(b['bits'])==next_bits(cfg,prev),'dificultad incorrecta')
    uint(b['nonce'])
    hexd(b['hash'],32)
    proof = h2(header(cfg,b))
    goal = target(b['bits'])
    require(proof[::-1].hex()==b['hash'] and int.from_bytes(proof,'little')<=goal,'prueba de trabajo inválida')
    work += (1<<256)//(1+goal)
    tx = b['tx']
    if tx is not None:
        tx_check(cfg,tx,balances,seq)
        a,z = tx['sender'],tx['recipient']
        balances[a] -= tx['units']
        balances[z] = balances.get(z,0)+tx['units']
        seq[a] = tx['sequence']
    for who,n in zip((b['miner'],cfg['reserve']),split(h,cfg['plan'])):
        balances[who] = balances.get(who,0)+n
    require(sum(balances.values())==issued(h) and issued(h)<=CAP)
    return State(balances, seq, work, (work, -int(b['hash'], 16)))
