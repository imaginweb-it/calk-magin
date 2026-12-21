# Calk:Magin 2.1.1 — PWA

Calcolatrice a nastro, sviluppata originariamente da Giuseppe Guida — Imaginweb (2007–2017).
Versione modernizzata a dicembre 2026. HTML, CSS e JavaScript puro; nessun framework,
CDN, build, account, rete o dipendenza a tempo di esecuzione. Licenza originale GPL v3,
loghi, stemma e favicon originali conservati.

## Installazione e utilizzo

1. Estrai l'intera cartella dallo ZIP, mantenendo la struttura interna.
2. Apri **calk.html** (oppure **index.html**) con un browser moderno.
3. Per la pubblicazione, copia tutti i file della cartella nel sito, oppure pubblicali
   via GitHub Pages. L'indirizzo originale `calk.html` continua a funzionare.
4. Per installazione PWA e service worker è necessario HTTPS (oppure localhost
   per lo sviluppo). L'accesso diretto agli appunti e il salvataggio locale dipendono
   dalle impostazioni e dalle autorizzazioni del browser. Se la copia automatica è
   impedita, Calk:Magin mostra il testo già selezionabile per copiarlo manualmente.

Su smartphone e schermi stretti il campo Immissione separato è nascosto: il
numero digitato appare nella parte inferiore del display del totale. Si usa il
tastierino interno; in Listato la tastiera del telefono compare nel campo Nota.
Su PC si può usare anche la tastiera fisica.
La pagina si adatta alla larghezza disponibile e ai display orizzontali; su
schermi molto piccoli è possibile scorrere verticalmente. Questa variante include
una PWA installabile e utilizzabile offline dopo la prima apertura online.

## Installare la PWA su Android

### Pubblicazione su GitHub Pages

1. Conserva una copia del progetto precedente. Carica nel repository
   `imaginweb-it/calk-magin` il contenuto della cartella **Calk-Magin-2.1.1-PWA**,
   non la cartella esterna. I file `calk.html`, `index.html`, `manifest.json`
   e `sw.js` devono stare allo stesso livello.
2. In GitHub, apri **Settings > Pages**. Se Pages non è configurato, scegli
   **Deploy from a branch**, il branch di pubblicazione (ad es. main) e
   `/(root)`; salva. Se hai già configurato Pages, usa la sorgente esistente.
3. Attendi che Pages abbia pubblicato i file. L'indirizzo atteso è
   `https://imaginweb-it.github.io/calk-magin/calk.html` se usi GitHub Pages
   senza dominio personalizzato. Verifica l'indirizzo mostrato da Pages.
4. Non occorre un server applicativo, un account Play Store o una procedura
   di build. Il sito è pubblico; non caricare nastri o dati personali nel repo.

### Sul telefono

1. Apri l'indirizzo **HTTPS** in Chrome/Chromium con una connessione attiva.
2. Apri le **Impostazioni** (⚙) della calcolatrice, sezione **Applicazione PWA**.
3. Attendi la scritta **Disponibile offline**.
4. Se compare il pulsante **Installa Calk:Magin**, premilo e conferma.
   Altrimenti usa il menu del browser: **Installa app** oppure
   **Aggiungi alla schermata Home**, secondo il browser/dispositivo.
5. Avvia la calcolatrice dall'icona aggiunta. Per verificare l'offline,
   disattiva la connessione o attiva la modalità aereo; chiudi e riapri la
   PWA e prova un nuovo calcolo, la copia e l'esportazione.

**Nota:** l'installazione e le funzionalità offerte dipendono dal browser e
dal dispositivo; alcuni browser possono creare soltanto un collegamento.
La PWA non è un APK da installare manualmente. Il sito e la cache potrebbero
essere rimossi dal browser o dall'utente; conserva i nastri importanti in TXT/CSV.

### Prova in locale su PC

Con Python 3, dalla cartella estratta:

```sh
python -m http.server 8000
```

