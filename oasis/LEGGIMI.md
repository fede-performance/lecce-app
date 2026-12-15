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
   - pagina staff DEMO dei questionari (esportazione, Body Map di squadra, sblocco RPE): <http://127.0.0.1:8642/oasis/staff-demo/>.
3. Per provare dal telefono, usare gli strumenti per sviluppatori del browser (vista dispositivo).

Parametri di prova da aggiungere all'indirizzo:

| Parametro | Effetto |
|---|---|
| `?oggi=2026-12-07` | Fissa il giorno e l'ora (09:00), così le schermate sono ripetibili |
| `?ora=10:00` | Fissa l'ora (con `?oggi=`): serve a provare le finestre dell'RPE, es. `?oggi=2026-12-09&ora=12:30` (aperta), `ora=10:00` (non ancora aperta), `ora=15:00` (scaduta) |
| `?dati=reale` | Usa il servizio dei dati veri. Senza un indirizzo dell'API (`CONFIG.api` è vuoto) risponde sempre «non collegato» e non fa nessuna chiamata di rete |
| `?dati=reale&api=locale` | Solo da `127.0.0.1` o `localhost`: collega la PWA al **Worker OASIS in locale** (`http://127.0.0.1:8787`, dati fittizi). Vedi sotto |

## Prova con il backend locale (dal 08/12/2026)

Il backend dei questionari (Cloudflare Worker + D1) è in `fede-performance/performance-lab`, ramo `feature/questionari-atleti`, cartella
`oasis_backend` (guida nel suo `LEGGIMI.md`). **Solo in locale**: nessun account Cloudflare, nessun dato reale.

- `powershell -ExecutionPolicy Bypass -File oasis_backend\strumenti\AVVIA_PROVA_QUESTIONARI.ps1` avvia Worker, PWA e pagina staff.
- App: <http://127.0.0.1:8642/oasis/?dati=reale&api=locale>. La prima schermata chiede il **codice di attivazione** (monouso, 7 giorni),
  che il lanciatore stampa per l'atleta fittizio G9001. Il telefono riceve un token salvato come `oasis_token_dispositivo`; se viene revocato
  o scade, l'app torna alla schermata di collegamento.
- **Passkey (fase 23, 15/12/2026)**: la schermata reale offre «Entra con passkey» (Face ID, impronta o PIN del telefono) e, per la prima
  volta, il codice con «Collega e crea la passkey». Se il browser non supporta le passkey, o l'atleta annulla, resta «Collega solo con
  il codice» (chiuso se l'Admin accende «solo passkey»). Nel profilo: elenco delle proprie passkey, aggiungi e togli. Il codice in
  `core/webauthn.js` usa solo le API native del browser. Le passkey richiedono un indirizzo sicuro: in locale si prova da
  `http://localhost:8642` (non `127.0.0.1`); l'RP ID online è `fede-performance.github.io`. Le prove automatiche usano un autenticatore
  simulato: **iPhone e Android si provano sui telefoni veri**, dopo la pubblicazione.
- `?oggi=` e `?ora=` valgono anche qui, ma solo in prova locale: il Worker li accetta solo con `AMBIENTE=prova`.
- La **DEMO resta com'era**: senza `?dati=reale` non chiama il backend. In modalità reale la targhetta in alto dice «PROVA LOCALE».
- **Dall'11/12/2026 (fase 11, backend sul ramo `feature/oasis-athlete-integrazione`) sono collegati anche GPS, test VALD e radar**:
  `servizio-reale.js` legge `GET /v1/atleta/sport` (una sola richiesta per GPS e salti, tenuta **solo in memoria** per 60 secondi) e
  `GET /v1/atleta/radar`. Gli adattatori `daSportASedute` e `daSaltiAVald` cambiano solo nomi e unità (metri → km), senza calcoli:
  HSR = 20–25 km/h, Sprint = oltre 25 km/h, Player Load totale. Un dato mancante resta `null` e la schermata scrive «—» e «Dato non
  disponibile», mai 0.
  - Il radar lo calcola **solo il server**: l'app lo disegna, con la scritta «Radar provvisorio – in attesa di validazione dello Staff».
  - In My Player ID c'è la vista «Radar» e, sotto, la fonte e la data dell'ultimo caricamento (con «non aggiornato» oltre 7 giorni).
  - In Oggi c'è il riquadro «I tuoi numeri».
  - Dati sportivi DEMO: `node strumenti/avvia_locale.mjs --semina` nel backend (14 atleti fittizi).
- Restano non collegati (anche in modalità reale): palestra e avvisi.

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
│   │   └── real/           collegamento all'API OASIS (senza indirizzo configurato risponde «non collegato», senza rete)
│   ├── ui/                 guscio e menu, componenti, grafici SVG, icone
│   ├── questionari/        Morning Wellness, Body Map e RPE (08/12/2026):
│   │   ├── definizioni.js  domande, scale, icone, versioni (unica fonte dei testi dei questionari)
│   │   ├── bodymap-dati.js Body Map 2.0: 96 zone anatomiche con codici, geometria SVG, 12 distretti storici, corrispondenze
│   │   ├── bodymap.js      componente Body Map (due tocchi: parte del corpo → zona; davanti/dietro, elenco a 9 categorie)
│   │   ├── archivio-demo.js struttura dei dati, regole di salvataggio, correzioni, storico DEMO, vista unificata
│   │   ├── accesso.js      permessi per ruolo applicati AI DATI (datiPerRuolo)
│   │   └── esporta.js      Excel (.xlsx) e CSV: Morning, BodyMap (una riga per zona), RPE, Riepilogo
│   └── screens/            oggi, programma, palestra, avvisi, player-id, morning, rpe,
│                           questionario (parti comuni), profilo, accesso (DEMO)
├── css/questionari.css     stili di Morning, Body Map e RPE
├── staff-demo/             pagina staff DEMO: filtri, esportazione, Body Map di squadra, sblocco RPE
├── docs/                   QUESTIONARI.md, BODY_MAP.md, DATI_E_ESPORTAZIONE.md, SCALA_RPE_CONFRONTO.md,
│                           TEST_PRATICO_BODY_MAP.md, REQUISITI_FUTURI.md, PROPOSTA_REGISTRO_DECISIONI.md
└── prove/                  prove automatiche nel browser (218 controlli dal 15/12/2026), server ristretto e script
                            per la prova sul telefono (avvia_prova_telefono.ps1 e pulisci_prova_telefono.ps1,
                            da amministratore; procedura in docs/TEST_PRATICO_BODY_MAP.md)
```

Regole per chi modifica:

- **Testi**: mai scritti nelle schermate. Ogni testo ha una chiave in `strings/it.js` e la stessa in `strings/en.js`; le prove controllano che le chiavi coincidano. Nessuna traduzione automatica.
- **Colori**: rosso, giallo e verde solo per gli stati (fatto / da fare / in ritardo, priorità), sempre con segno o testo. I tipi di evento hanno colori propri, non di stato.
- **Dati**: le schermate leggono solo le forme di `contratti.js`. Un collegamento futuro trasforma i suoi dati in quelle forme: le schermate non cambiano.
- **forza.json** e il foglio **«Schede palestra»** restano due fonti distinte (`ProgrammaPalestra.fonte`): non si uniscono.
- Dopo ogni modifica: aprire `/oasis/prove/` (tutte superate) e guardare le sezioni in italiano e in inglese, su telefono e su computer.
