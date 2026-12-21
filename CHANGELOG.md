# Calk:Magin – Changelog

## 2.1.1-PWA.1 – 20 dicembre 2026

- Variante installabile con manifest, tema e icone ricavate dal favicon storico.
- Service worker con precache integrale versionata, compatibile con GitHub Pages
  anche nella sottocartella del repository.
- Funzionamento offline dopo la prima apertura online e precache riuscita.
- Stato offline, installazione e aggiornamento volontario nelle impostazioni.
- Motore di calcolo e controller originali della 2.1.1 conservati senza
  modifiche, incluse le correzioni di arrotondamento.
- 17 gruppi di test motore, controller e due gruppi PWA simulati superati.
  Test reale su Android da fare dopo la pubblicazione.
- Nessuna modifica al repository remoto.

## 2.1.1 – dicembre 2026

- Corretto il caso 2,63 / 2 = 1,315, che a due decimali mostrava 1,31 a causa
  dell'approssimazione binaria in toFixed().
- Arrotondamento decimale convenzionale, con metà lontano dallo zero, per
  operandi formattati, totale, copie, TXT e stampa; l'impostazione di
  visualizzazione non altera il valore di calcolo.
- Stessa regola nell'arrotondamento interno già previsto a cinque decimali.
- Mantenuta la precisione del valore memorizzato nel CSV, senza arrotondamento
  aggiuntivo a quello della visualizzazione. Il motore resta JavaScript Number,
  quindi non è un calcolatore decimale a precisione arbitraria.
- Nuovi test per positivi e negativi, riporto delle cifre, riutilizzo del totale
  e precisioni 0, 2, 3 e 5. Nessuna modifica all'interfaccia o alle modalità.

## 2.1 – dicembre 2026

- Migliaia in tempo reale nell'immissione, con mapping del cursore e modifica
  del valore grezzo senza perdita di cifre.
- Impostazione dei decimali estesa a operandi, espressioni e totali registrati.
  Durante la digitazione non vengono aggiunti zeri; la precisione interna
  resta invariata.
- Colonna dell'operatore riservata: totale allineato alla cifra delle unità
  o all'ultimo decimale dei numeri precedenti.
- Riga continua subito dopo =, trattini fra calcoli in nastro, copia e TXT.
- Copia del risultato senza separatori delle migliaia.
- Su display stretti e touch, immissione integrata nel display; area del nastro
  flessibile, controlli compatti, tutte le righe del tastierino prioritarie.
  Se l'altezza disponibile è eccezionalmente ridotta, la pagina può scorrere.
- Mantiene le preferenze e il salvataggio della 2.0 quando il sito/origine
  e l'indirizzo di pubblicazione sono gli stessi.
- Tre gruppi di test aggiunti, con confronto esatto del listato richiesto.

## 2.0 – dicembre 2026

### Interfaccia e compatibilità
- Interfaccia azzurra responsive con CSS Grid/Flexbox: layout a colonna,
  layout affiancato su display orizzontali, tasti tattili, nastro scorrevole.
- Un solo controller JavaScript, nessuna individuazione del dispositivo tramite
  user agent, nessun document.write e nessun posizionamento rigido.
- Mantenute le quattro modalità e le scorciatoie storiche, con guida e impostazioni.
- Loghi, favicon e licenza originali conservati. Il file calk.html resta l'ingresso
  storico e index.html consente la pubblicazione alla radice di GitHub Pages.

### Calcolo
- Sostituito eval con parser matematico a discesa ricorsiva.
- Supporto corretto di ^, %, parentesi, precedenza, segni e decimali.
- Mantenuto l'arrotondamento dell'accumulatore a cinque decimali per operando;
  errori gestiti senza registrare righe o alterare il totale.
- Note come testo, senza interpretare HTML; stato JS al posto dei campi nascosti.
- Corretto il reset C, che ora azzera operatore precedente, contatore e nastro.
- Reso disponibile Listato anche su smartphone, con campo Nota dedicato.

### Nastro e dati
- Separatore delle migliaia configurabile, direttamente sul nastro e nel totale.
- Copia risultato/nastro tramite API Clipboard con alternativa manuale; testo
  selezionabile senza bloccare selezione o menu contestuale del browser.
- Esportazione TXT via pulsante esplicito, CSV in formato italiano, stampa dedicata.
- Salvataggio locale facoltativo del nastro e del calcolo in corso.
- Recupero dell'operando mediante doppio clic o doppio tocco.

### Verifiche
- Test automatici del motore e test browser opzionali inclusi.
- Non è stata modificata nessuna risorsa su GitHub.
- Le formule Espress sono indipendenti dall'accumulatore, scelta intenzionale
  per evitare di concatenare inavvertitamente un precedente calcolo.
- Le differenze rispetto alla versione storica sono principalmente correzioni
  di errori, sicurezza, accessibilità e presentazione; consultare README.
