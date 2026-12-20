(() => {
  'use strict';
  const base58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

  function sizedBase58(value, bytes) {
    if (value.length < bytes || value.length > (bytes === 64 ? 88 : 44)) return false;
    let n = 0n;
    for (const ch of value) {
      const digit = base58.indexOf(ch);
      if (digit < 0) return false;
      n = n * 58n + BigInt(digit);
    }
    let length = value.match(/^1*/)[0].length;
    while (n > 0n) {
      n >>= 8n;
      ++length;
    }
    return length === bytes;
  }

  function units(value, eth) {
    const places = eth ? 18 : 9;
    if (value.length > 100 || !/^[0-9]+(?:\.[0-9]+)?$/.test(value)) return null;
    const [whole, fraction = ''] = value.split('.');
    if (fraction.length > places) return null;
    const n = BigInt(whole + fraction.padEnd(places, '0'));
    if (n === 0n || n >= (1n << (eth ? 256n : 64n))) return null;
    return n;
  }

  function decimal(amount, eth) {
    const places = eth ? 18 : 9;
    const digits = amount.toString().padStart(places + 1, '0');
    const fraction = digits.slice(-places).replace(/0+$/, '');
    return digits.slice(0, -places) + (fraction ? '.' + fraction : '') + (eth ? ' ETH' : ' SOL');
  }

  function sample(eth) {
    const id = eth ? '0x' + 'deadc0de'.repeat(8) : '3'.repeat(87);
    const to = eth ? '0x' + 'abcd'.repeat(10) : '4'.repeat(44);
    return [id, to, '0.125', id, to, eth ? '0.125000000000000001' : '0.125000001'];
  }

  function compare(raw, eth) {
    const errors = Array(6).fill('');
    const values = raw.map(x => x.trim());
    for (const i of [0, 3]) {
      if (eth) {
        if (!/^0x[0-9a-f]{64}$/i.test(values[i]) || /^0x0+$/i.test(values[i]))
          errors[i] = 'Enter a public transaction hash with 0x and 64 hex digits. The zero hash is a placeholder.';
        if (!/^0x[0-9a-f]{40}$/i.test(values[i+1]))
          errors[i+1] = 'Enter a receiving address with 0x and 40 hex digits.';
        values[i] = values[i].toLowerCase();
        values[i+1] = values[i+1].toLowerCase();
      } else {
        if (!sizedBase58(values[i], 64) || /^1+$/.test(values[i]))
          errors[i] = 'Enter the first public signature of the transaction, encoded in base58 (64 bytes).';
        if (!sizedBase58(values[i+1], 32))
          errors[i+1] = 'Enter a Solana receiving address encoded in base58 (32 bytes).';
      }
      values[i+2] = units(values[i+2], eth);
      if (values[i+2] === null)
        errors[i+2] = 'Use a positive ' + (eth ? 'ETH' : 'SOL') + ' amount within range, with a decimal point if needed and up to ' + (eth ? 18 : 9) + ' decimal places.';
    }
    if (errors.some(Boolean)) return { errors };
    const differences = [0, 1, 2].map(i => values[i] !== values[i+3]);
    const gap = values[2] - values[5];
    const demoID = sample(eth)[0];
    const demo = values[0] === demoID || values[3] === demoID;
    const pair = [values.slice(0,3).join('|'), values.slice(3).join('|')].sort().join(';');
    return { errors, differences, demo, pair, gap: gap ? decimal(gap < 0n ? -gap : gap, eth) : '' };
  }

  function attach(form, eth) {
    const fields = [...form.querySelectorAll('input')];
    const messages = [...form.querySelectorAll('.problem')];
    const result = form.querySelector('.comparison');
    const note = form.querySelector('.sample-note');
    const demo = form.querySelector('.example');
    let previous = '';

    function errors(list) {
      fields.forEach((field, i) => {
        messages[i].textContent = list[i] || '';
        if (list[i]) field.setAttribute('aria-invalid', 'true');
        else field.removeAttribute('aria-invalid');
      });
    }
    function edit() {
      result.hidden = true;
      demo.hidden = fields.some(field => field.value.length > 0);
      errors([]);
    }
    form.addEventListener('input', edit);
    form.addEventListener('reset', () => {
      previous = '';
      errors([]);
      note.hidden = result.hidden = true;
      demo.hidden = false;
    });
    function run() {
      const match = compare(fields.map(f => f.value), eth);
      errors(match.errors);
      const invalid = match.errors.findIndex(Boolean);
      if (invalid >= 0) {
        result.hidden = true;
        fields[invalid].focus();
        return;
      }
      const different = match.differences.some(Boolean);
      const synthetic = !note.hidden || match.demo;
      result.querySelector('h2').textContent = (synthetic ? 'Sample · ' : '') +
        (different ? 'The records differ' : 'All three fields match');
      result.querySelectorAll('dd').forEach((item, i) => {
        item.textContent = match.differences[i] ? 'Different' : 'Match';
        item.toggleAttribute('data-diff', match.differences[i]);
      });
      result.querySelector('.delta').textContent = match.gap ? 'Amount difference · ' + match.gap : '';
      result.hidden = false;
      result.focus();
      if (!synthetic && previous !== match.pair) {
        previous = match.pair;
        try {
          if (eth) window.qaiCount?.('eth');
          else window.qaiCount?.('sol');
        } catch { /* The comparison is independent of the usage counter. */ }
      }
    }
    demo.addEventListener('click', () => {
      if (fields.some(field => field.value.length > 0)) return;
      const data = sample(eth);
      fields.forEach((field, i) => { field.value = data[i]; });
      demo.hidden = true;
      note.hidden = false;
      run();
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      run();
    });
    window.addEventListener('pagehide', () => form.reset());
  }

  const ethForm = document.getElementById('eth');
  const solForm = document.getElementById('sol');
  const networks = document.querySelectorAll('#compare66 nav a');
  function selectNetwork() {
    const sol = location.hash === '#solana';
    ethForm.hidden = sol;
    solForm.hidden = !sol;
    networks.forEach(link => {
      if (link.hash === (sol ? '#solana' : '#ethereum')) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  attach(ethForm, true);
  attach(solForm, false);
  window.addEventListener('hashchange', selectNetwork);
  selectNetwork();
  document.getElementById('compat').hidden = true;
  document.getElementById('compare66').hidden = false;
})();
