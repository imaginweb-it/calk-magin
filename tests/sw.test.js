/* Tests the actual service-worker script with a simulated worker/cache runtime.
   No browser or third-party dependency is needed. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const scope = 'https://imaginweb-it.github.io/calk-magin/';
const old = 'calk-magin-pwa:' + scope + ':old';
const other = 'calk-magin-pwa:https://imaginweb-it.github.io/another/:old';
const storage = new Map([[old,new Map()], [other,new Map()], ['unrelated',new Map()]]);
const handlers = {};
let claimed = false, activated = false, offline = false, failPath = '';
let networkCalls = 0;
const self = {
  registration: {scope},
  addEventListener(type,cb) {handlers[type] = cb;},
  clients: {async claim(){claimed = true;}},
  async skipWaiting(){activated = true;}
};
const caches = {
  async open(name) {
    if (!storage.has(name)) storage.set(name,new Map());
    const entries = storage.get(name);
    return {
      async addAll(requests) {
        const batch = new Map();
        for (const r of requests) {
          const relative = new URL(r.url).pathname.slice(new URL(scope).pathname.length);
          assert.equal(r.cache,'reload');
          if (relative === failPath) throw Error('missing asset');
          batch.set(r.url,new Response(fs.readFileSync(path.join(root,relative))));
        }
        for(const [key,val] of batch) entries.set(key,val);
      },
      async match(key) { return entries.get(key)?.clone(); }
    };
  },
  async keys() {return [...storage.keys()];},
  async delete(key) {return storage.delete(key);}
};
const fetch = async req => {networkCalls++;if(offline) throw Error('offline');return new Response('network:'+req.url);};
vm.runInNewContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{self,caches,fetch,URL,Request,Response,Map,Promise});
const life = type => {
  let pending;
  handlers[type]({waitUntil(p){pending=p;}});
  return pending;
};
const serve = (url,mode='cors',method='GET') => {
  let result;
  handlers.fetch({request:{url:new URL(url,scope).href,method,mode},respondWith(p){result=p;}});
  return result;
};
(async()=>{
  failPath='script/engine.js';
  await assert.rejects(life('install'));
  assert.equal(storage.size,3,'failed precache must not replace old cache');
  failPath='';
  await life('install');
  const current=[...storage.keys()].find(k=>k.startsWith('calk-magin-pwa:'+scope+':')&&k!==old);
  assert.ok(current);assert.ok(storage.get(current).size>=15);
  assert.equal(activated,false,'updates must not activate automatically');
  await life('activate');
  assert.ok(claimed);assert.ok(!storage.has(old));
  assert.ok(storage.has(other)&&storage.has('unrelated'));
  offline=true;
  const html=await (await serve('./calk.html','navigate')).text();
  assert.ok(html.includes('Calk:Magin'));
  assert.equal(await (await serve('./','navigate')).text(),html);
  assert.equal(await (await serve('./calk.html?source=home','navigate')).text(),html);
  const index=await (await serve('./index.html','navigate')).text();
  assert.ok(index.includes('calk.html'));
  const engine=await (await serve('script/engine.js')).text();
  assert.ok(engine.includes('decimalFixed'));
  assert.equal(networkCalls,0,'offline requests must come from the complete cache');
  assert.equal(serve('//example.net/calk-magin/calk.html','navigate'),undefined);
  assert.equal(serve('/other/calk.html','navigate'),undefined);
  assert.equal(serve('./unknown.html','navigate'),undefined);
  assert.equal(serve('./calk.html','cors','POST'),undefined);
  handlers.message({data:{type:'other'},waitUntil(){throw Error('wrong event');}});
  assert.equal(activated,false);
  let pending;handlers.message({data:{type:'CALKMAGIN_ACTIVATE_UPDATE'},waitUntil(p){pending=p;}});
  await pending;assert.ok(activated);
  storage.get(current).delete(new URL('calk.html',scope).href);
  assert.equal((await serve('./calk.html','navigate')).status,503);
  console.log('OK service worker: precache completo, offline, sottocartella GitHub Pages, cache isolate, attivazione volontaria, fallback di errore');
})().catch(err=>{console.error(err);process.exitCode=1;});
