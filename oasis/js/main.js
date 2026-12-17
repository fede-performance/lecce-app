// OASIS ATHLETE · avvio.
// Questa app vive in /oasis/ accanto all'app attuale (index.html nella cartella principale) e NON:
// - collega il manifest né registra un service worker (l'installazione resta quella attuale);
// - carica OneSignal (le notifiche restano quelle attuali);
// - legge le chiavi dell'app attuale (lecce_c, lecce_cache, lecce_av).
import { linguaIniziale, impostaLingua, t, lingua } from './core/i18n.js';
import { store } from './core/store.js';
import { fissaOggi, fissaOra, oggiIso } from './core/format.js';
import { avviaRouter, rottaAttuale, vai } from './core/router.js';
import { servizio, scegliModalita, eDemo } from './data/servizio.js';
import { tokenPresente } from './data/real/servizio-reale.js';
import { disegnaGuscio, segnaSezione } from './ui/guscio.js';
import { fotoGiocatore } from './ui/foto.js';
import { errore, caricamento } from './ui/componenti.js';
import { attivaGrafici } from './ui/grafici.js';

import oggi from './screens/oggi.js';
import programma from './screens/programma.js';
import palestra from './screens/palestra.js';
import avvisi from './screens/avvisi.js';
import playerId from './screens/player-id.js';
import morning from './screens/morning.js';
import rpe from './screens/rpe.js';
import profilo from './screens/profilo.js';
import accesso, { segnalaScollegato, impostaCodiceQr, codiceQrInAttesa } from './screens/accesso.js';
import { memoria } from './core/store.js';

const SCHERMATE = { oggi, programma, palestra, avvisi, id: playerId, morning, rpe, profilo, accesso };
const MENU = { morning: 'oggi', rpe: 'oggi', profilo: null, accesso: null };

// (fase 22) QR del tagliando: …/oasis/#codice=XXXXX-XXXXX. Il codice resta solo in memoria e il frammento si toglie SUBITO
// dalla barra degli indirizzi e dalla cronologia (il frammento non arriva mai al server delle pagine).
const daQr = location.hash.match(/^#codice=([A-Za-z0-9-]{10,16})$/);
if (daQr) { impostaCodiceQr(daQr[1].toUpperCase()); history.replaceState(null, '', location.pathname + location.search + '#/accesso'); }

// Parametri solo per le prove: ?oggi=AAAA-MM-GG fissa il giorno, ?ora=HH:MM l'ora, ?dati=reale prova lo scheletro dei dati veri.
const qs = new URLSearchParams(location.search);
fissaOggi(qs.get('oggi'));
fissaOra(qs.get('ora'));
scegliModalita(qs.get('dati'));

const radice = document.getElementById('app');
let profiloGiocatore = null;
let disegnoInCorso = 0;

async function aggiornaNonLetti() {
  try {
    const lista = await servizio().avvisi();
    store.set({ nonLetti: lista.filter(a => !a.letto && !(a.scadenza && a.scadenza < oggiIso())).length });
  } catch { store.set({ nonLetti: 0 }); }
}

async function disegna() {
  const giro = ++disegnoInCorso;
  const rotta = rottaAttuale();
  // DEMO: la schermata di accesso compare finché non si entra nella demo (nessuna credenziale controllata).
  // REALE: si entra solo con il telefono collegato (token del dispositivo dato dal server).
  const entrato = eDemo() ? memoria.leggi('demo_entrato', false) : (tokenPresente() && !codiceQrInAttesa());
  if (!entrato && rotta.sezione !== 'accesso') return vai('accesso', [], {}, { sostituisci: true });
  const schermata = SCHERMATE[rotta.sezione];
  const ctx = { rotta, servizio: servizio(), profilo: profiloGiocatore, ridisegna: disegna, aggiornaNonLetti };

  if (rotta.sezione === 'accesso') {
    radice.innerHTML = `<div id="pagina" class="pagina-accesso"></div>`;
  } else if (!radice.querySelector('.app')) {
    disegnaGuscio(radice, { iniziali: profiloGiocatore ? profiloGiocatore.nome[0] + profiloGiocatore.cognome[0] : '··', foto: fotoGiocatore(profiloGiocatore) });
  }
  segnaSezione(radice, MENU[rotta.sezione] !== undefined ? MENU[rotta.sezione] : rotta.sezione);
  // Il contenuto nuovo va in un contenitore NUOVO, messo al posto del vecchio solo quando è pronto:
  // niente schermo vuoto tra un tocco e l'altro, e gli ascoltatori dei clic non si accumulano.
  const vecchia = radice.querySelector('#pagina');
  const pagina = vecchia.cloneNode(false);
  const metti = (html) => { pagina.innerHTML = html; const ora = radice.querySelector('#pagina'); if (ora !== pagina) ora.replaceWith(pagina); };

  if (!schermata) {
    metti(`<div class="errore-blocco"><h1>${t('errore_pagina')}</h1><p>${t('errore_pagina_testo')}</p><a class="btn btn-primario" href="#/oggi">${t('torna_oggi')}</a></div>`);
    document.title = t('errore_pagina') + ' · OASIS Athlete';
    return;
  }
  vecchia.setAttribute('aria-busy', 'true');
  // la rotella compare solo se i dati tardano più di 150 ms
  const timer = setTimeout(() => { if (giro === disegnoInCorso) { const v = radice.querySelector('#pagina'); if (v) v.innerHTML = caricamento(); } }, 150);
  try {
    const html = await schermata.disegna(ctx);
    if (giro !== disegnoInCorso) return;
    clearTimeout(timer);
    metti(html);
    schermata.collega && schermata.collega(pagina, ctx);
  } catch (e) {
    if (giro !== disegnoInCorso) return;
    clearTimeout(timer);
    console.error('[OASIS] errore nella sezione', rotta.sezione, e);
    metti(errore(e));
    pagina.querySelector('[data-azione="riprova"]')?.addEventListener('click', disegna);
  }
  pagina.removeAttribute('aria-busy');
  document.title = `${schermata.titolo ? t(schermata.titolo) + ' · ' : ''}OASIS Athlete`;
}

// il server ha rifiutato il collegamento (revocato, scaduto, atleta non attivo): si torna al codice di attivazione
window.addEventListener('oasis:scollegato', () => { profiloGiocatore = null; segnalaScollegato(); vai('accesso', [], {}, { sostituisci: true }); });

async function avvia() {
  impostaLingua(linguaIniziale());
  attivaGrafici(radice);
  try { profiloGiocatore = await servizio().profilo(); } catch { profiloGiocatore = null; }
  await aggiornaNonLetti();

  let rottaPrima = rottaAttuale().sezione;
  avviaRouter(() => {
    const ora = rottaAttuale().sezione;
    if (ora !== rottaPrima) { window.scrollTo(0, 0); rottaPrima = ora; }
    disegna();
  });
  // cambio di lingua o di avvisi non letti: si ridisegna guscio e pagina, senza ricaricare
  let ultimo = { lingua: lingua(), nonLetti: store.get('nonLetti') };
  store.ascolta((s) => {
    if (s.lingua !== ultimo.lingua || s.nonLetti !== ultimo.nonLetti) {
      ultimo = { lingua: s.lingua, nonLetti: s.nonLetti };
      const app = radice.querySelector('.app');
      if (app) { const y = window.scrollY; app.remove(); radice.innerHTML = ''; disegna().then(() => window.scrollTo(0, y)); }
      else disegna();
    }
  });
  if (!location.hash) history.replaceState(null, '', '#/oggi');
  disegna();
}

avvia();
