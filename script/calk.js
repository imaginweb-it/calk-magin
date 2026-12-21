/* Calk:Magin 2.1.1 — Giuseppe Guida / Imaginweb (original), GPL-3.0 */
(() => {
  'use strict';
  const E = CalkEngine;
  const $ = id => document.getElementById(id);
  const entry = $('entry'), tape = $('nastro'), status = $('status');
  const STATE_KEY = 'calk-magin.v2.state', OPTIONS_KEY = 'calk-magin.v2.options';
  let state = E.fresh(), opts = { ...E.settingsDefaults }, available = true;
  try {
    const saved = JSON.parse(localStorage.getItem(OPTIONS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (['it','international','original'].includes(saved.format)) opts.format = saved.format;
      if (['auto','0','2','3','5'].includes(saved.decimals)) opts.decimals = saved.decimals;
      if (typeof saved.grouping === 'boolean') opts.grouping = saved.grouping;
      if (typeof saved.autosave === 'boolean') opts.autosave = saved.autosave;
    }
    const s = opts.autosave ? JSON.parse(localStorage.getItem(STATE_KEY) || 'null') : null;
    const validRow = r => r && (r.kind === 'separator' ||
      (['operation','total'].includes(r.kind) && typeof r.raw === 'string' && r.raw.length <= E.MAX &&
       typeof r.note === 'string' && r.note.length <= 500 && ['', ...E.OPS].includes(r.op)));
    if (s && E.MODES.includes(s.mode) && (s.total === null || Number.isFinite(s.total)) &&
      ['', '+', '-', '*', '/'].includes(s.pending) && (!s.pending || s.total !== null) &&
      typeof s.previous === 'string' && s.previous.length <= E.MAX &&
      Number.isSafeInteger(s.count) && s.count >= 0 && Array.isArray(s.rows) &&
      s.rows.every(validRow) && typeof s.entry === 'string' && s.entry.length <= E.MAX &&
      typeof s.note === 'string' && s.note.length <= 500) state = s;
  } catch { available = false; }

  // Migrate the ungrouped 2.0 input to a canonical decimal point.
  if (/^[0-9eE+*/%^().,\s-]*$/.test(state.entry)) state.entry = state.entry.replace(/,/g, ".");
  let projection = E.entryProjection(state.entry, opts);

  function store() {
    try {
      localStorage.setItem(OPTIONS_KEY, JSON.stringify(opts));
      if (opts.autosave) localStorage.setItem(STATE_KEY, JSON.stringify(state));
      else localStorage.removeItem(STATE_KEY);
      available = true;
    } catch { available = false; }
    $('storage-status').textContent = !available ? 'Salvataggio non disponibile' :
      opts.autosave ? 'Salvataggio locale attivo' : 'Salvataggio locale disattivato';
  }
  function message(text = '', error = false) {
    status.textContent = text;
    status.classList.toggle('error', error);
  }
  const symbols = { '*': '×', '/': '÷', '-': '−' };
  const displayOp = op => symbols[op] || op;
  function showTape(scroll = true) {
    tape.replaceChildren();
    if (!state.rows.length && !state.note) {
      const empty = document.createElement('p'); empty.className = 'empty';
      empty.textContent = 'Le operazioni verranno registrate qui.'; tape.append(empty);
    }
    for (const row of state.rows) {
      if (row.kind === 'separator') {
        const separator = document.createElement('div'); separator.className = 'separator cycle-separator'; tape.append(separator); continue;
      }
      if (row.kind === 'total') {
        const rule = document.createElement('div'); rule.className = 'separator total-separator'; tape.append(rule);
      }
      const line = document.createElement('div'); line.className = 'tape-row ' + row.kind;
      const note = document.createElement('span'); note.className = 'note'; note.textContent = row.note || ''; line.append(note);
      const amount = document.createElement('span'); amount.className = 'amount';
      amount.textContent = E.formatRaw(row.raw, opts, true);
      amount.title = 'Doppio clic o doppio tocco per riutilizzare';
      const reuse = () => { setEntry(row.raw); message('Valore recuperato dal nastro.'); };
      amount.addEventListener('dblclick', reuse);
      let lastTap = 0;
      amount.addEventListener('pointerup', event => {
        if (event.pointerType !== 'touch') return;
        const now = Date.now();
        if (now - lastTap < 350) { reuse(); lastTap = 0; } else lastTap = now;
      });
      const operator = document.createElement('span'); operator.className = 'tape-op'; operator.textContent = displayOp(row.op);
      line.append(amount, operator); tape.append(line);
    }
    if (state.note) {
      const pending = document.createElement('div'); pending.className = 'tape-row';
      const note = document.createElement('span'); note.className = 'note'; note.textContent = state.note;
      pending.append(note); tape.append(pending);
    }
    if (scroll) tape.scrollTop = tape.scrollHeight;
  }
  function showControls() {
    $('result').textContent = E.displayTotal(state, opts);
    $('count').textContent = '[' + String(state.count).padStart(2, '0') + ']';
    $('pending').textContent = state.pending ? 'Operatore: ' + displayOp(state.pending) : '';
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
    $('extra-keys').hidden = state.mode !== 'expression';
    $('note-form').hidden = state.mode !== 'list';
    $('decimal').textContent = opts.format === 'it' ? ',' : '.';
  }
  function render() { showTape(); showControls(); presentEntry(); store(); }
  function presentEntry(caret = state.entry.length) {
    projection = E.entryProjection(state.entry, opts);
    entry.value = projection.text;
    const pos = projection.rawToDisplay[Math.min(caret, state.entry.length)] ?? projection.text.length;
    entry.setSelectionRange(pos, pos);
    $('mobile-value').textContent = projection.text || '0';
    $('mobile-pending').textContent = state.pending ? displayOp(state.pending) : '→';
    $('mobile-value').scrollLeft = $('mobile-value').scrollWidth;
  }
  function setEntry(value, caret = value.length) {
    if (value.length > E.MAX) return;
    state.entry = value; presentEntry(caret); store();
  }
  function syncEntry() {
    // Fallback for non-keyboard replacements, autofill and paste by accessibility tools.
    const raw = E.parseEntry(entry.value, opts);
    setEntry(raw.length <= E.MAX ? raw : state.entry);
  }
  function setMode(mode) {
    if (!E.MODES.includes(mode)) return;
    state.mode = mode; showControls(); presentEntry(); store(); message();
  }
  function selection() {
    if (document.activeElement !== entry) return [state.entry.length, state.entry.length];
    return [projection.displayToRaw[entry.selectionStart] ?? state.entry.length,
      projection.displayToRaw[entry.selectionEnd] ?? state.entry.length];
  }
  function insert(value) {
    const [from, to] = selection();
    setEntry(state.entry.slice(0, from) + value + state.entry.slice(to), from + value.length);
  }
  function erase(forward = false) {
    const [start, end] = selection();
    const from = start === end && !forward ? Math.max(0, start - 1) : start;
    const to = start === end && forward ? Math.min(state.entry.length, end + 1) : end;
    setEntry(state.entry.slice(0, from) + state.entry.slice(to), from);
  }
  function clearAll() {
    const mode = state.mode; state = E.fresh(); state.mode = mode;
    $('note').value = ''; render(); message('Nastro cancellato.');
  }
  function sign() {
    const v = state.entry.trim();
    if (!v) { setEntry('-'); return; }
    if (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)) {
      setEntry(v.startsWith('-') ? v.slice(1) : '-' + v.replace(/^\+/, ''));
    } else if (state.mode === 'expression') setEntry('-(' + v + ')');
    else if (state.mode === 'scientific') setEntry(v.startsWith('-') ? v.slice(1) : '-' + v);
    else message('Inserisci un numero valido.', true);
  }
  function key(k) {
    message();
    if (k === 'clear') { clearAll(); return; }
    if (k === 'back') { erase(); return; }
    if (k === 'sign') { sign(); return; }
    if (/^\d+$/.test(k)) {
      if (state.entry === '0' && selection()[0] === selection()[1]) setEntry(k === '00' ? '0' : k);
      else insert(k);
      return;
    }
    if (k === '.' || k === ',') {
      const [start, end] = selection();
      const left = state.entry.slice(0, start).split(/[+*/%^()\-]/).pop();
      const right = state.entry.slice(end).split(/[+*/%^()\-]/)[0];
      if (!(left + right).includes('.')) insert((left === '' ? '0' : '') + '.');
      return;
    }
    if (state.mode === 'expression' && ['+','-','*','/','(',')','^','%'].includes(k)) { insert(k); return; }
    if (!E.OPS.includes(k)) return;
    const v = state.entry.trim();
    if (state.mode === 'scientific' && ['*','/'].includes(k)) {
      if (v && /[*\/+-]$/.test(v)) { message('Completa il numero.', true); return; }
      if (!v) setEntry(state.pending ? state.previous : String(state.total ?? 0));
      insert(k); return;
    }
    if (state.mode === 'scientific' && k === '-' && /[*\/]$/.test(v)) { insert('-'); return; }
    if (state.mode === 'list' && k === '=' && v && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v) && /[a-zA-ZÀ-ÿ]/.test(v)) {
      try { E.addNote(state, state.entry); setEntry(''); render(); message('Nota aggiunta.'); } catch (e) { message(e.message, true); }
      return;
    }
    try {
      E.commit(state, state.entry, k); render();
    } catch (e) { message(e.message, true); }
  }
  presentEntry();
  // Tap buttons without stealing the physical keyboard's entry caret.
  $('keypad').addEventListener('mousedown', event => {
    if (event.target.closest('button') && document.activeElement === entry) event.preventDefault();
  });
  $('keypad').addEventListener('click', event => {
    const b = event.target.closest('[data-key]'); if (b) { key(b.dataset.key); if (event.detail > 0) b.blur(); }
  });
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', event => { setMode(b.dataset.mode); if (event.detail > 0) b.blur(); }));
  entry.addEventListener('input', syncEntry);
  entry.addEventListener('beforeinput', event => {
    if (!event.cancelable || event.isComposing) return;
    if (event.inputType === 'deleteContentBackward') { event.preventDefault(); erase(); }
    else if (event.inputType === 'deleteContentForward') { event.preventDefault(); erase(true); }
    else if (event.inputType === 'deleteByCut') { event.preventDefault(); insert(''); }
    else if (event.inputType === 'insertText' && event.data !== null) {
      event.preventDefault();
      if (event.data.length === 1 && /^[0-9+*/%=().,^\-]$/.test(event.data)) key(event.data);
      else if (state.mode === 'list') insert(event.data);
      else insert(E.parseEntry(event.data, opts));
    }
  });
  entry.addEventListener('paste', event => {
    event.preventDefault(); insert(E.parseEntry(event.clipboardData.getData('text'), opts));
  });
  $('note-form').addEventListener('submit', event => {
    event.preventDefault();
    try { E.addNote(state, $('note').value); $('note').value = ''; render(); message('Nota aggiunta.'); }
    catch (e) { message(e.message, true); }
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || document.querySelector('dialog[open]')) return;
    const target = event.target, isEntry = target === entry;
    if (!isEntry && (target.matches('input,textarea,select') || target.isContentEditable)) return;
    const k = event.key, lower = k.toLowerCase();
    if (target.closest('button') && ['Enter',' '].includes(k)) return;
    // In Listato preserve free text typing in the entry, as in the original.
    if (!(state.mode === 'list' && isEntry)) {
      const shortcuts = { n:'normal', s:'scientific', e:'expression', l:'list' };
      if (shortcuts[lower]) { event.preventDefault(); setMode(shortcuts[lower]); return; }
      if (lower === 'h') { event.preventDefault(); $('help').showModal(); return; }
      if (lower === 'i') { event.preventDefault(); key('sign'); return; }
    }
    if (k === 'Escape') { event.preventDefault(); setEntry(''); message(); return; }
    if (k === 'Enter' || k === '=') { event.preventDefault(); key('='); return; }
    if (['+','-','*','/'].includes(k)) { event.preventDefault(); key(k); return; }
    if (k === '.' || k === ',') { event.preventDefault(); key(k); return; }
    if (k === 'Backspace') { event.preventDefault(); key('back'); return; }
    if (isEntry && k === 'Delete') { event.preventDefault(); erase(true); return; }
    if (/^\d$/.test(k) || (state.mode === 'expression' && ['(',')','^','%'].includes(k))) { event.preventDefault(); key(k); return; }
    if (isEntry && state.mode !== 'list' && k.length === 1) event.preventDefault();
  });

  async function copy(text) {
    if (!text) { message('Non c’è testo da copiare.'); return; }
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(text);
      message('Copiato negli appunti.');
    } catch {
      const dialog = $('copy-fallback'), field = $('copy-text');
      field.value = text; dialog.showModal(); field.focus(); field.select();
      message('Copia manuale disponibile.');
    }
  }
  $('copy-result').addEventListener('click', () => copy(E.copyTotal(state, opts)));
  $('copy-tape').addEventListener('click', () => copy(E.tapeText(state, opts)));
  function download(name, text, mime) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a'); a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    message('Esportazione avviata.');
  }
  $('export-txt').addEventListener('click', () => download('listato.txt', E.tapeText(state, opts), 'text/plain;charset=utf-8'));
  $('export-csv').addEventListener('click', () => download('listato.csv', E.tapeCSV(state), 'text/csv;charset=utf-8'));
  $('print-tape').addEventListener('click', () => window.print());
  $('settings-open').addEventListener('click', () => {
    $('format').value = opts.format; $('decimals').value = opts.decimals;
    $('grouping').checked = opts.grouping; $('autosave').checked = opts.autosave;
    $('settings').showModal();
  });
  $('help-open').addEventListener('click', () => $('help').showModal());
  for (const id of ['format','decimals','grouping','autosave']) $(id).addEventListener('change', () => {
    opts[id] = $(id).type === 'checkbox' ? $(id).checked : $(id).value;
    render();
  });
  render();
})();
