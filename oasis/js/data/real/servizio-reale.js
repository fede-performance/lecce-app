// SERVIZIO DEI DATI REALI · collegato all'API OASIS (Cloudflare Worker + D1).
//
// Stato al 08/12/2026: provato SOLO in locale (Worker su http://127.0.0.1:8787, dati fittizi). Nessun indirizzo
// online è configurato: CONFIG.api è vuoto finché il rilascio non è autorizzato.
// Si attiva soltanto con configurazione esplicita (?dati=reale) E un telefono collegato con il codice di attivazione:
//  - il codice personale dell'app attuale (?c= / localStorage lecce_c) NON si legge e NON vale come accesso;
//  - l'identità la decide il server dal token del telefono: qui non si invia mai l'ID dell'atleta;
//  - il token è l'unica cosa salvata (chiave oasis_token_dispositivo); le risposte restano solo sul server.
//
// Metodi collegati: profilo, oggi, eventi (sedute), rpeContesto, inviaMorning, morningDaCorreggere, inviaRpe.
// Non ancora collegati (rispondono «non collegato»): programmiPalestra, gps, vald, segnaAvviso, segnaTuttiLetti.
// avvisi: il nuovo sistema non ha ancora avvisi, quindi l'elenco è vuoto.
import { CONFIG } from '../../config.js';
import { memoria } from '../../core/store.js';
import { sceltaZona } from '../../questionari/bodymap-dati.js';
import { MORNING, SCALA_RPE } from '../../questionari/definizioni.js';

export class NonCollegato extends Error {
  constructor(metodo) { super('Dati reali non collegati: ' + metodo); this.codice = 'NON_COLLEGATO'; }
}

const CHIAVE_TOKEN = 'token_dispositivo';
const API_LOCALE = 'http://127.0.0.1:8787';
const CODICI_SCOLLEGATO = ['NON_AUTENTICATO', 'REVOCATO', 'SCADUTO', 'ATLETA_NON_ATTIVO'];

// Indirizzo dell'API: quello configurato oppure, SOLO aprendo l'app dal PC (127.0.0.1 o localhost) con ?api=locale,
// il Worker di prova sul PC. Da un indirizzo pubblico il parametro è ignorato.
export function indirizzoApi() {
  const qs = new URLSearchParams(location.search);
  if (qs.get('api') === 'locale' && ['127.0.0.1', 'localhost'].includes(location.hostname)) return API_LOCALE;
  return CONFIG.api || null;
}
export const eProvaLocale = () => indirizzoApi() === API_LOCALE;
export const tokenPresente = () => !!memoria.leggi(CHIAVE_TOKEN, null);

const erroreApi = (codice, messaggio, stato) => Object.assign(new Error(messaggio || codice), { codice, stato });

async function chiama(metodo, percorso, corpo, { conToken = true, tentativi = 1 } = {}) {
  const base = indirizzoApi();
  if (!base) throw new NonCollegato(percorso);
  const h = {};
  if (corpo !== undefined) h['content-type'] = 'application/json';
  if (conToken) {
    const tk = memoria.leggi(CHIAVE_TOKEN, null);
    if (!tk) throw erroreApi('NON_AUTENTICATO', 'Telefono non collegato', 401);
    h.authorization = 'Bearer ' + tk;
  }
  const qs = new URLSearchParams(location.search);
  if (eProvaLocale() && qs.get('ora') && qs.get('oggi')) h['x-oasis-ora-prova'] = `${qs.get('oggi')}T${qs.get('ora')}`;   // solo prova locale
  let r;
  for (let i = 0; ; i++) {
    try {
      r = await fetch(base + percorso, { method: metodo, headers: h, body: corpo === undefined ? undefined : JSON.stringify(corpo), cache: 'no-store', credentials: 'omit' });
      break;
    } catch (e) {
      // rete assente: si riprova una volta con la STESSA chiave d'invio (il server non crea doppioni)
      if (i + 1 >= tentativi) throw erroreApi('RETE', 'Connessione non disponibile', 0);
      await new Promise(res => setTimeout(res, 800));
    }
  }
  let dati = null;
  try { dati = await r.json(); } catch { dati = null; }
  if (!r.ok) {
    const codice = (dati && dati.codice) || 'ERRORE_' + r.status;
    if (conToken && CODICI_SCOLLEGATO.includes(codice)) {
      memoria.togli(CHIAVE_TOKEN);
      window.dispatchEvent(new CustomEvent('oasis:scollegato', { detail: { codice } }));
    }
    throw erroreApi(codice, dati && dati.messaggio, r.status);
  }
  return dati;
}
const chiaveInvio = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));

