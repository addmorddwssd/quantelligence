/* Local address encoding checks only. No ownership or spendability check. */
(() => {
  'use strict';
  /*! Codec modules extracted from confirm83.js. Full notices follow below. */
  const { bech32, bech32m } = (() => {
    const be = {};
    "use strict";Object.defineProperty(be,"__esModule",{value:!0});be.bech32m=be.bech32=void 0;var ut="qpzry9x8gf2tvdw0s3jn54khce6mua7l",yn={};for(let e=0;e<ut.length;e++){let t=ut.charAt(e);yn[t]=e}function ge(e){let t=e>>25;return(e&33554431)<<5^-(t>>0&1)&996825010^-(t>>1&1)&642813549^-(t>>2&1)&513874426^-(t>>3&1)&1027748829^-(t>>4&1)&705979059}function hn(e){let t=1;for(let n=0;n<e.length;++n){let r=e.charCodeAt(n);if(r<33||r>126)return"Invalid prefix ("+e+")";t=ge(t)^r>>5}t=ge(t);for(let n=0;n<e.length;++n){let r=e.charCodeAt(n);t=ge(t)^r&31}return t}function Pt(e,t,n,r){let i=0,o=0,s=(1<<n)-1,u=[];for(let c=0;c<e.length;++c)for(i=i<<t|e[c],o+=t;o>=n;)o-=n,u.push(i>>o&s);if(r)o>0&&u.push(i<<n-o&s);else{if(o>=t)return"Excess padding";if(i<<n-o&s)return"Non-zero padding"}return u}function Ar(e){return Pt(e,8,5,!0)}function Ir(e){let t=Pt(e,5,8,!1);if(Array.isArray(t))return t}function Tr(e){let t=Pt(e,5,8,!1);if(Array.isArray(t))return t;throw new Error(t)}function mn(e){let t;e==="bech32"?t=1:t=734539939;function n(s,u,c){if(c=c||90,s.length+7+u.length>c)throw new TypeError("Exceeds length limit");s=s.toLowerCase();let l=hn(s);if(typeof l=="string")throw new Error(l);let f=s+"1";for(let a=0;a<u.length;++a){let y=u[a];if(y>>5!==0)throw new Error("Non 5-bit word");l=ge(l)^y,f+=ut.charAt(y)}for(let a=0;a<6;++a)l=ge(l);l^=t;for(let a=0;a<6;++a){let y=l>>(5-a)*5&31;f+=ut.charAt(y)}return f}function r(s,u){if(u=u||90,s.length<8)return s+" too short";if(s.length>u)return"Exceeds length limit";let c=s.toLowerCase(),l=s.toUpperCase();if(s!==c&&s!==l)return"Mixed-case string "+s;s=c;let f=s.lastIndexOf("1");if(f===-1)return"No separator character for "+s;if(f===0)return"Missing prefix for "+s;let a=s.slice(0,f),y=s.slice(f+1);if(y.length<6)return"Data too short";let d=hn(a);if(typeof d=="string")return d;let h=[];for(let b=0;b<y.length;++b){let _=y.charAt(b),H=yn[_];if(H===void 0)return"Unknown character "+_;d=ge(d)^H,!(b+6>=y.length)&&h.push(H)}return d!==t?"Invalid checksum for "+s:{prefix:a,words:h}}function i(s,u){let c=r(s,u);if(typeof c=="object")return c}function o(s,u){let c=r(s,u);if(typeof c=="object")return c;throw new Error(c)}return{decodeUnsafe:i,decode:o,encode:n,toWords:Ar,fromWordsUnsafe:Ir,fromWords:Tr}}be.bech32=mn("bech32");be.bech32m=mn("bech32m");
    return be;
  })();
  const base58 = (() => {
    function br(e){if(e.length>=255)throw new TypeError("Alphabet too long");let t=new Uint8Array(256);for(let l=0;l<t.length;l++)t[l]=255;for(let l=0;l<e.length;l++){let f=e.charAt(l),a=f.charCodeAt(0);if(t[a]!==255)throw new TypeError(f+" is ambiguous");t[a]=l}let n=e.length,r=e.charAt(0),i=Math.log(n)/Math.log(256),o=Math.log(256)/Math.log(n);function s(l){if(l instanceof Uint8Array||(ArrayBuffer.isView(l)?l=new Uint8Array(l.buffer,l.byteOffset,l.byteLength):Array.isArray(l)&&(l=Uint8Array.from(l))),!(l instanceof Uint8Array))throw new TypeError("Expected Uint8Array");if(l.length===0)return"";let f=0,a=0,y=0,d=l.length;for(;y!==d&&l[y]===0;)y++,f++;let h=(d-y)*o+1>>>0,b=new Uint8Array(h);for(;y!==d;){let C=l[y],v=0;for(let w=h-1;(C!==0||v<a)&&w!==-1;w--,v++)C+=256*b[w]>>>0,b[w]=C%n>>>0,C=C/n>>>0;if(C!==0)throw new Error("Non-zero carry");a=v,y++}let _=h-a;for(;_!==h&&b[_]===0;)_++;let H=r.repeat(f);for(;_<h;++_)H+=e.charAt(b[_]);return H}function u(l){if(typeof l!="string")throw new TypeError("Expected String");if(l.length===0)return new Uint8Array;let f=0,a=0,y=0;for(;l[f]===r;)a++,f++;let d=(l.length-f)*i+1>>>0,h=new Uint8Array(d);for(;f<l.length;){let C=l.charCodeAt(f);if(C>255)return;let v=t[C];if(v===255)return;let w=0;for(let E=d-1;(v!==0||w<y)&&E!==-1;E--,w++)v+=n*h[E]>>>0,h[E]=v%256>>>0,v=v/256>>>0;if(v!==0)throw new Error("Non-zero carry");y=w,f++}let b=d-y;for(;b!==d&&h[b]===0;)b++;let _=new Uint8Array(a+(d-b)),H=a;for(;b!==d;)_[H++]=h[b++];return _}function c(l){let f=u(l);if(f)return f;throw new Error("Non-base"+n+" character")}return{encode:s,decodeUnsafe:u,decode:c}}
    return br('123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz');
  })();

  const fail = reason => ({ ok: false, reason });
  const pass = type => ({ ok: true, type });

  // BIP 173 & 350. Reject invalid padding before classifying a witness program.
  function witness(text) {
    const old = bech32.decodeUnsafe(text);
    const decoded = old || bech32m.decodeUnsafe(text);
    if (!decoded || !decoded.words.length) return fail('format');
    const { prefix, words } = decoded;
    const version = words[0];
    if (version > 16 || (version === 0) !== Boolean(old)) return fail('format');
    const script = bech32.fromWordsUnsafe(words.slice(1));
    if (!script || script.length < 2 || script.length > 40) return fail('format');
    if (version === 0 && script.length !== 20 && script.length !== 32) return fail('format');
    if (prefix !== 'bc') return fail(prefix === 'tb' || prefix === 'bcrt' ? 'network' : 'format');
    if (version === 0) return pass(script.length === 20 ? 'P2WPKH' : 'P2WSH');
    if (version === 1 && script.length === 32) return pass('P2TR');
    return fail('unsupported');
  }

  // Base58Check. One version byte, 20 payload bytes, four checksum bytes.
  async function legacy(text) {
    if (text.length > 35) return fail('format');
    const decoded = base58.decodeUnsafe(text);
    if (!decoded || decoded.length !== 25 || base58.encode(decoded) !== text) return fail('format');
    let checksum;
    try {
      const subtle = window.crypto.subtle;
      const first = await subtle.digest('SHA-256', decoded.subarray(0, 21));
      checksum = new Uint8Array(await subtle.digest('SHA-256', first));
      if (checksum.length !== 32) return fail('unavailable');
    } catch {
      return fail('unavailable');
    }
    if (!decoded.subarray(21).every((byte, i) => byte === checksum[i])) return fail('format');
    if (decoded[0] === 0) return pass('P2PKH');
    if (decoded[0] === 5) return pass('P2SH');
    return fail('network');
  }

  async function check(text) {
    if (typeof text !== 'string' || text.length < 14 || text.length > 90 || /[^a-zA-Z0-9]/.test(text)) {
      return fail('format');
    }
    return /^(bc|tb|bcrt)1/i.test(text) ? witness(text) : legacy(text);
  }

  window.QAIAddress87 = Object.freeze({ check });
})();

/*!
base-x 5.0.1
The MIT License (MIT)

Copyright (c) 2018 base-x contributors
Copyright (c) 2014-2018 The Bitcoin Core developers

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


bech32 2.0.0
MIT License

Copyright (c) 2017 Pieter Wuille
Copyright (c) 2018 bitcoinjs contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

bs58 6.0.0
MIT License

Copyright (c) 2018 cryptocoinjs

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
