// ARCHIVIO DEI QUESTIONARI · versione DEMO (tutto inventato, tutto su questo browser).
//
// Riproduce la STRUTTURA DEI DATI prevista per il sistema vero (docs/DATI_E_ESPORTAZIONE.md):
//   questionari          una riga per INVIO (id unico, giocatore, data e ora, tipo, versione, seduta, stato)
//                        Morning corretto = nuova riga con revisione n+1, stesso gruppo_id, «sostituisce_id»
//                        che punta alla precedente. Nulla si cancella; la versione valida è l'ultima revisione.
//   risposte_morning     le 5 voci, il Sì/No del dolore, la natura del fastidio (facoltativa), la readiness
//   zone_bodymap         UNA RIGA PER ZONA, collegata al questionario (relazione 1 → molti), con codice anatomico
//   risposte_rpe         valore, seduta
//   sblocchi_rpe         RPE in ritardo consentiti dallo staff
//   storico_precedente   righe nel formato del foglio attuale (colonne A–L), SEPARATE e mai modificate
//
// Le compilazioni fatte nella demo dall'atleta finiscono nella chiave oasis_demo_archivio.
// Lo storico degli altri giocatori fittizi è generato dalla data di oggi (stessi numeri a parità di giorno).
// Nel sistema vero data e ora le decide il SERVER; qui le decide il browser (dichiarato nella documentazione).
import { oggiIso, oraAdesso, piuGiorni } from '../core/format.js';
import { memoria } from '../core/store.js';
import { creaEventi, PROFILO_DEMO } from '../data/demo/dati-demo.js';
import { MORNING, readiness, morningCompleto, SCALA_RPE, valoreRpeAmmesso } from './definizioni.js';
import { zona, sceltaZona, valoreStorico, scriveStorico, SEPARATORE_STORICO, VALORE_NESSUNA_ZONA } from './bodymap-dati.js';

export const SCHEMA = 2;                   // 2 = Body Map anatomica e revisioni (le prove della versione 1 si ignorano)
const CHIAVE = 'demo_archivio';
export const GIORNI_OASIS = 21;            // demo: OASIS «in uso» da 21 giorni
export const GIORNI_STORICO = 28;          // demo: 28 giorni di storico precedente prima di OASIS
export const NATURE = MORNING.natura.opzioni.map(o => o.k);

// Giocatori fittizi (nessun nome della rosa vera). L'id è la chiave: il cognome serve solo a leggere.
export const GIOCATORI_DEMO = [
  { id: PROFILO_DEMO.id, nome: PROFILO_DEMO.nome, cognome: PROFILO_DEMO.cognome, ruolo: PROFILO_DEMO.ruolo },
  { id: 'demo-01', nome: 'Nicola', cognome: 'Bassi', ruolo: 'POR' },
  { id: 'demo-02', nome: 'Marco', cognome: 'Sartori', ruolo: 'DC' },
  { id: 'demo-05', nome: 'Luca', cognome: 'Moretti', ruolo: 'DC' },
  { id: 'demo-07', nome: 'Andrea', cognome: 'Caruso', ruolo: 'EST' },
  { id: 'demo-10', nome: 'Davide', cognome: 'Fontana', ruolo: 'ATe' },
  { id: 'demo-14', nome: 'Simone', cognome: 'De Santis', ruolo: 'CC' },
  { id: 'demo-19', nome: 'Paolo', cognome: 'Ferretti', ruolo: 'ATc' },
];
export const giocatore = (id) => GIOCATORI_DEMO.find(g => g.id === id);