Apri `http://localhost:8000/calk.html`. Il browser considera localhost un
contesto sicuro per i service worker. Questo non vale in generale per un
indirizzo IP della rete locale in HTTP sul telefono; per Android usa un sito HTTPS.
Aprendo il file con doppio clic (file://) il calcolo funziona, ma non la PWA.

### Aggiornamenti

- Le risorse essenziali sono precacheate in un unico gruppo identificato dalla
  versione di `sw.js`. Incrementa la costante `VERSION` **ad ogni nuova
  pubblicazione**, anche quando cambi soltanto CSS, HTML, icone o JavaScript.
- Pubblica tutti i nuovi file insieme. Al successivo controllo online, il
  service worker prepara la nuova versione prima di sostituire quella corrente.
- Con la vecchia app ancora aperta, l'aggiornamento resta in attesa. Nelle
  impostazioni può comparire **Aggiorna applicazione**; premilo e conferma
  soltanto dopo aver salvato/esportato eventuali dati importanti. In alternativa
  chiudi tutte le finestre dell'app e riaprila dopo l'aggiornamento.
- Vengono eliminate solo le vecchie cache di Calk:Magin nello stesso percorso,
  non i dati di altri siti/progetti. Le impostazioni e il nastro utilizzano
  le stesse chiavi localStorage della 2.1.1. Su uno stesso sito/origine
  possono quindi essere condivisi con la versione web: non si tratta di una
  sincronizzazione su Internet.
- Il manifest usa un identificatore stabile `/calk-magin/calk.html` e riferimenti
  relativi per start_url, scope e icone, così la PWA funziona anche nelle
  sottocartelle GitHub Pages. Se pubblichi due installazioni distinte sulla
  stessa origine e vuoi installarle separatamente, usa due ID distinti e
  preferenze/stato separati. Non cambiare l'ID durante normali aggiornamenti.
- Le versioni offline sono limitate alle risorse dell'app: nessun server
  esterno, account, pubblicità o tracciamento. I file e i dati dell'app
  rimangono nel browser del dispositivo.

## Modalità operative

| Modalità | Come funziona | Esempio |
| --- | --- | --- |
| Normale (N) | Ogni operatore registra il numero; accumulatore sequenziale | 2 + 3 × 4 = 20 |
| Scientifica (S) | × e ÷ restano nello stesso gruppo e precedono +/− | 2 + 3 × 4 = 14 |
| Espress (E) | Formula completa, valutata quando si preme = | (2+3)^2%7 = 4 |
| Listato (L) | Come Normale, con note testuali | Nota "Materiale", 1250 +, ecc. |

- Scrivi la nota nel campo dedicato e premi **Aggiungi** oppure Invio; le note
  sono visibili sul nastro e associate all'operazione successiva. Puoi anche
  digitare una nota testuale nel campo Immissione e confermarla con =, come
  nella versione desktop originale (per note con punteggiatura usa il campo dedicato).
- In Normale/Scientifica/Listato, premi un operatore senza immettere un nuovo numero
  per ripetere l'operando precedente. Dopo il totale, un operatore senza numero
  riprende il risultato precedente; un nuovo numero avvia un nuovo ciclo.
- Il doppio clic o doppio tocco su un operando o totale lo richiama nel campo
  Immissione. Il nastro rimane selezionabile per copia manuale.
- Il contatore indica quanti operandi (o gruppi in Scientifica) sono stati
  confermati nel ciclo corrente. Il risultato finale è registrato sul nastro.
- In Espress, i simboli ^ e % significano potenza e resto, non XOR e percentuale.
  Le potenze sono associative da destra: 2^3^2 = 512. L'espressione è indipendente
  dall'accumulatore delle modalità a nastro.

### Tastiera

- Numeri, +, -, *, /, =; Invio equivale a =.
- Nel campo Immissione, Backspace elimina il carattere precedente; Canc o selezione
  del testo sfruttano il normale comportamento dell'input. Esc svuota l'immissione.
- I cambia segno; N, S, E, L cambiano modalità; H apre l'aiuto.
  In Listato, mentre si scrive nel campo Immissione, le lettere restano testo.
  Le scorciatoie sono disponibili fuori dai campi di testo e dai dialoghi.
- Il pulsante C cancella tutto il nastro e azzera il calcolo, mantenendo
  modalità e impostazioni.

## Impostazioni

- Formato italiano (predefinito): 1.234.567,89.
- Formato internazionale: 1,234,567.89.
- Formato storico: 1'234'567.89.
- Separatore delle migliaia attivabile/disattivabile.
- Decimali dei numeri registrati e dei totali: automatici (tutte le cifre
  immesse, totale fino a cinque), 0, 2, 3 o 5. Con 2 decimali, 1500 diventa
  1.500,00 sul nastro; durante la digitazione si mantengono le cifre realmente
  inserite (senza aggiungere zeri che ostacolerebbero l'immissione).
- Nell'immissione si digitano sia il punto sia la virgola come decimale.
  Le migliaia compaiono automaticamente mentre si scrive; il cursore viene
  mappato sul valore grezzo, quindi Backspace e Canc agiscono sulle cifre, non
  sui separatori. L'incolla riconosce i numeri raggruppati nel formato scelto.
  Un testo incollato ambiguo come 1.234 viene interpretato secondo il formato
  selezionato (in italiano, 1234); per un decimale italiano usa 1,234.
- Il salvataggio locale è attivo per impostazione predefinita. Il browser
  conserva modalità, nastro, immissione, note confermate, contatore e operazione
  in corso. Disattivandolo si elimina la sessione salvata; le preferenze restano.
  Non vengono inviati dati a un server. Il salvataggio è separato per sito/origine
  e profilo del browser; in modalità privata o con file locali potrebbe non essere
  disponibile.

## Copia, file e stampa

- **Copia** accanto al totale: copia i decimali visualizzati ma **senza separatori delle migliaia**, ad
  esempio 12802,35 in italiano o 12802.35 negli altri formati.
- **Copia nastro**: copia l'intero nastro in testo con numeri allineati prima della colonna dell'operatore, linea continua
  tra = e il totale e trattini fra calcoli distinti.
- **TXT**: scarica listato.txt in UTF-8.
- **CSV**: scarica listato.csv in UTF-8 con BOM, delimitatore punto e virgola,
  decimali con virgola (senza migliaia) e colonne Tipo, Nota, Numero o espressione,
  Operatore. Il CSV conserva i valori grezzi, senza gli arrotondamenti
  della visualizzazione e senza righe decorative. Il formato è pensato per Excel/LibreOffice con convenzioni italiane.
  Il testo che potrebbe essere interpretato come formula viene prefissato da
  apostrofo di protezione; se necessario seleziona il delimitatore ; in importazione.
- **Stampa**: usa un foglio di stile dedicato per stampare il nastro, senza tastierino
  o pulsanti; è possibile salvare in PDF dalla finestra di stampa del browser.

## Precisione e compatibilità

Come nel progetto originale, l'accumulatore viene arrotondato a massimo cinque
cifre decimali a ogni operando confermato. I decimali configurati sono solo di
visualizzazione. Dalla 2.1.1 sia questo arrotondamento interno sia la formattazione
usano le cifre decimali; nei casi esattamente a metà arrotondano in direzione
opposta allo zero (1,315 → 1,32; -1,315 → -1,32). Non si arrotondano
gli operandi alla precisione impostata prima del calcolo. Il motore usa JavaScript Number (IEEE 754), quindi non è un motore
decimale a precisione arbitraria, e non va usato come unica fonte per calcoli
contabili che richiedono precisione garantita. Per numeri estremi si possono
vedere rappresentazioni esponenziali. Il nuovo interprete accetta soltanto
numeri, operatori aritmetici e parentesi; respinge le formule non valide,
divisioni per zero e risultati non finiti senza alterare il nastro.
Le espressioni sono limitate a 512 caratteri e le note a 500 caratteri per riga.

## File

- `calk.html`: interfaccia unica (URL originale preservato).
- `index.html`: ingresso GitHub Pages.
- `css/calk.css`: griglia responsive e stampa.
- `script/engine.js`: interprete matematico, accumulatore, formattazione ed export;
  non dipende dal DOM, testabile in Node.js.
- `script/calk.js`: unico controller desktop/mobile.
- `manifest.json`: metadati per l’installazione PWA.
- `sw.js`: service worker e precache versionata.
- `script/pwa.js`: installazione, stato offline e aggiornamenti.
- `icons/`: PNG ricavati dal favicon originale (192, 512 e maskable 512).
- `.nojekyll`: pubblicazione statica diretta su GitHub Pages.
- `images/`, `favicon.ico`, `LICENSE`: risorse storiche.
- `tests/`: test automatici, non sono necessari in produzione.
- `CHANGELOG.md`: modifiche rispetto al repository originale.

## Verifica e test

Test indipendenti da browser, senza installare librerie:

```sh
node tests/engine.test.js
node tests/controller.test.js
node tests/sw.test.js
node tests/pwa-ui.test.js
```

Test opzionali di integrazione: sul computer dello sviluppatore, installare
Python Playwright e il browser Chromium (solo per i test):

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser.test.py
python tests/pwa-browser.test.py
```

È possibile indicare un eseguibile Chromium esistente tramite la variabile
CHROMIUM_PATH. I test automatizzano le quattro modalità, l'export, il recupero dal
nastro, il salvataggio, la copia manuale, la stampa e cinque viewport desktop e tre viewport touch con controllo di visibilità
dell'ultima riga del tastierino.

Esito di consegna: i 17 gruppi di test del motore, il test del controller con DOM simulato
(cursore, immissione, display mobile, copia, nastro) e il controllo sintattico
dei file JavaScript sono superati. Sono superati anche i test simulati del
service worker (precache, offline, percorsi relativi, isolamento, aggiornamenti)
e dell’interfaccia PWA (installazione e aggiornamenti).
I test di integrazione nel browser sono inclusi ma
non sono stati eseguiti nell'ambiente di preparazione, perché
Chromium non è disponibile. L'installazione e il funzionamento offline su un
telefono Android reale devono essere verificati dopo la pubblicazione. Prima della pubblicazione, verificare su Chrome,
Firefox, Safari/iPhone e Chrome/Android; provare anche il permesso di copia,
il salvataggio dopo ricarica, la stampa e l'importazione CSV nel programma
di foglio elettronico utilizzato.

## Licenza

GPL v3; vedi LICENSE. Il progetto mantiene l'attribuzione originale a
Giuseppe Guida / Imaginweb. La versione 2.1.1 contiene modifiche al codice,
non è una sostituzione del repository remoto.

Riferimenti tecnici:
- https://web.dev/learn/pwa/web-app-manifest
- https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorker
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
