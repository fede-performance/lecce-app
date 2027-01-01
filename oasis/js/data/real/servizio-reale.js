// SERVIZIO DEI DATI REALI · collegato all'API OASIS (Cloudflare Worker + D1).
//
// Stato al 08/12/2026: provato SOLO in locale (Worker su http://127.0.0.1:8787, dati fittizi). Nessun indirizzo
// online è configurato: CONFIG.api è vuoto finché il rilascio non è autorizzato.
// Si attiva soltanto con configurazione esplicita (?dati=reale) E un telefono collegato con il codice di attivazione:
//  - il codice personale dell'app attuale (?c= / localStorage lecce_c) NON si legge e NON vale come accesso;
//  - l'identità la decide il server dal token del telefono: qui non si invia mai l'ID dell'atleta;
//  - il token è l'unica cosa salvata (chiave oasis_token_dispositivo); le risposte restano solo sul server.
//
// Metodi collegati: profilo, oggi, eventi (sedute), rpeContesto, inviaMorning, morningDaCorreggere, inviaRpe,
// gps, vald (da GET /v1/atleta/sport, dall'11/12/2026) e radar (GET /v1/atleta/radar: calcolato SOLO dal server).
// (31/12/2026) avvisi dello staff collegati: avvisi, segnaAvviso, segnaTuttiLetti (GET/POST /v1/atleta/avvisi…).
// Non ancora collegato (risponde «non collegato»): programmiPalestra.
import { CONFIG } from '../../config.js';
import { memoria } from '../../core/store.js';
import { sceltaZona } from '../../questionari/bodymap-dati.js';
import { MORNING, SCALA_RPE } from '../../questionari/definizioni.js';
import { creaPasskey, usaPasskey } from '../../core/webauthn.js';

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
// ---------- dati sportivi: dalla forma del server a quella delle schermate (nessun calcolo, nessun valore inventato) ----------
// Il server restituisce SOLO le righe dell'atleta del token: qui non si passa mai un identificativo.
// null resta null («dato non disponibile»): mai sostituito con zero.
const nn = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const tondo = (v, c) => (v === null ? null : Math.round(v * 10 ** c) / 10 ** c);
export function daSportASedute(risposta) {
  const sedute = (risposta.gps || []).map(r => ({
    id: `gps-${r.data}-${r.sessione}${r.tipo === 'individuale' ? '-ind' : ''}`, data: r.data, sessione: r.sessione, tipo: r.tipo, ufficiale: !!r.ufficiale,
    md: r.md || null, gara: r.gara || null, minuti: nn(r.minuti),
    td_km: tondo(nn(r.distanza_m) === null ? null : nn(r.distanza_m) / 1000, 2),
    hsr_m: nn(r.d2025_m),          // 20–25 km/h («Distance 20-25 km/h»), come HSR nel Performance Lab
    sprint_m: nn(r.d25_m),         // oltre 25 km/h («Distance > 25 km/h»)
    d20_m: nn(r.d20_m),            // oltre 20 km/h: solo per il radar di gara, non è l'HSR
    acc_n: nn(r.acc), dec_n: nn(r.dec), vmax_kmh: nn(r.vmax_kmh), player_load: nn(r.player_load),
  }));
  return {
    allenamenti: sedute.filter(x => x.tipo === 'allenamento'), gare: sedute.filter(x => x.tipo === 'gara'),
    individuali: sedute.filter(x => x.tipo === 'individuale'),   // (01/01/2027) sedute individuali di campo: mai nei totali o nelle medie
    aggiornamento: risposta.aggiornamento || null, metriche: risposta.metriche || null, dal: risposta.dal, al: risposta.al, fonte: 'oasis',
  };
}
// Dal 12/12/2026 il server manda TUTTI i tentativi (campo «tentativo»). La schermata mostra un valore per giorno:
// il migliore secondo la direzione della metrica (più alto per altezza, RSI e forza; più basso per l'asimmetria),
// come il radar del server. L'asimmetria è l'entità senza segno (asimmetria_entita_pct); quella con segno non arriva più.
const METRICA_APP = { altezza_cm: 'altezza', asimmetria_entita_pct: 'asimmetria', rsi_mod: 'rsi', forza_picco_rel: 'forza_rel' };
const UNITA_APP = { altezza: 'cm', asimmetria: '%', rsi: 'm/s', forza_rel: 'N/kg' };
const MIGLIORE_BASSO = new Set(['asimmetria']);
export function daSaltiAVald(risposta) {
  const giorni = new Map();
  for (const r of risposta.salti || []) {
    const metrica = METRICA_APP[r.metrica], valore = nn(r.valore);
    if (!metrica || valore === null) continue;
    const id = `vald-${r.data}-${r.test}-${metrica}`, prima = giorni.get(id);
    const meglio = !prima || (MIGLIORE_BASSO.has(metrica) ? valore < prima.valore : valore > prima.valore);
    if (meglio) giorni.set(id, { id, data: r.data, test: r.test, metrica, valore, unita: UNITA_APP[metrica], tentativi: (prima?.tentativi || 0) + 1 });
    else prima.tentativi += 1;
  }
  return [...giorni.values()];
}
// Una sola richiesta per gps() e vald() aperti insieme; la risposta resta SOLO in memoria (mai su disco) per 60 secondi.
let richiestaSport = null;
function sportAtleta() {
  if (!richiestaSport || Date.now() - richiestaSport.quando > 60000) {
    // dal = circa un anno fa; «al» lo decide il server (la sua data di oggi): così un orologio del telefono avanti non dà errore
    const d = new Date(Date.now() - 360 * 86400000);   // margine per un orologio del telefono indietro (il server accetta fino a 366 giorni)
    const dal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const p = chiama('GET', `/v1/atleta/sport?dal=${dal}`);
    richiestaSport = { quando: Date.now(), p };
    p.catch(() => { if (richiestaSport && richiestaSport.p === p) richiestaSport = null; });
  }
  return richiestaSport.p;
}
window.addEventListener('oasis:scollegato', () => { richiestaSport = null; });