// ---------- sedute e finestre RPE ----------
const TIPI_RPE = ['allenamento', 'recupero', 'gara'];
const DURATA = { allenamento: 90, recupero: 60, gara: 120 };
export const FINESTRA_RPE_MIN = 120;       // l'RPE si compila dalla fine della seduta per 2 ore (confermato il 08/12/2026)
const minuti = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const hhmm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function sedutaDaEvento(e) {
  const durata = DURATA[e.tipo];
  const fine = minuti(e.ora) + durata;
  return { id: 'S-' + e.id, evento_id: e.id, data: e.data, ora: e.ora, fine: hhmm(fine), tipo: e.tipo, md: e.md || null,
    titolo: e.titolo, durata_min: durata, apertura: hhmm(fine), scadenza: hhmm(fine + FINESTRA_RPE_MIN) };
}
export function seduteDelGiorno(eventi, data) {
  return eventi.filter(e => e.data === data && TIPI_RPE.includes(e.tipo) && e.ora).map(sedutaDaEvento).sort((a, b) => a.ora.localeCompare(b.ora));
}
// Stato di ogni seduta per il giocatore: il giocatore NON sceglie la seduta, la decide questa regola.
export function statoSedute(sedute, ora, compilate = new Set(), sbloccate = new Set()) {
  return sedute.map(s => {
    let stato;
    if (compilate.has(s.id)) stato = 'compilata';
    else if (ora < s.apertura) stato = 'non_aperta';
    else if (ora <= s.scadenza) stato = 'aperta';
    else stato = sbloccate.has(s.id) ? 'sbloccata' : 'chiusa';
    return { seduta: s, stato };
  });
}

// ---------- revisioni del Morning ----------
// Per ogni gruppo (il Morning di un giocatore in un giorno) vale l'ULTIMA revisione. Calcolato, mai scritto sopra.
export function idValidi(questionari) {
  const ultima = {};
  for (const q of questionari) if (q.tipo === 'morning') {
    const g = q.gruppo_id || q.id;
    if (!ultima[g] || (q.revisione || 1) > (ultima[g].revisione || 1)) ultima[g] = q;
  }
  return new Set([...Object.values(ultima).map(q => q.id), ...questionari.filter(q => q.tipo !== 'morning').map(q => q.id)]);
}

// ---------- archivio sul browser ----------
const vuoto = () => ({ schema: SCHEMA, questionari: [], risposte_morning: [], zone_bodymap: [], risposte_rpe: [], sblocchi_rpe: [] });
export function leggiArchivio() {
  const a = memoria.leggi(CHIAVE, null);
  return a && a.schema === SCHEMA ? a : vuoto();
}
const salva = (a) => memoria.scrivi(CHIAVE, a);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const adesso = () => `${oggiIso()}T${oraAdesso()}:00`;
const errore = (codice, msg) => Object.assign(new Error(msg), { codice });

// ---------- limite per correggere il Morning (deciso il 08/12/2026) ----------
// La correzione è ammessa solo nel giorno di compilazione ed entro le 12:00 comprese (12:00 sì, 12:01 no).
// Unico punto da cambiare: in futuro il valore lo imposterà l'Admin (impostazione del club salvata sul server),
// e questa funzione lo leggerà da lì. Nessun altro file scrive l'orario.
export const IMPOSTAZIONI_MORNING = { limite_correzione: '12:00' };
export const limiteCorrezione = () => IMPOSTAZIONI_MORNING.limite_correzione;
export const correzioneAperta = (ora = oraAdesso()) => ora <= limiteCorrezione();

function morningDiOggi(a, giocatoreId, data) {
  const lista = a.questionari.filter(q => q.tipo === 'morning' && q.giocatore_id === giocatoreId && q.data_riferimento === data);
  return lista.sort((x, y) => (x.revisione || 1) - (y.revisione || 1));
}

/**
 * Registra un Morning (o la sua correzione nella stessa giornata).
 * @param {string} giocatoreId
 * @param {object} risposte  5 voci, dolore (true/false), natura (facoltativa: muscolo|tendine|osso_articolazione|non_so|null)
 * @param {Array} zone       righe di sceltaZona (codice, lato, vista, fonte…); ignorate se dolore = false
 * @param {{correzione?: boolean}} opzioni  correzione = nuova revisione dell'invio di oggi
 */
