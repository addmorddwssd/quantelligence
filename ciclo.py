"""Finite CPU proof-of-work exercise for disposable sessions."""
import os,struct,time
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey as Key
from cryptography.hazmat.primitives import serialization as ser
import ensayo_rules as r

def address(key):
    return r.address(key.public_key().public_bytes(ser.Encoding.Raw,ser.PublicFormat.Raw))

def rechazar(fn):
    try:fn()
    except ValueError:return
    raise RuntimeError("rechazo esperado")

def bloque(d,miner,tx=None):
    prev=d["blocks"][-1]
    cfg=d["config"]
    b=dict(height=prev["height"]+1,time=prev["time"]+1,version=r.BASE,
           bits=r.next_bits(cfg,prev),prev=prev["hash"],miner=miner,
           extra=os.urandom(8).hex(),nonce=0,tx=tx)
    prefix=r.header(cfg,b)[:-4]
    goal=r.target(b["bits"])
    for n in range(2000000):
        v=r.h2(prefix+struct.pack("<I",n))[::-1]
        if int.from_bytes(v,"big")<=goal:
            b.update(nonce=n,hash=v.hex())
            d["blocks"].append(b)
            return r.verify(d,cfg)
    raise RuntimeError("limite de ensayo")

