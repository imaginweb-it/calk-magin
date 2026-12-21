/* Lightweight controller integration test: simulated DOM, not a visual browser test. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const E = require('../script/engine');
class Element {
  constructor() {
    this.value=''; this.textContent=''; this.children=[]; this.events={}; this.dataset={};
    this.selectionStart=0; this.selectionEnd=0; this.hidden=false; this.classList={toggle(){}};
  }
  addEventListener(type, cb){ this.events[type]=cb; }
  dispatch(type, options={}) { this.events[type]?.({target:this, preventDefault(){}, ...options}); }
  replaceChildren(...v){this.children=v;}
  append(...v){this.children.push(...v);}
  setAttribute(){}
  setSelectionRange(start,end){this.selectionStart=start;this.selectionEnd=end;}
  closest(sel){return sel==='[data-key]'&&this.dataset.key?this:null;}
  matches(){return false;}
  blur(){}
  focus(){doc.activeElement=this;}
  showModal(){this.open=true;}
  select(){}
}
const ids={};
const doc={
  activeElement:null,
  getElementById(id){return ids[id]??=new Element();},
  querySelectorAll(){return [];},
  querySelector(){return null;},
  createElement(){return new Element();},
  addEventListener(type, cb){this[type]=cb;}
};
const storage=new Map();
const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
let copied;
const ctx={CalkEngine:E, document:doc, localStorage, navigator:{clipboard:{writeText:async value=>{copied=value;}}}, console};
vm.runInNewContext(fs.readFileSync(require.resolve('../script/calk.js'),'utf8'),ctx);
const $=id=>doc.getElementById(id);
function tap(key){const target=new Element();target.dataset.key=key;$('keypad').dispatch('click',{target,detail:1});}
function keys(...keys){keys.forEach(tap);}
function press(key){doc.keydown({target:$('entry'),key,preventDefault(){}});}
const saved=()=>JSON.parse(storage.get('calk-magin.v2.state'));
(async()=>{
  $('decimals').value='2';$('decimals').dispatch('change');
  keys('1','5','0','0');
  assert.equal($('entry').value,'1.500');
  assert.equal($('mobile-value').textContent,'1.500');
  assert.equal(saved().entry,'1500');
  keys('+','1','3','0','2','.','3','5','+','1','0','0','0','0','=');
  assert.equal($('result').textContent,'12.802,35');
  assert.equal(saved().total,12802.35);
  const rows=$('nastro').children;
  assert.equal(rows[0].children[1].textContent,'1.500,00');
  assert.equal(rows[0].children[2].textContent,'+');
  assert.equal(rows[3].className,'separator total-separator');
  assert.equal(rows[4].children[1].textContent,'12.802,35');
  assert.equal(rows[4].children[2].textContent,'');
  assert.equal(rows[5].className,'separator cycle-separator');
  $('copy-result').dispatch('click');await Promise.resolve();assert.equal(copied,'12802,35');
  $('copy-tape').dispatch('click');await Promise.resolve();assert.equal(copied,E.tapeText(saved(),{...E.settingsDefaults,decimals:'2'}));
  keys('clear','1','2','3','4','5','6');
  $('entry').focus();
  $('entry').setSelectionRange(2,2);
  press('Backspace');assert.equal(saved().entry,'13456');assert.equal($('entry').value,'13.456');
  $('entry').setSelectionRange(0,0);press('Delete');assert.equal(saved().entry,'3456');
  $('entry').setSelectionRange(0,$('entry').value.length);
  $('entry').dispatch('paste',{clipboardData:{getData:()=> '12.345,67'}});
  assert.equal(saved().entry,'12345.67');assert.equal($('entry').value,'12.345,67');
  press('Enter');assert.equal($('result').textContent,'12.345,67');
  keys('clear','2','.','6','3','/','2','=');
  assert.equal(saved().total,1.315);
  assert.equal($('result').textContent,'1,32');
  $('copy-result').dispatch('click');await Promise.resolve();assert.equal(copied,'1,32');
  const totalRow=$('nastro').children.at(-2);
  assert.equal(totalRow.children[1].textContent,'1,32');
  $('decimals').value='3';$('decimals').dispatch('change');
  assert.equal($('result').textContent,'1,315');
  assert.equal(saved().total,1.315);
  console.log('OK controller: immissione live, cursore, incolla, display mobile, nastro, copia e totale');
})().catch(err=>{console.error(err);process.exitCode=1;});
