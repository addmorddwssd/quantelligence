/* Local public address format checks. No address lookup or recipient verification. */
(() => {
  'use strict';
  const base58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const fail = reason => ({ok:false, reason});
  const pass = (type, zero) => ({ok:true, type, zero});

  // Canonical encodings of all-zero payloads. Compare only after address87 validates
  // the checksum, format and network. Base58 is case-sensitive, Bech32 is not.
  const btcZero = new Set([
    '1111111111111111111114oLvT2',
    '31h1vYVSYuKP6AhS86fbRdMw9XHieotbST',
    'bc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq9e75rs',
    'bc1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqthqst8',
    'bc1pqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqpqqenm'
  ]);

  async function bitcoin(text) {
    try {
      const result = await window.QAIAddress87.check(text);
      if (!result.ok) return result;
      const canonical = /^bc1/i.test(text) ? text.toLowerCase() : text;
      return pass(result.type, btcZero.has(canonical));
    } catch {
      return fail('unavailable');
    }
  }

  // As in compare/records87.js, count the leading zero bytes separately.
  function solana(text) {
    if (text.length < 32 || text.length > 44) return fail('format');
    let value = 0n;
    for (const ch of text) {
      const digit = base58.indexOf(ch);
      if (digit < 0) return fail('format');
      value = value * 58n + BigInt(digit);
    }
    const zero = value === 0n;
    let bytes = text.match(/^1*/)[0].length;
    while (value > 0n) {
      bytes++;
      value >>= 8n;
    }
    return bytes === 32 ? pass('32-byte address', zero) : fail('format');
  }

  async function check(network, text) {
    if (network !== 'btc' && network !== 'eth' && network !== 'sol') return fail('unsupported');
    if (typeof text !== 'string' || !text.length || text.length > 90 || /[^A-Za-z0-9]/.test(text))
      return fail('format');
    if (network === 'btc') return bitcoin(text);
    if (network === 'sol') return solana(text);
    // Ethereum syntax only. The capitalization checksum (EIP-55) is not checked.
    if (!/^0x[0-9a-fA-F]{40}$/.test(text)) return fail('format');
    return pass('20-byte address', /^0x0{40}$/.test(text));
  }

  window.QAIFormat88 = Object.freeze({ check });
})();