const chiaveInvio = () => (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''));

// Collegamento del telefono con il codice monouso dato dallo staff (non fa parte del contratto delle schermate).
const nomeTelefono = () => (navigator.userAgentData?.platform || navigator.platform || '').slice(0, 60);
export async function attivaTelefono(codice) {
  const r = await chiama('POST', '/v1/atleta/attiva', { codice: String(codice || ''), nome_dispositivo: nomeTelefono() }, { conToken: false });
  memoria.scrivi(CHIAVE_TOKEN, r.token);
  return r.atleta;
}
// ---------- (fase 23) passkey: primo collegamento con il codice, entrate successive con impronta, volto o PIN ----------
export async function collegaConPasskey(codice) {
  const o = await chiama('POST', '/v1/atleta/passkey/registrazione/opzioni', { codice: String(codice || '') }, { conToken: false });
  const risposta = await creaPasskey(o.opzioni);
  const r = await chiama('POST', '/v1/atleta/passkey/registrazione/verifica', { sfida_id: o.sfida_id, risposta, nome_dispositivo: nomeTelefono() }, { conToken: false });
  memoria.scrivi(CHIAVE_TOKEN, r.token);
  return r.atleta;
}
export async function entraConPasskey() {
  const o = await chiama('POST', '/v1/atleta/passkey/accesso/opzioni', {}, { conToken: false });
  const risposta = await usaPasskey(o.opzioni);
  const r = await chiama('POST', '/v1/atleta/passkey/accesso/verifica', { sfida_id: o.sfida_id, risposta, nome_dispositivo: nomeTelefono() }, { conToken: false });
  memoria.scrivi(CHIAVE_TOKEN, r.token);
  return r.atleta;
}
export async function aggiungiPasskey() {
  const o = await chiama('POST', '/v1/atleta/passkey/aggiungi/opzioni', {});
  const risposta = await creaPasskey(o.opzioni);
  return chiama('POST', '/v1/atleta/passkey/aggiungi/verifica', { sfida_id: o.sfida_id, risposta, nome_dispositivo: nomeTelefono() });
}
export const elencoPasskey = () => chiama('GET', '/v1/atleta/passkey').then(r => r.passkey);
export async function togliPasskey(id) {
  const r = await chiama('POST', '/v1/atleta/passkey/revoca', { passkey_id: id });
  if (r.questo_telefono) { memoria.togli(CHIAVE_TOKEN); richiestaSport = null; }   // la sessione di questo telefono è stata chiusa dal server
  return r;
}

// (30/12/2026) notifiche OASIS: stato e chiave pubblica del server, iscrizione e prova di QUESTO telefono
export const statoNotifiche = () => chiama('GET', '/v1/atleta/notifiche');
export const iscriviNotifiche = (iscrizione) => chiama('POST', '/v1/atleta/notifiche/iscrivi', iscrizione);
export const disiscriviNotifiche = (endpoint) => chiama('POST', '/v1/atleta/notifiche/disiscrivi', { endpoint });
export const provaNotifiche = () => chiama('POST', '/v1/atleta/notifiche/prova', {});

export async function scollegaTelefono() {
  try { await chiama('POST', '/v1/atleta/esci'); } finally { memoria.togli(CHIAVE_TOKEN); richiestaSport = null; }
}

export function creaServizioReale() {
  const non = (metodo) => () => Promise.reject(new NonCollegato(metodo));
  const metodi = {
    profilo: () => chiama('GET', '/v1/atleta/profilo'),
    oggi: () => chiama('GET', '/v1/atleta/oggi'),
    eventi: (dal, al) => chiama('GET', `/v1/atleta/eventi?dal=${encodeURIComponent(dal)}&al=${encodeURIComponent(al)}`),
    avvisi: () => chiama('GET', '/v1/atleta/avvisi'),
    segnaAvviso: (id, letto) => chiama('POST', '/v1/atleta/avvisi/letto', { id, letto: !!letto }),
    segnaTuttiLetti: () => chiama('POST', '/v1/atleta/avvisi/tutti-letti', {}),
    programmiPalestra: non('programmiPalestra'),
    gps: () => sportAtleta().then(daSportASedute),
    vald: () => sportAtleta().then(daSaltiAVald),
    radar: () => chiama('GET', '/v1/atleta/radar'),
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
    inviaRpe: ({ seduta_id, valore } = {}) => chiama('POST', '/v1/atleta/rpe', { chiave_invio: chiaveInvio(), versione: SCALA_RPE.versione, seduta_id, valore }, { tentativi: 2 }),
    rpeContesto: () => chiama('GET', '/v1/atleta/rpe'),
  };
  // Senza indirizzo dell'API configurato (oggi sempre, fuori dalla prova locale) OGNI metodo risponde «non collegato»
  // senza nessuna chiamata di rete, avvisi compresi.
  return Object.fromEntries(Object.entries(metodi).map(([nome, f]) =>
    [nome, (...a) => (indirizzoApi() ? f(...a) : Promise.reject(new NonCollegato(nome)))]));
}
