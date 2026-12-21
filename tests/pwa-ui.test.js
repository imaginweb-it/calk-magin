/* Exercise the install/update interface without needing a browser.
   This does not replace a real Android installation test. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../script/pwa.js'),'utf8');
class Target{
  constructor(){this.handlers={};this.hidden=false;this.disabled=false;this.textContent='';}
  addEventListener(name,fn){this.handlers[name]=fn;}
  emit(name,arg){return this.handlers[name]?.(arg);}
}
const make=(secure=true)=>{
  const window=new Target(), media=new Target(), serviceWorker=new Target();
  const reg=new Target(), install=new Target(), update=new Target(), status=new Target(), action=new Target();
  const doc={getElementById(id){return {'pwa-status':status,'pwa-install':install,'pwa-update':update,'pwa-action-status':action}[id];}};
  let reloaded=0, message, blocked=false;
  window.isSecureContext=secure;
  window.matchMedia=()=>media;
  window.confirm=()=>!blocked;
  serviceWorker.controller={};
  serviceWorker.register=async (url,opts)=>{
    assert.equal(url,'./sw.js');assert.equal(opts.scope,'./');assert.equal(opts.updateViaCache,'none');return reg;
  };
  serviceWorker.ready=Promise.resolve(reg);
  const location={protocol:secure?'https:':'file:',reload(){reloaded++;}};
  vm.runInNewContext(source,{window,navigator:{serviceWorker},document:doc,location});
  return {window,reg,serviceWorker,install,update,status,action,
    reloaded:()=>reloaded, message:()=>message, forbid:()=>blocked=true,
    waiting:()=>{reg.waiting={postMessage(m){message=m;}};reg.installing=new Target();reg.emit('updatefound');reg.installing.emit('statechange');}};
};
(async()=>{
  const app=make();
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(app.status.textContent.includes('Disponibile offline'));
  assert.ok(app.install.hidden);
  let prevented=false;
  app.window.emit('beforeinstallprompt',{
    preventDefault(){prevented=true;},
    async prompt(){},
    userChoice:Promise.resolve({outcome:'accepted'})
  });
  assert.ok(prevented);assert.equal(app.install.hidden,false);
  await app.install.emit('click');
  assert.ok(app.action.textContent.includes('accettata'));
  app.window.emit('appinstalled');
  assert.ok(app.status.textContent.includes('App installata'));
  assert.ok(app.install.hidden);
  app.waiting();
  assert.equal(app.update.hidden,false);
  app.update.emit('click');
  assert.equal(app.message().type,'CALKMAGIN_ACTIVATE_UPDATE');
  assert.equal(app.reloaded(),0);
  app.serviceWorker.emit('controllerchange');
  assert.equal(app.reloaded(),1);
  const local=make(false);
  assert.ok(local.status.textContent.includes('HTTPS'));
  console.log('OK interfaccia PWA: installazione, aggiornamento con ricarica volontaria, file locale');
})().catch(err=>{console.error(err);process.exitCode=1;});