export function registraMorning(giocatoreId, risposte, zone, { correzione = false } = {}) {
  if (!morningCompleto(risposte, zone)) throw errore('INCOMPLETO', 'Questionario incompleto');
  const natura = risposte.dolore ? (risposte.natura ?? null) : null;
  if (natura !== null && !NATURE.includes(natura)) throw errore('VALORE_NON_AMMESSO', 'Natura del fastidio non prevista');
  const zoneOk = (risposte.dolore ? zone : []).map(z => {
    const zz = zona(z.codice);
    if (!zz || !(zz.centrale ? ['C'] : ['DX', 'SX']).includes(z.lato)) throw errore('ZONA_SCONOSCIUTA', 'Zona non prevista: ' + z.codice + '.' + z.lato);
    return sceltaZona(z.codice, z.lato, z.fonte_selezione || 'mappa', z.vista || null);
  });
  if (new Set(zoneOk.map(z => z.codice_completo)).size !== zoneOk.length) throw errore('ZONA_DOPPIA', 'La stessa zona è stata indicata due volte');
  const a = leggiArchivio(), data = oggiIso();
  const precedenti = morningDiOggi(a, giocatoreId, data);
  if (precedenti.length && !correzione) throw errore('GIA_INVIATO', 'Morning già inviato oggi');
  if (!precedenti.length && correzione) throw errore('NIENTE_DA_CORREGGERE', 'Nessun Morning di oggi da correggere');
  if (correzione && !correzioneAperta()) throw errore('CORREZIONE_SCADUTA', `Correzione possibile solo fino alle ${limiteCorrezione()}`);
  const ultimo = precedenti[precedenti.length - 1];
  const q = { id: uuid(), tipo: 'morning', versione: MORNING.versione, giocatore_id: giocatoreId, creato_server: adesso(),
    data_riferimento: data, seduta_id: null, stato: 'inviato', fonte: 'oasis_demo',
    revisione: ultimo ? (ultimo.revisione || 1) + 1 : 1, gruppo_id: ultimo ? (ultimo.gruppo_id || ultimo.id) : null, sostituisce_id: ultimo ? ultimo.id : null };
  if (!q.gruppo_id) q.gruppo_id = q.id;
  const r = { questionario_id: q.id, ...Object.fromEntries(MORNING.voci.map(v => [v.k, risposte[v.k]])), dolore: risposte.dolore, natura_fastidio: natura, readiness: readiness(risposte) };
  const righeZone = zoneOk.map(z => ({ id: uuid(), questionario_id: q.id, ...z }));
  a.questionari.push(q); a.risposte_morning.push(r); a.zone_bodymap.push(...righeZone);
  salva(a);
  return { questionario: q, readiness: r.readiness };
}

export function registraRpe(giocatoreId, sedutaId, valore) {
  if (!valoreRpeAmmesso(valore)) throw errore('VALORE_NON_AMMESSO', 'Valore fuori scala');
  const a = leggiArchivio(), data = oggiIso();
  const sedute = seduteDelGiorno(creaEventi(data), data);
  const compilate = new Set(a.questionari.filter(q => q.tipo === 'rpe' && q.giocatore_id === giocatoreId && q.stato === 'inviato').map(q => q.seduta_id));
  const sbloccate = new Set(a.sblocchi_rpe.filter(s => s.giocatore_id === giocatoreId).map(s => s.seduta_id));
  const voce = statoSedute(sedute, oraAdesso(), compilate, sbloccate).find(x => x.seduta.id === sedutaId);
  if (!voce) throw errore('SEDUTA_SCONOSCIUTA', 'La seduta non è di oggi');
  if (voce.stato === 'compilata') throw errore('GIA_INVIATO', 'RPE già inviato per questa seduta');
  if (!['aperta', 'sbloccata'].includes(voce.stato)) throw errore('SEDUTA_NON_APERTA', 'Finestra RPE non aperta');
  const q = { id: uuid(), tipo: 'rpe', versione: SCALA_RPE.versione, giocatore_id: giocatoreId, creato_server: adesso(),
    data_riferimento: data, seduta_id: sedutaId, stato: 'inviato', fonte: 'oasis_demo' };
  a.questionari.push(q);
  a.risposte_rpe.push({ questionario_id: q.id, seduta_id: sedutaId, valore, in_ritardo: voce.stato === 'sbloccata' });
  salva(a);
  return { questionario: q, valore };
}

