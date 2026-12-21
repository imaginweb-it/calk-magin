/* Calk:Magin PWA — GPL v3. Optional enhancement; the calculator works without it. */
(() => {
  'use strict';
  const status = document.getElementById('pwa-status');
  const install = document.getElementById('pwa-install');
  const update = document.getElementById('pwa-update');
  const action = document.getElementById('pwa-action-status');
  const standalone = window.matchMedia('(display-mode: standalone)');
  let installedHere = false;
  const installed = () => installedHere || standalone.matches || navigator.standalone === true;
  let promptEvent = null;
  let registration = null;
  let offlineReady = false;
  let updating = false;
  let error = false;

  function render() {
    install.hidden = !promptEvent || installed();
    update.hidden = !registration?.waiting || !navigator.serviceWorker?.controller;
    update.disabled = updating;
    const mode = installed() ? 'App installata.' : 'App web.';
    if (!window.isSecureContext || !['https:', 'http:'].includes(location.protocol)) {
      status.textContent = 'Per installare e attivare l’offline, apri la pagina via HTTPS (oppure localhost per i test).';
    } else if (!('serviceWorker' in navigator)) {
      status.textContent = 'Il browser non supporta il funzionamento offline della PWA.';
    } else if (error) {
      status.textContent = 'Non è stato possibile preparare l’offline. Riprova con una connessione attiva.';
    } else {
      status.textContent = mode + (offlineReady ? ' Disponibile offline.' : ' Preparazione offline in corso.') +
        (!installed() && !promptEvent ? ' Per installarla, cerca “Installa app” o “Aggiungi alla schermata Home” nel menu del browser.' : '');
    }
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    render();
  });
  install.addEventListener('click', async () => {
    const event = promptEvent;
    if (!event) return;
    promptEvent = null;
    render();
    try {
      await event.prompt();
      const choice = await event.userChoice;
      action.textContent = choice.outcome === 'accepted'
        ? 'Richiesta di installazione accettata.' : 'Installazione annullata. Puoi usare il menu del browser.';
    } catch {
      action.textContent = 'Apri il menu del browser per installare Calk:Magin.';
    }
  });
  window.addEventListener('appinstalled', () => {
    installedHere = true;
    promptEvent = null;
    action.textContent = 'Calk:Magin è stata installata.';
    render();
  });
  standalone.addEventListener?.('change', render);

  update.addEventListener('click', () => {
    if (!registration?.waiting || updating) return;
    // Do not lose an in-progress calculation when autosave is not enabled.
    if (!window.confirm('Aggiornare Calk:Magin adesso? La pagina verrà ricaricata. Se il salvataggio locale è disattivato, esporta prima il nastro.')) return;
    updating = true;
    action.textContent = 'Aggiornamento in corso…';
    render();
    registration.waiting.postMessage({ type: 'CALKMAGIN_ACTIVATE_UPDATE' });
  });

  function watch(worker) {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !navigator.serviceWorker.controller) error = true;
      render();
    });
  }

  render();
  if (!window.isSecureContext || !['https:', 'http:'].includes(location.protocol) ||
      !('serviceWorker' in navigator)) return;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    offlineReady = Boolean(navigator.serviceWorker.controller);
    error = false;
    render();
    if (updating) location.reload();
  });
  (async () => {
    try {
      registration = await navigator.serviceWorker.register('./sw.js', {
        scope: './', updateViaCache: 'none'
      });
      watch(registration.installing);
      registration.addEventListener('updatefound', () => watch(registration.installing));
      render();
      await navigator.serviceWorker.ready;
      offlineReady = true;
      error = false;
      render();
    } catch {
      error = true;
      render();
    }
  })();
  window.addEventListener('online', () => {
    if (registration) registration.update().catch(() => {});
  });
})();
