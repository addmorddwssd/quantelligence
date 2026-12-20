(()=>{const base95=new URL('../',document.currentScript.src);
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

  // Only identifiers distinguish the fixture. A real payment can have the same amount.
  function hasExample(raw, eth) {
    const [id, address] = sample(eth);
    return [0, 1, 3, 4].some(i => {
      const value = raw[i].trim();
      return (eth ? value.toLowerCase() : value) === (i % 3 ? address : id);
    });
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
    const demo = hasExample(raw, eth);
    const pair = [values.slice(0,3).join('|'), values.slice(3).join('|')].sort().join(';');
    return { errors, differences, demo, pair,
      direction:gap>0n?'lower':gap<0n?'higher':'',
      tiny:gap===1n||gap===-1n?(eth?'1 wei':'1 lamport'):'',
      formatted:[values[2],values[5]].map(v=>decimal(v,eth).split(' ')[0]),
      gap: gap ? decimal(gap < 0n ? -gap : gap, eth) : '' };
  }

  function nextCheck(raw, match, eth) {
    const [id, recipient, amount] = match.differences;
    const asset = eth ? 'ETH' : 'SOL';
    const identifier = eth ? 'transaction hash' : 'first transaction signature';
    if (!id && !recipient && !amount) {
      if (match.demo) return 'For a real transfer, check the transaction status independently using the ' + identifier + '.';
      return 'Use the ' + identifier + ' to check the transaction status independently on ' +
        (eth ? 'Ethereum.' : 'Solana.');
    }
    const checks = [];
    if (id) {
      checks.push('Recheck the ' + identifier + ' in each source.');
      if (!recipient && !amount) checks.push('The records may describe different transfers.');
    }
    if (recipient) {
      const address = i => eth ? raw[i].trim().toLowerCase() : raw[i].trim();
      const similar = window.QAIDetails83?.samePreview?.(address(1), address(4));
      checks.push(similar
        ? 'Check the middle characters against the recipient’s full address.'
        : 'Confirm the full receiving address with the intended recipient.');
    }
    if (amount) checks.push('Compare the unrounded ' + asset + ' amounts excluding network fees.');
    return checks.join(' ');
  }

  // The provider receives only the fields selected for this PDF. In particular,
  // never forward match.pair, the internal duplicate key containing both records.
  function transferReport(eth, values, match, guidance, full) {
    const { differences, gap, direction, formatted, demo } = match;
    const visible = full ? values : ['', '', formatted[0], '', '', formatted[1]];
    const report = window.QAIExport80.transfer(eth, visible, { differences, gap, direction }, demo);
    const comparison = report.sections[0];
    comparison.rows.push(['What to check', guidance]);
    if (!full) {
      report.title = 'Transfer summary';
      report.summary += ' Transaction IDs and addresses omitted.';
      const unit = eth ? ' ETH' : ' SOL';
      report.sections = [comparison, {
        title: 'Transfer amounts',
        rows: [['Record A', formatted[0] + unit], ['Record B', formatted[1] + unit]]
      }];
    }
    return report;
  }

  function reportOptions(form) {
    const panel = document.getElementById(form.id + '-pdf80');
    if (!panel || !window.QAIExport80 || !window.QAIReport80) return null;
    const button = panel.querySelector('button');
    const status = panel.querySelector('[role=status]');
    const scope = document.createElement('div');
    scope.className = 'scope88';
    const label = document.createElement('label');
    const option = document.createElement('input');
    const description = document.createElement('small');
    option.type = 'checkbox';
    option.id = form.id + '-include88';
    option.autocomplete = 'off';
    label.htmlFor = option.id;
    label.append(option, 'Include transaction ID and addresses');
    description.id = form.id + '-scope88';
    option.setAttribute('aria-describedby', description.id);
    button.setAttribute('aria-describedby', description.id);
    scope.append(label, description);
    panel.insertBefore(scope, button);

    const icon = button.querySelector('svg');
    function update() {
      status.textContent = '';
      description.textContent = option.checked
        ? 'The full PDF includes both records with their IDs and addresses. Review before sharing.'
        : 'The summary includes the network, both amounts and comparison results.';
      button.textContent = option.checked ? 'Download full PDF' : 'Download summary PDF';
      if (icon) button.prepend(icon);
    }
    function reset() {
      option.checked = false;
      update();
    }
    reset();
    option.addEventListener('change', update);
    window.addEventListener('hashchange', reset);
    const bind = window.QAIExport80.bind(panel.id);
    return { option, reset, bind };
  }

  function attach(form, eth) {
    const fields = [...form.querySelectorAll('.records input')];
    const messages = [...form.querySelectorAll('.problem')];
    const result = form.querySelector('.comparison');
    const note = form.querySelector('.sample-note');
    const demo = form.querySelector('.example');
    const own = form.querySelector('.own85');
    const exit = form.querySelector('.exit85');
    let loaded = false;
    function sampleState(synthetic, showingResult) {
      if (!synthetic) loaded = false;
      note.hidden = !synthetic;
      if (exit) exit.hidden = !loaded;
      if (own) own.hidden = !loaded || !showingResult;
    }
    function startOwn() {
      if (!loaded || form.hidden) return;
      form.reset();
      fields[0].focus();
    }
    own?.addEventListener('click', startOwn);
    exit?.addEventListener('click', startOwn);
    const detail=result.querySelector('.review83');
    const next = document.createElement('div');
    next.className = 'next87';
    next.id = form.id + '-next87';
    const heading = document.createElement('strong');
    heading.textContent = 'What to check';
    const advice = document.createElement('span');
    next.append(heading, advice);
    result.insertBefore(next, detail);
    result.setAttribute('aria-describedby', next.id);
    const pdf = reportOptions(form);
    let compared = null;
    function clearReview(){
      compared = null;
      pdf?.reset();
      pdf?.bind();
      advice.textContent = '';
      detail?.replaceChildren();
      result.querySelector('.delta').textContent='';
    }
    let previous = '';

    const blocked = new Set();
    function errors(list) {
      fields.forEach((field, i) => {
        const message = blocked.has(field)
          ? 'Field unchanged. Enter one value on a single line or clear the form.'
          : list[i] || '';
        messages[i].textContent = message;
        if (message) field.setAttribute('aria-invalid', 'true');
        else field.removeAttribute('aria-invalid');
      });
    }
    function edit() {
      clearReview();
      result.hidden = true;
      sampleState(hasExample(fields.map(field => field.value), eth), false);
      demo.hidden = fields.some(field => field.value.length > 0);
      errors([]);
    }
    // Single-line inputs can silently turn two pasted lines into one valid number.
    // Keep an unchanged, previously valid field out of comparisons until it is edited.
    fields.forEach((field, i) => {
      messages[i].setAttribute('aria-live', 'polite');
      function guard(event) {
        const data = event.clipboardData || event.dataTransfer;
        if (!/[\r\n\u2028\u2029\t]/.test(data?.getData('text/plain') || '')) return;
        event.preventDefault();
        blocked.add(field);
        edit();
        field.focus();
      }
      field.addEventListener('paste', guard);
      field.addEventListener('drop', guard);
    });
    form.addEventListener('input', event => {
      if (!fields.includes(event.target)) return;
      blocked.delete(event.target);
      edit();
    });
    form.addEventListener('change', event => {
      // A blur after submitting with Enter may commit a value already compared.
      const i = fields.indexOf(event.target);
      if (i >= 0 && compared && event.target.value !== compared[i]) edit();
    });
    form.addEventListener('reset', () => {
      blocked.clear();
      clearReview();previous = '';
      errors([]);
      sampleState(false, false);
      result.hidden = true;
      demo.hidden = false;
    });
    function run() {
      clearReview();
      const raw = fields.map(f => f.value);
      const match = compare(raw, eth);
      errors(match.errors);
      const invalid = fields.findIndex((field, i) => blocked.has(field) || match.errors[i]);
      if (invalid >= 0) {
        result.hidden = true;
        sampleState(hasExample(raw, eth), false);
        fields[invalid].focus();
        return;
      }
      const different = match.differences.some(Boolean);
      const synthetic = match.demo;
      sampleState(synthetic, true);
      result.querySelector('h2').textContent = (synthetic ? 'Sample · ' : '') +
        (different ? 'The records differ' : 'All three fields match');
      result.querySelectorAll('dd').forEach((item, i) => {
        item.textContent = match.differences[i] ? 'Different' : 'Match';
        item.toggleAttribute('data-diff', match.differences[i]);
      });
      result.querySelector('.delta').textContent = match.gap ? 'Amount difference · ' + match.gap : '';
      const guidance = nextCheck(raw, match, eth);
      advice.textContent = guidance;
      window.QAIDetails83?.render(detail,fields,match,eth);
      const delta=result.querySelector('.delta');
      if(match.gap&&delta.replaceChildren){
        const label=document.createElement('span');
        label.textContent='Amount difference';
        const number=document.createElement('span');
        number.textContent=match.gap;
        delta.replaceChildren(label,number);
      }
      compared = raw;
      pdf?.bind(() => {
        if (result.hidden || form.hidden || blocked.size || fields.some((field, i) => field.value !== raw[i])) {
          pdf.reset();
          return null;
        }
        return transferReport(eth, raw, match, guidance, pdf.option.checked === true);
      });
      result.hidden = false;
      result.focus({preventScroll:true});
      result.scrollIntoView?.({block:'start'});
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
      blocked.clear();
      const data = sample(eth);
      fields.forEach((field, i) => { field.value = data[i]; });
      demo.hidden = true;
      loaded = true;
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
    const link=document.getElementById('walk83');
    if(link)link.href=new URL('demo/index.html?network=',base95).href+(sol?'solana':'ethereum');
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

})();