export function sbloccaRpe(giocatoreId, sedutaId, autore) {
  const a = leggiArchivio();
  if (!a.sblocchi_rpe.some(s => s.giocatore_id === giocatoreId && s.seduta_id === sedutaId)) {
    a.sblocchi_rpe.push({ id: uuid(), giocatore_id: giocatoreId, seduta_id: sedutaId, autore, quando: adesso() });
    salva(a);
  }
}

// Stato di oggi per l'atleta: SOLO compilato / ora / readiness / numero di invii. Nessuna zona, nessuno storico.
export function statoAtleta(giocatoreId) {
  const a = leggiArchivio(), data = oggiIso();
  const lista = morningDiOggi(a, giocatoreId, data);
  const m = lista[lista.length - 1];
  const rm = m && a.risposte_morning.find(r => r.questionario_id === m.id);
  const sedute = seduteDelGiorno(creaEventi(data), data);
  const rpeQ = a.questionari.filter(q => q.tipo === 'rpe' && q.giocatore_id === giocatoreId && q.data_riferimento === data && q.stato === 'inviato');
  const compilate = new Set(rpeQ.map(q => q.seduta_id));
  const sbloccate = new Set(a.sblocchi_rpe.filter(s => s.giocatore_id === giocatoreId).map(s => s.seduta_id));
  return {
    morning: m ? { compilato: true, ora: m.creato_server.slice(11, 16), prima_ora: lista[0].creato_server.slice(11, 16), invii: lista.length, readiness: rm.readiness, correggibile: correzioneAperta(), limite_correzione: limiteCorrezione() }
      : { compilato: false, ora: null, prima_ora: null, invii: 0, readiness: null, correggibile: false, limite_correzione: limiteCorrezione() },
    sedute: statoSedute(sedute, oraAdesso(), compilate, sbloccate).map(x => ({ ...x,
      ora_invio: (rpeQ.find(q => q.seduta_id === x.seduta.id)?.creato_server || '').slice(11, 16) || null })),
  };
}

// Per CORREGGERE il Morning di oggi: le risposte dell'ultimo invio di OGGI del giocatore stesso (mai giorni passati).
export function morningDaCorreggere(giocatoreId) {
  const a = leggiArchivio(), data = oggiIso();
  const lista = morningDiOggi(a, giocatoreId, data);
  const m = lista[lista.length - 1];
  if (!m || !correzioneAperta()) return null;   // dopo il limite le risposte non si riaprono
  const r = a.risposte_morning.find(x => x.questionario_id === m.id);
  const zone = a.zone_bodymap.filter(z => z.questionario_id === m.id).map(({ id, questionario_id, ...z }) => z);
  return { ora: m.creato_server.slice(11, 16), risposte: { ...Object.fromEntries(MORNING.voci.map(v => [v.k, r[v.k]])), dolore: r.dolore, natura: r.natura_fastidio }, zone };
}

