# OASIS Athlete · Fase A – fondazione frontend (solo dati DEMO)

Numerazione delle fasi (decisa il 07/12/2026): Fase 0 = audit tecnico e di sicurezza; Fase 1 = attivazione organizzativa delle notifiche per tutta la rosa; **Fase A = questa fondazione frontend**.

Nuova area atleta che **evolverà** l'app «Lecce Perf» (stesso repository `fede-performance/lecce-app`). Non è una seconda app: in questa fase vive nella cartella `oasis/`, accanto all'app attuale, e **non la tocca**.

## Cosa NON fa (di proposito)

- Non collega `manifest.webmanifest`, non registra il service worker, non carica OneSignal: installazione e notifiche restano quelle dell'app attuale (`../index.html`).
- Non fa nessuna chiamata di rete verso Apps Script, Google Sheets, GitHub o altri servizi. Le prove lo controllano: zero richieste fuori dal server locale.
- Non legge e non scrive le chiavi dell'app attuale (`lecce_c`, `lecce_cache`, `lecce_av`). Le sue chiavi iniziano tutte con `oasis_`.
- Non contiene indirizzi, chiavi, password o codici personali.
- Non ha un vero accesso: la schermata «Accedi» è dimostrativa, con i campi disattivati.
- Non mostra dati sanitari: i contratti dei dati non hanno campi sanitari e una prova automatica lo verifica.

## Come aprirla sul PC

I moduli JavaScript funzionano solo tramite un server: aprire il file con doppio clic non basta.

1. Doppio clic su `5. SVILUPPO APP\5.4 lecce-app (app giocatori)\sviluppo\AVVIA_OASIS_ATHLETE_LOCALE.bat`.
   In alternativa, da questa cartella del repository: `python -m http.server 8642 --bind 127.0.0.1`.
2. Aprire nel browser:
   - app: <http://127.0.0.1:8642/oasis/>;
   - prove automatiche: <http://127.0.0.1:8642/oasis/prove/>.
3. Per provare dal telefono, usare gli strumenti per sviluppatori del browser (vista dispositivo).

Parametri di prova da aggiungere all'indirizzo:

| Parametro | Effetto |
|---|---|
| `?oggi=2026-12-07` | Fissa il giorno e l'ora (09:00), così le schermate sono ripetibili |
| `?dati=reale` | Usa lo scheletro dei dati veri, che risponde sempre «non collegato»: serve a vedere i messaggi di errore |

## Struttura

```
oasis/
├── index.html              pagina unica (senza manifest, service worker né OneSignal)
├── css/
│   ├── tokens.css          colori, caratteri, misure (stessi valori di tema.py dello staff)
│   ├── layout.css          guscio: telefono / tablet / computer
│   ├── componenti.css      pulsanti, stati, riquadri, grafici, finestre
│   └── schermate.css       stili delle singole sezioni
├── fonts/                  Exo 2 e Inter in locale (licenza SIL OFL 1.1, testi accanto)
├── assets/                 simbolo e marchio OASIS (dalla centrale staff)
├── js/
│   ├── main.js             avvio, scelta della schermata, ridisegno
│   ├── config.js           modalità demo/reale (nessun indirizzo, nessuna chiave)
│   ├── core/               lingua (i18n.js + strings/it.js, en.js), indirizzi (router.js),
│   │                       memoria del dispositivo (store.js), date e numeri (format.js)
│   ├── data/
│   │   ├── contratti.js    FORMA dei dati + controlli + verifica «nessun dato sanitario»
│   │   ├── servizio.js     sceglie demo o reale: le schermate non sanno quale c'è dietro
│   │   ├── demo/           dati inventati, generati a partire dalla data di oggi
│   │   └── real/           scheletro dei collegamenti futuri: oggi risponde sempre «non collegato»
│   ├── ui/                 guscio e menu, componenti, grafici SVG, icone
│   └── screens/            oggi, programma, palestra, avvisi, player-id, questionario (Morning/RPE),
│                           profilo, accesso (DEMO)
└── prove/                  prove automatiche nel browser (65 controlli)
```

Regole per chi modifica:

- **Testi**: mai scritti nelle schermate. Ogni testo ha una chiave in `strings/it.js` e la stessa in `strings/en.js`; le prove controllano che le chiavi coincidano. Nessuna traduzione automatica.
- **Colori**: rosso, giallo e verde solo per gli stati (fatto / da fare / in ritardo, priorità), sempre con segno o testo. I tipi di evento hanno colori propri, non di stato.
- **Dati**: le schermate leggono solo le forme di `contratti.js`. Un collegamento futuro trasforma i suoi dati in quelle forme: le schermate non cambiano.
- **forza.json** e il foglio **«Schede palestra»** restano due fonti distinte (`ProgrammaPalestra.fonte`): non si uniscono.
- Dopo ogni modifica: aprire `/oasis/prove/` (tutte superate) e guardare le sezioni in italiano e in inglese, su telefono e su computer.
