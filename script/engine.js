/* Calk:Magin 2.1.1 — based on Calk:Magin by Giuseppe Guida (Imaginweb), 2007–2017.
 * GPL-3.0; see LICENSE. No browser dependencies. */
(function (root) {
  'use strict';
  const MODES = ['normal', 'scientific', 'expression', 'list'];
  const OPS = ['+', '-', '*', '/', '='];
  const MAX = 512;
  const numberPattern = /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/i;
  // Round the decimal representation, not the underlying binary fraction.
  // Ties (exactly 5) round away from zero, e.g. 1.315 -> 1.32 and -1.315 -> -1.32.
  // BigInt is used only for the decimal digit carry, not for the arithmetic engine.
  function decimalFixed(value, places) {
    const source = String(value);
    const m = source.match(/^([+-]?)([0-9]*)(?:\.([0-9]*))?(?:e([+-]?[0-9]+))?$/i);
    if (!m || !(m[2] || m[3]) || !Number.isFinite(Number(source)) ||
        !Number.isInteger(places) || places < 0 || places > 5)
      throw new Error('Arrotondamento non valido.');
    const whole = m[2], fraction = m[3] || '';
    const original = whole + fraction;
    const digits = original.replace(/^0+/, '');
    if (!digits) return places ? '0.' + '0'.repeat(places) : '0';
    const point = whole.length + Number(m[4] || 0) - (original.length - digits.length);
    const cut = point + places;
    let scaled;
    if (cut < 0) scaled = '0';
    else if (cut === 0) scaled = digits[0] >= '5' ? '1' : '0';
    else if (cut >= digits.length) scaled = digits.padEnd(cut, '0');
    else {
      scaled = digits.slice(0, cut);
      if (digits[cut] >= '5') scaled = String(BigInt(scaled) + 1n);
    }
    const sign = m[1] === '-' && scaled !== '0' ? '-' : '';
    if (!places) return sign + scaled;
    scaled = scaled.padStart(places + 1, '0');
    return sign + scaled.slice(0, -places) + '.' + scaled.slice(-places);
  }
  const round = n => {
    if (!Number.isFinite(n)) throw new Error('Risultato non finito: verifica i dati.');
    return Number(decimalFixed(n, 5)) || 0;
  };
  function evaluate(source) {
    const s = String(source).trim().replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (!s || s.length > MAX) throw new Error('Espressione vuota o troppo lunga.');
    let i = 0;
    const skip = () => { while (/\s/.test(s[i] || '') && i < s.length) i++; };
    const peek = () => { skip(); return s[i]; };
    const take = () => { skip(); return s[i++]; };
    function primary() {
      if (peek() === '(') {
        take();
        const n = sum();
        if (take() !== ')') throw new Error('Parentesi non bilanciate.');
        return n;
      }
      const m = s.slice(i).match(numberPattern);
      if (!m) throw new Error('Numero o espressione non valida.');
      i += m[0].length;
      const n = Number(m[0]);
      if (!Number.isFinite(n)) throw new Error('Numero troppo grande.');
      return n;
    }
    function power() {
      const n = primary();
      if (peek() !== '^') return n;
      take();
      const out = n ** unary();
      if (!Number.isFinite(out)) throw new Error('Potenza non valida o troppo grande.');
      return out;
    }
    function unary() {
      if (peek() === '+') { take(); return unary(); }
      if (peek() === '-') { take(); return -unary(); }
      return power();
    }
    function product() {
      let n = unary();
      while (['*', '/', '%'].includes(peek())) {
        const op = take(), r = unary();
        if ((op === '/' || op === '%') && r === 0) throw new Error('Divisione per zero.');
        n = op === '*' ? n * r : op === '/' ? n / r : n % r;
        if (!Number.isFinite(n)) throw new Error('Risultato non finito.');
      }
      return n;
    }
    function sum() {
      let n = product();
      while (['+', '-'].includes(peek())) {
        const op = take(), r = product();
        n = op === '+' ? n + r : n - r;
        if (!Number.isFinite(n)) throw new Error('Risultato non finito.');
      }
      return n;
    }
    const result = sum();
    if (peek() !== undefined || !Number.isFinite(result)) throw new Error('Espressione non valida.');
    return result;
  }

  function fresh() {
    return { mode: 'normal', total: null, pending: '', previous: '', count: 0, rows: [], entry: '', note: '' };
  }
  function commit(state, entry, op) {
    if (!OPS.includes(op)) throw new Error('Operatore non valido.');
    const { mode } = state;
    let raw = String(entry).trim().replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (!raw) raw = state.pending ? state.previous : String(state.total ?? 0);
    if (mode === 'expression' && op !== '=') throw new Error('Conferma l’espressione con =.');
    const plain = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
    const group = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:\s*[*\/]\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)*$/i;
    if ((mode === 'normal' || mode === 'list') && !plain.test(raw)) throw new Error('Inserisci un solo numero.');
    if (mode === 'scientific' && !group.test(raw)) throw new Error('Completa il gruppo di moltiplicazioni o divisioni.');
    const operand = evaluate(raw);
    let result = operand;
    const carry = state.pending && mode !== 'expression';
    if (carry) {
      // Preserve the original calculator's left-to-right accumulation and scientific grouping.
      result = ({ '+': () => state.total + operand, '-': () => state.total - operand,
        '*': () => state.total * operand, '/': () => { if (!operand) throw new Error('Divisione per zero.'); return state.total / operand; } })[state.pending]();
    }
    result = round(result);
    // Mutate only after validation; an invalid operation leaves the tape intact.
    state.count = (carry ? state.count : 0) + 1;
    state.rows.push({ kind: 'operation', raw, op, note: state.note || '' });
    state.note = '';
    state.total = result;
    state.previous = raw;
    state.pending = op === '=' ? '' : op;
    state.entry = '';
    if (op === '=') {
      state.rows.push({ kind: 'total', raw: String(result), op: '', note: '' }, { kind: 'separator' });
    }
    return result;
  }

  function addNote(state, text) {
    const note = String(text).trim();
    if (!note) return;
    if (note.length > 500) throw new Error('La nota può contenere al massimo 500 caratteri.');
    const combined = [state.note, note].filter(Boolean).join(' · ');
    if (combined.length > 500) throw new Error('Le note della riga superano i 500 caratteri.');
    state.note = combined;
  }

  const settingsDefaults = { format: 'it', grouping: true, decimals: 'auto', autosave: true };
  function separators(opts = settingsDefaults) {
    return { decimal: opts.format === 'it' ? ',' : '.',
      group: opts.format === 'it' ? '.' : opts.format === 'original' ? "'" : ',' };
  }
  // Format the editing buffer without rounding, preserving every raw character and
  // a mapping between the raw caret and the rendered caret (including grouping).
  function entryProjection(raw, opts = settingsDefaults) {
    raw = String(raw);
    const { decimal, group } = separators(opts);
    const insertBefore = new Set();
    const isMath = /^[0-9eE+*/%^().,\s-]*$/.test(raw);
    if (isMath && opts.grouping) {
      for (const match of raw.matchAll(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/gi)) {
        const whole = match[0].split(/[.e]/i)[0];
        for (let k = whole.length - 3; k > 0; k -= 3) insertBefore.add(match.index + k);
      }
    }
    let text = '';
    const rawToDisplay = [0], displayToRaw = [0];
    for (let i = 0; i < raw.length; i++) {
      if (insertBefore.has(i)) {
        text += group;
        displayToRaw.push(i);
        rawToDisplay[i] = text.length;
      }
      text += isMath && raw[i] === '.' ? decimal : raw[i];
      displayToRaw.push(i + 1);
      rawToDisplay[i + 1] = text.length;
    }
    return { text, rawToDisplay, displayToRaw };
  }
  // Accept a localized, possibly grouped pasted number or mathematical expression.
  // Keyboard decimal keys are handled separately and are never mistaken for grouping.
  function parseEntry(text, opts = settingsDefaults) {
    const { decimal, group } = separators(opts);
    text = String(text).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    if (!/^[0-9eE+*/%^().,'\s-]*$/.test(text)) return text;
    const escape = c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const grouped = new RegExp('^[1-9][0-9]{0,2}(?:' + escape(group) + '[0-9]{3})+(?:' + escape(decimal) + '[0-9]*)?(?:e[+-]?[0-9]+)?$', 'i');
    return text.replace(/[0-9.,']+(?:e[+-]?[0-9]+)?/gi, token => {
      if (opts.grouping && grouped.test(token)) token = token.split(group).join('');
      return token.replace(/,/g, '.');
    });
  }
  function formatRaw(raw, opts = settingsDefaults, fixed = false) {
    const { decimal, group } = separators(opts);
    const formatted = String(raw).replace(/(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/gi, token => {
      if (fixed && opts.decimals !== 'auto' && Number.isFinite(Number(token))) {
        token = Math.abs(Number(token)) >= 1e21
          ? Number(token).toString() : decimalFixed(token, Number(opts.decimals));
      }
      if (/e/i.test(token)) return token.replace('.', decimal);
      let [whole, fraction] = token.split('.');
      whole = whole || '0';
      if (opts.grouping) whole = whole.replace(/\B(?=(\d{3})+(?!\d))/g, group);
      return whole + (fraction === undefined ? '' : decimal + fraction);
    });
    return fixed && opts.decimals !== 'auto' && /^-0(?:[.,]0+)?$/.test(formatted)
      ? formatted.slice(1) : formatted;
  }
  function displayTotal(state, opts = settingsDefaults) {
    return formatRaw(String(state.total ?? 0), opts, true);
  }
  function copyTotal(state, opts = settingsDefaults) {
    return displayTotal(state, { ...opts, grouping: false });
  }
  function tapeText(state, opts = settingsDefaults) {
    const rows = state.rows.map(row => row.kind === 'separator' ? row : {
      kind: row.kind, note: row.note || '', amount: formatRaw(row.raw, opts, true), op: row.op || ''
    });
    const labelWidth = rows.reduce((max, r) => Math.max(max, r.note?.length || 0), state.note.length);
    const amountWidth = rows.reduce((max, r) => Math.max(max, r.amount?.length || 0), 16);
    const width = Math.max(24, labelWidth + (labelWidth ? 2 : 0) + amountWidth + 2);
    const lines = [];
    for (const r of rows) {
      if (r.kind === 'separator') { lines.push('-'.repeat(width)); continue; }
      if (r.kind === 'total') lines.push('─'.repeat(width));
      // Reserve exactly two columns for the operator for every row, including totals.
      lines.push(r.note + r.amount.padStart(width - 2 - r.note.length) + (r.op ? ' ' + r.op : ''));
    }
    if (state.note) lines.push(state.note);
    return lines.join('\n');
  }
  function tapeCSV(state) {
    // All user-entered text is quoted and formula injection is neutralized.
    const quote = value => '"' + String(value).replace(/"/g, '""') + '"';
    const safeText = value => /^[\s]*[=+\-@\t\r\n]/.test(value) ? "'" + value : value;
    const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
    const data = [['Tipo', 'Nota', 'Numero o espressione', 'Operatore']];
    for (const row of state.rows) {
      if (row.kind === 'separator') continue;
      data.push([row.kind === 'total' ? 'Totale' : 'Operazione', safeText(row.note || ''),
        numeric.test(row.raw) ? row.raw.replace('.', ',') : safeText(row.raw), safeText(row.op)]);
    }
    if (state.note) data.push(['Nota', safeText(state.note), '', '']);
    return '\uFEFF' + data.map(line => line.map(quote).join(';')).join('\r\n');
  }
  const api = { fresh, evaluate, commit, round, decimalFixed, addNote, formatRaw, displayTotal, copyTotal, entryProjection, parseEntry, tapeText, tapeCSV, settingsDefaults, MODES, OPS, MAX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CalkEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