// ---------- storico dimostrativo generato (altri giocatori e giorni passati) ----------
function generatore(seme) {
  let h = 2166136261;
  for (let i = 0; i < seme.length; i++) h = Math.imul(h ^ seme.charCodeAt(i), 16777619);
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
const limita = (v) => Math.max(1, Math.min(5, Math.round(v)));
// zone frequenti nel calcio (DEMO): codice, vista di scelta
const ZONE_FREQUENTI = ['CA.RF.P', 'CA.VM', 'CA.VL.M', 'CM.ADD_LUNGO', 'TA.INGUINALE', 'CP.BF.M', 'CP.BF.P', 'CP.ST.P', 'GP.GASTRO_MED', 'GP.SOLEO',
  'GI.MEDIALE', 'GI.TENDINE_ROT', 'CV.LATERALE', 'CV.MEDIALE', 'CV.ACHILLE', 'PD.DORSO', 'TP.LOMBARE', 'BA.GLUTEO_MEDIO', 'GN.TIB_ANT', 'PD.TALLONE'];
const RPE_MD = { 'MD-4': [6, 7.5], 'MD-3': [5.5, 7], 'MD-2': [4, 6], 'MD-1': [2.5, 4], 'MD+1': [2, 3.5], 'MD': [7, 9] };

function giornoGenerato(data, g) {
  const r = generatore(data + g.id);
  const base = 3.2 + generatore(g.id)() * 1.2;
  const voci = Object.fromEntries(MORNING.voci.map(v => [v.k, limita(base + (r() - 0.45) * 2.2)]));
  const dolore = r() < 0.16;
  const n = dolore ? (r() < 0.8 ? 1 : 2) : 0;
  const zone = [];
  while (zone.length < n) {
    const codice = ZONE_FREQUENTI[Math.floor(r() * ZONE_FREQUENTI.length)];
    const lato = r() < 0.55 ? 'DX' : 'SX';
    if (!zone.some(z => z.codice === codice && z.lato === lato)) zone.push({ codice, lato });
  }
  const natura = dolore && r() < 0.7 ? NATURE[Math.floor(r() * NATURE.length)] : null;
  const ora = `0${7 + Math.floor(r() * 2)}:${String(Math.floor(r() * 59)).padStart(2, '0')}`.slice(-5);
  return { voci, dolore, zone, natura, ora, compila: r() < 0.93, corregge: r() < 0.05, r };
}

const cacheGenerati = {};
// Compilazioni OASIS generate per i giorni passati (mai oggi: oggi conta solo ciò che fa l'atleta nella demo).
export function generaOasis(oggi = oggiIso()) {
  if (cacheGenerati.oasis?.oggi === oggi) return cacheGenerati.oasis.dati;
  const out = vuoto();
  const eventi = creaEventi(oggi);
  const aggiungiMorning = (id, g, data, ora, voci, dolore, zone, natura, rev, prec) => {
    out.questionari.push({ id, tipo: 'morning', versione: MORNING.versione, giocatore_id: g.id, creato_server: `${data}T${ora}:00`, data_riferimento: data, seduta_id: null,
      stato: 'inviato', fonte: 'demo_generato', revisione: rev, gruppo_id: prec ? prec.gruppo_id : id, sostituisce_id: prec ? prec.id : null });
    out.risposte_morning.push({ questionario_id: id, ...voci, dolore, natura_fastidio: natura, readiness: readiness(voci) });
    zone.forEach((z, i) => out.zone_bodymap.push({ id: `${id}-Z${i + 1}`, questionario_id: id, ...sceltaZona(z.codice, z.lato, i % 4 === 3 ? 'elenco' : 'mappa') }));
    return out.questionari[out.questionari.length - 1];
  };
  for (let k = GIORNI_OASIS; k >= 1; k--) {
    const data = piuGiorni(oggi, -k);
    const riposo = eventi.some(e => e.data === data && e.tipo === 'riposo');
    const sedute = seduteDelGiorno(eventi, data);
    for (const g of GIOCATORI_DEMO) {
      const x = giornoGenerato(data, g);
      if (!riposo && x.compila) {
        const prima = aggiungiMorning(`D-${data}-${g.id}-M`, g, data, x.ora, x.voci, x.dolore, x.zone, x.natura, 1, null);
        if (x.corregge) {   // correzione dimostrativa: sonno ritoccato di 1, dopo 12 minuti
          const voci2 = { ...x.voci, sonno: limita(x.voci.sonno + (x.voci.sonno < 5 ? 1 : -1)) };
          aggiungiMorning(`D-${data}-${g.id}-M-R2`, g, data, hhmm(minuti(x.ora) + 12), voci2, x.dolore, x.zone, x.natura, 2, prima);
        }
      }
      for (const s of sedute) {
        if (x.r() > 0.9) continue;
        const [lo, hi] = RPE_MD[s.md] || [3, 6];
        const valore = Math.round((lo + x.r() * (hi - lo)) * 2) / 2;
        const id = `D-${data}-${g.id}-R-${s.id}`;
        const ritardo = x.r() < 0.05;
        out.questionari.push({ id, tipo: 'rpe', versione: SCALA_RPE.versione, giocatore_id: g.id, creato_server: `${data}T${hhmm(minuti(s.apertura) + 15 + Math.floor(x.r() * 60))}:00`, data_riferimento: data, seduta_id: s.id, stato: 'inviato', fonte: 'demo_generato' });
        out.risposte_rpe.push({ questionario_id: id, seduta_id: s.id, valore, in_ritardo: ritardo });
      }
    }
  }
  cacheGenerati.oasis = { oggi, dati: out };
  return out;
}

// Storico PRECEDENTE dimostrativo, nel formato del foglio attuale (colonne A–L) e dell'RPE. Solo lettura.
// Contiene apposta un RPE 3,4 (come la riga anomala del Database): resta 3,4 e viene segnalato in esportazione.
export const RPE_ANOMALO_DEMO = 3.4;
export function generaStoricoPrecedente(oggi = oggiIso()) {
  if (cacheGenerati.storico?.oggi === oggi) return cacheGenerati.storico.dati;
  const eventi = creaEventi(oggi);
  const morning = [], rpe = [];
  let riga = 2;
  for (let k = GIORNI_OASIS + GIORNI_STORICO; k > GIORNI_OASIS; k--) {
    const data = piuGiorni(oggi, -k);
    if (eventi.some(e => e.data === data && e.tipo === 'riposo')) continue;
    for (const g of GIOCATORI_DEMO) {
      const x = giornoGenerato(data, g);
      if (!x.compila) continue;
      // lo storico conosce solo i 12 distretti: si scrivono le categorie certe e operative delle zone generate
      const valori = [...new Set(x.zone.map(z => { const zz = zona(z.codice); return scriveStorico(zz.corr[0]) ? valoreStorico(zz.corr[1], zz.centrale ? 'C' : z.lato) : null; }).filter(Boolean))];
      const dove = x.dolore && valori.length ? valori.join(SEPARATORE_STORICO) : VALORE_NESSUNA_ZONA;
      morning.push({ riga: riga++, A_ora_invio: `${data}T${x.ora}:00`, C_data: data, D_cognome: g.cognome,
        E_sonno: x.voci.sonno, F_recupero: x.voci.recupero, G_indolenzimento: x.voci.indolenzimento, H_traumatico: x.voci.traumatico,
        I_dolore: x.dolore && valori.length ? 'Si' : 'No', J_dove: dove, K_motivazione: x.voci.motivazione, L_readiness: readiness(x.voci) });
    }
    for (const s of seduteDelGiorno(eventi, data)) {
      for (const g of GIOCATORI_DEMO) {
        const r = generatore(data + g.id + s.id);
        const [lo, hi] = RPE_MD[s.md] || [3, 6];
        rpe.push({ data, cognome: g.cognome, sessione: s.ora < '13:00' ? 'AM' : 'PM', rpe: Math.round((lo + r() * (hi - lo)) * 2) / 2 });
      }
    }
  }
  if (rpe.length > 5) rpe[5] = { ...rpe[5], rpe: RPE_ANOMALO_DEMO };
  const dati = { morning, rpe };
  cacheGenerati.storico = { oggi, dati };
  return dati;
}

// Tutte le compilazioni OASIS (generate + fatte nella demo), con filtri. Nessuna fusione con lo storico.
// Ogni questionario esce con «valido» calcolato (ultima revisione del gruppo); soloValide toglie le revisioni superate.
export function tabelleOasis({ dal = null, al = null, giocatori = null, soloValide = false } = {}) {
  const gen = generaOasis(), loc = leggiArchivio();
  const tutte = {
    questionari: [...gen.questionari, ...loc.questionari],
    risposte_morning: [...gen.risposte_morning, ...loc.risposte_morning],
    zone_bodymap: [...gen.zone_bodymap, ...loc.zone_bodymap],
    risposte_rpe: [...gen.risposte_rpe, ...loc.risposte_rpe],
    sblocchi_rpe: loc.sblocchi_rpe,
  };
  const validi = idValidi(tutte.questionari);
  const dentro = (q) => (!dal || q.data_riferimento >= dal) && (!al || q.data_riferimento <= al) && (!giocatori || giocatori.includes(q.giocatore_id)) && (!soloValide || validi.has(q.id));
  const q = tutte.questionari.filter(dentro).map(x => ({ ...x, valido: validi.has(x.id) }));
  const ids = new Set(q.map(x => x.id));
  return {
    questionari: q.sort((a, b) => a.creato_server.localeCompare(b.creato_server)),
    risposte_morning: tutte.risposte_morning.filter(r => ids.has(r.questionario_id)),
    zone_bodymap: tutte.zone_bodymap.filter(r => ids.has(r.questionario_id)),
    risposte_rpe: tutte.risposte_rpe.filter(r => ids.has(r.questionario_id)),
    sblocchi_rpe: tutte.sblocchi_rpe,
  };
}

// Sedute di un periodo (per collegare l'RPE alla seduta nell'esportazione).
export function sedutePeriodo(dal, al) {
  const eventi = creaEventi(oggiIso());
  return eventi.filter(e => TIPI_RPE.includes(e.tipo) && e.ora && (!dal || e.data >= dal) && (!al || e.data <= al)).map(sedutaDaEvento);
}

// Vista UNIFICATA del Morning (solo lettura): mette in fila storico e OASIS (solo versioni valide) con la colonna «fonte».
// Non scrive nulla e non cambia le righe originali; il collegamento storico → giocatore è per cognome
// e vale solo per la lettura (nel sistema vero andrà verificato riga per riga).
// «dove» contiene SOLO le categorie storiche certe; le altre zone sono nella colonna «zone_senza_storico».
export function vistaUnificataMorning({ dal = null, al = null, giocatori = null } = {}) {
  const tab = tabelleOasis({ dal, al, giocatori, soloValide: true });
  const oasis = tab.questionari.filter(q => q.tipo === 'morning').map(q => {
    const r = tab.risposte_morning.find(x => x.questionario_id === q.id);
    const zone = tab.zone_bodymap.filter(z => z.questionario_id === q.id);
    const certe = [...new Set(zone.map(z => z.valore_storico).filter(Boolean))];
    const altre = zone.filter(z => !z.valore_storico).map(z => z.codice_completo);
    return { fonte: 'OASIS', data: q.data_riferimento, ora: q.creato_server.slice(11, 16), giocatore_id: q.giocatore_id, cognome: giocatore(q.giocatore_id)?.cognome || '',
      sonno: r.sonno, recupero: r.recupero, indolenzimento: r.indolenzimento, traumatico: r.traumatico, motivazione: r.motivazione,
      dolore: r.dolore ? 'Si' : 'No', dove: r.dolore ? (certe.join(SEPARATORE_STORICO) || '') : VALORE_NESSUNA_ZONA, zone_senza_storico: altre.join(', '),
      readiness: r.readiness, riferimento: q.id };
  });
  const cognomi = giocatori ? giocatori.map(id => giocatore(id)?.cognome) : null;
  const storico = generaStoricoPrecedente().morning.filter(s => (!dal || s.C_data >= dal) && (!al || s.C_data <= al) && (!cognomi || cognomi.includes(s.D_cognome))).map(s => ({
    fonte: 'Storico precedente', data: s.C_data, ora: s.A_ora_invio.slice(11, 16), giocatore_id: GIOCATORI_DEMO.find(g => g.cognome === s.D_cognome)?.id || '', cognome: s.D_cognome,
    sonno: s.E_sonno, recupero: s.F_recupero, indolenzimento: s.G_indolenzimento, traumatico: s.H_traumatico, motivazione: s.K_motivazione,
    dolore: s.I_dolore, dove: s.J_dove, zone_senza_storico: '', readiness: s.L_readiness, riferimento: 'riga ' + s.riga }));
  return [...storico, ...oasis].sort((a, b) => (a.data + a.ora).localeCompare(b.data + b.ora));
}