// Collegamento del telefono con il codice monouso dato dallo staff (non fa parte del contratto delle schermate).
export async function attivaTelefono(codice) {
  const r = await chiama('POST', '/v1/atleta/attiva', { codice: String(codice || ''), nome_dispositivo: (navigator.userAgentData?.platform || navigator.platform || '').slice(0, 60) }, { conToken: false });
  memoria.scrivi(CHIAVE_TOKEN, r.token);
  return r.atleta;
}
export async function scollegaTelefono() {
  try { await chiama('POST', '/v1/atleta/esci'); } finally { memoria.togli(CHIAVE_TOKEN); }
}

export function creaServizioReale() {
  const non = (metodo) => () => Promise.reject(new NonCollegato(metodo));
  const metodi = {
    profilo: () => chiama('GET', '/v1/atleta/profilo'),
    oggi: () => chiama('GET', '/v1/atleta/oggi'),
    eventi: (dal, al) => chiama('GET', `/v1/atleta/eventi?dal=${encodeURIComponent(dal)}&al=${encodeURIComponent(al)}`),
    avvisi: () => Promise.resolve([]),
    segnaAvviso: non('segnaAvviso'),
    segnaTuttiLetti: non('segnaTuttiLetti'),
    programmiPalestra: non('programmiPalestra'),
    gps: non('gps'),
    vald: non('vald'),
    // Morning: al server vanno solo le risposte e, per ogni zona, codice, lato, vista e modo di scelta.
    inviaMorning(risposte = {}, zone = [], { correzione = false } = {}) {
      const r = { ...Object.fromEntries(MORNING.voci.map(v => [v.k, risposte[v.k]])), dolore: risposte.dolore };
      if (risposte.dolore && risposte.natura) r.natura = risposte.natura;
      return chiama('POST', '/v1/atleta/morning', {
        chiave_invio: chiaveInvio(), versione: MORNING.versione, correzione: !!correzione, risposte: r,
        zone: risposte.dolore ? zone.map(z => ({ codice: z.codice, lato: z.lato, vista: z.vista ?? null, fonte_selezione: z.fonte_selezione || 'mappa' })) : [],
      }, { tentativi: 2 });
    },
    async morningDaCorreggere() {
      const p = await chiama('GET', '/v1/atleta/morning/da-correggere');
      if (!p) return null;
      // le zone tornano nella stessa forma della Body Map (sceltaZona), come nella DEMO
      return { ...p, zone: p.zone.map(z => sceltaZona(z.codice, z.lato, z.fonte_selezione, z.vista)) };
    },
    inviaRpe: ({ seduta_id, valore }) => chiama('POST', '/v1/atleta/rpe', { chiave_invio: chiaveInvio(), versione: SCALA_RPE.versione, seduta_id, valore }, { tentativi: 2 }),
    rpeContesto: () => chiama('GET', '/v1/atleta/rpe'),
  };
  // Senza indirizzo dell'API configurato (oggi sempre, fuori dalla prova locale) OGNI metodo risponde «non collegato»
  // senza nessuna chiamata di rete, avvisi compresi.
  return Object.fromEntries(Object.entries(metodi).map(([nome, f]) =>
    [nome, (...a) => (indirizzoApi() ? f(...a) : Promise.reject(new NonCollegato(nome)))]));
}
