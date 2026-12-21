const assert = require('node:assert/strict');
const E = require('../script/engine.js');
let tests = 0;
function test(name, fn) { fn(); tests++; console.log('OK ' + name); }
const compute = (mode, ...ops) => {
  const s = E.fresh(); s.mode = mode;
  for (const [value, op] of ops) E.commit(s, value, op);
  return s;
};
test('Normale: sequenziale 2 + 3 × 4 = 20', () => {
  const s = compute('normal', ['2','+'], ['3','*'], ['4','=']);
  assert.equal(s.total, 20); assert.equal(s.count, 3); assert.equal(s.rows.length, 5);
});
test('Scientifica: 2 + 3×4 = 14', () => assert.equal(compute('scientific', ['2','+'], ['3*4','=']).total,14));
test('Scientifica: gruppi negativi', () => assert.equal(compute('scientific', ['20','-'], ['2*-3','=']).total,26));
test('Espress: precedenza, parentesi, potenza, resto', () => {
  assert.equal(compute('expression', ['(2+3)^2%7','=']).total,4);
  assert.equal(E.evaluate('2^3^2'),512); assert.equal(E.evaluate('-2^2'),-4);
  assert.equal(E.evaluate('2^-3'),.125); assert.equal(E.evaluate('(-2)^2'),4);
});
test('Numeri decimali e arrotondamento originale a cinque cifre', () => {
  assert.equal(compute('normal',['1','/'],['3','=']).total,.33333);
  assert.equal(compute('normal',['0,1','+'],['0.2','=']).total,.3);
});
test('Operatore senza numero ripete il precedente; totale riutilizzabile', () => {
  const s = compute('normal',['10','+'],['','+'],['','=']);
  assert.equal(s.total,30);
  E.commit(s,'','/'); E.commit(s,'2','='); assert.equal(s.total,15);
});
test('Nuovo ciclo conserva il vecchio nastro e azzera il contatore', () => {
  const s = compute('normal',['7','='],['8','=']); assert.equal(s.total,8); assert.equal(s.count,1); assert.equal(s.rows.length,6);
});
test('Listato associa una nota, senza interpretare HTML', () => {
  const s=E.fresh(); s.mode='list'; E.addNote(s,'<b>Materiale</b>'); E.commit(s,'1250.25','=');
  assert.equal(s.rows[0].note,'<b>Materiale</b>'); assert.equal(s.note,'');
});
test('Errori atomici: divisione zero, sintassi incompleta e input di codice', () => {
  const s=compute('normal',['2','/']); const before=JSON.stringify(s);
  assert.throws(()=>E.commit(s,'0','=')); assert.equal(JSON.stringify(s),before);
  for(const formula of ['alert(1)','1;2','1/0','1%0','(1+2','2+','2**3','2^99999','1e999']) assert.throws(()=>E.evaluate(formula));
  assert.throws(()=>E.commit(s,'3*4','='));
});
test('Formattazione italiana, internazionale, originale, senza migliaia', () => {
  const o=E.settingsDefaults;
  assert.equal(E.formatRaw('-1234567.89',o),'-1.234.567,89');
  assert.equal(E.formatRaw('1234567.89',{...o,format:'international'}),'1,234,567.89');
  assert.equal(E.formatRaw('1234567.89',{...o,format:'original'}),"1'234'567.89");
  assert.equal(E.formatRaw('1234567.89',{...o,grouping:false}),'1234567,89');
  assert.equal(E.formatRaw('1000*2.5',o),'1.000*2,5');
  assert.equal(E.formatRaw('1234.567',{...o,decimals:'2'},true),'1.234,57');
});
test('TXT allinea il nastro; CSV UTF-8 separato da ; e neutralizza formule', () => {
  const s=E.fresh(); s.mode='list'; E.addNote(s,'=HYPERLINK("x")'); E.commit(s,'1234.5','+'); E.commit(s,'2','=');
  const t=E.tapeText(s,E.settingsDefaults), csv=E.tapeCSV(s);
  assert.match(t,/1\.234,5 \+/); assert.match(t,/1\.236,5/);
  assert.equal(t.split('\n')[0].length,t.split('\n')[1].length);
  assert.ok(csv.startsWith('\uFEFF')); assert.match(csv,/"'=HYPERLINK\(""x""\)"/); assert.match(csv,/"1234,5"/);
});
test('Immissione: raggruppamento in tempo reale, decimali non arrotondati', () => {
  const options = {...E.settingsDefaults,decimals:'2'};
  assert.deepEqual(['1','15','150','1500','1500.','1500.0','1500.025'].map(v=>E.entryProjection(v,options).text),
    ['1','15','150','1.500','1.500,','1.500,0','1.500,025']);
  assert.equal(E.entryProjection('12345.6+10000.25',options).text,'12.345,6+10.000,25');
  assert.equal(E.entryProjection('12345.6',{...options,grouping:false}).text,'12345,6');
  for(const format of ['it','international','original']){
    const o={...options,format}, raw='-1234567.89+10000.25';
    const p=E.entryProjection(raw,o);
    assert.equal(E.parseEntry(p.text,o),raw);
    for(let i=0;i<=raw.length;i++) assert.equal(p.displayToRaw[p.rawToDisplay[i]],i);
  }
  assert.equal(E.parseEntry('1.234,567',options),'1234.567');
  assert.equal(E.parseEntry('0,125',options),'0.125');
});
test('Nastro richiesto: due decimali, totale allineato, separatori diversi', () => {
  const s=compute('normal',['1500','+'],['1302.35','+'],['10000','=']);
  const opts={...E.settingsDefaults,decimals:'2'};
  const expected=[
    '1.500,00 +'.padStart(24),
    '1.302,35 +'.padStart(24),
    '10.000,00 ='.padStart(24),
    '─'.repeat(24),
    '12.802,35'.padStart(22),
    '-'.repeat(24)
  ].join('\n');
  assert.equal(E.tapeText(s,opts),expected);
  assert.equal(s.total,12802.35);
  assert.equal(E.copyTotal(s,opts),'12802,35');
  assert.equal(E.copyTotal(s,{...opts,format:'original'}),'12802.35');
  assert.equal(E.copyTotal(s,{...opts,format:'international'}),'12802.35');
});
test('Decimali su tutti i numeri senza modificare il calcolo', () => {
  const s=compute('normal',['1.23456','+'],['1.23456','=']);
  assert.equal(s.total,2.46912);
  for(const d of ['0','2','3','5']){
    const opts={...E.settingsDefaults,decimals:d};
    assert.equal(E.formatRaw('1234.5',opts,true),({'0':'1.235','2':'1.234,50','3':'1.234,500','5':'1.234,50000'})[d]);
    assert.ok(E.tapeText(s,opts).includes(E.formatRaw('1.23456',opts,true)));
  }
  assert.equal(E.formatRaw('1000*2.5',{...E.settingsDefaults,decimals:'2'},true),'1.000,00*2,50');
  assert.equal(E.formatRaw('1000.123456',E.settingsDefaults,true),'1.000,123456');
});
test('Arrotondamento decimale: cinque esatto, positivi e negativi, riporto ed esponenti', () => {
  const cases=[
    ['1.315',2,'1.32'],['2.675',2,'2.68'],['1.005',2,'1.01'],
    ['1.3149',2,'1.31'],['1.3151',2,'1.32'],['-1.315',2,'-1.32'],
    ['-1.005',2,'-1.01'],['-0.004',2,'0.00'],['0.005',2,'0.01'],
    ['999.995',2,'1000.00'],['2.5',0,'3'],['-2.5',0,'-3'],
    ['1.2345',3,'1.235'],['1.234565',5,'1.23457'],['-1.234565',5,'-1.23457'],
    ['.0025',3,'0.003'],['1.315e0',2,'1.32'],['5e-3',2,'0.01'],
    ['4.999e-3',2,'0.00'],['1e-300',5,'0.00000'],
    ['0e9999',2,'0.00'],['0001.0050',2,'1.01'],['5e2',2,'500.00'],
    ['1.000e21',2,'1000000000000000000000.00']
  ];
  for (const [v,d,want] of cases) assert.equal(E.decimalFixed(v,d),want,v);
});
test('Caso reale 2,63 / 2 in tutte le modalità: copia, nastro, CSV e decimali', () => {
  const opts={...E.settingsDefaults,decimals:'2'};
  for(const mode of ['normal','scientific','expression','list']){
    const s = mode==='normal'||mode==='list'?compute(mode,['2,63','/'],['2','=']):compute(mode,['2,63/2','=']);
    assert.equal(s.total,1.315);
    assert.equal(E.displayTotal(s,opts),'1,32');
    assert.equal(E.copyTotal(s,opts),'1,32');
    assert.ok(E.tapeText(s,opts).includes('1,32'));
    assert.ok(E.tapeCSV(s).includes('"1,315"'));
    assert.equal(E.displayTotal(s,{...opts,decimals:'3'}),'1,315');
    assert.equal(E.displayTotal(s,{...opts,decimals:'5'}),'1,31500');
    assert.equal(E.displayTotal(s,{...opts,decimals:'auto'}),'1,315');
    assert.equal(E.displayTotal(s,{...opts,decimals:'0'}),'1');
    assert.equal(E.displayTotal(s,{...opts,format:'international'}),'1.32');
    assert.equal(E.displayTotal(s,{...opts,format:'original'}),'1.32');
  }
  assert.equal(E.formatRaw('-1.315',opts,true),'-1,32');
  assert.equal(E.formatRaw('-0.004',opts,true),'0,00');
  assert.equal(E.formatRaw('999.995',opts,true),'1.000,00');
  assert.equal(E.formatRaw('1000*2.675',opts,true),'1.000,00*2,68');
  assert.equal(E.formatRaw('1.234565',{...opts,decimals:'5'},true),'1,23457');
});
test('L’impostazione visiva non altera il totale riutilizzato; arrotondamento interno a 5 cifre', () => {
  const opts={...E.settingsDefaults,decimals:'2'};
  const s=compute('normal',['2.63','/'],['2','=']);
  assert.equal(E.displayTotal(s,opts),'1,32');
  E.commit(s,'','*');E.commit(s,'2','=');
  assert.equal(s.total,2.63);
  assert.equal(E.displayTotal(s,opts),'2,63');
  assert.equal(compute('normal',['1.234565','=']).total,1.23457);
  assert.equal(compute('normal',['-1.234565','=']).total,-1.23457);
  assert.equal(compute('normal',['1','/'],['3','=']).total,0.33333);
});
console.log(tests+' gruppi di test superati.');
