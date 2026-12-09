// ACCESSO AI DATI DEI QUESTIONARI PER RUOLO (DEMO).
//
// I permessi si applicano QUI, quando i dati escono dall'archivio, non solo nell'interfaccia:
// pagina staff ed esportazione ricevono già i dati tagliati. Un ruolo senza «zone» non riceve
// nemmeno le righe della Body Map né la natura del fastidio; un ruolo senza «rpe» non riceve l'RPE.
// Nel sistema vero la stessa regola va applicata sul SERVER (docs/DATI_E_ESPORTAZIONE.md §6).
//
// Matrice DEFINITIVA della DEMO (approvata dall'utente il 08/12/2026, aggiornata nella stessa giornata):
//   Admin      Morning, Body Map, RPE completi; esportazione completa; sblocco degli RPE
//   Sanitario  Morning, Body Map, RPE completi in CONSULTAZIONE; NESSUNA esportazione; niente sblocco
//   Tecnico    Morning secondo autorizzazione (scelta dell'Admin, di base sì): sonno, recupero, indolenzimento,
//              motivazione; RPE; nessun dettaglio anatomico; niente Dolore traumatico, dolore sì/no né readiness
//              individuale; esportazione SENZA dati sanitari
//   Staff      solo Morning (sonno, recupero, indolenzimento, motivazione); niente Body Map, niente RPE;
//              nessuna esportazione
//
// «Dolore traumatico (1-5)» è un DATO SANITARIO (decisione del 08/12/2026). La readiness individuale è la somma
// delle 5 voci x 4: con le altre 4 voci visibili il Dolore traumatico si ricava con un conto. Per questo ai ruoli
// senza «sanitari» non arrivano né la voce né la readiness individuale (né min/max/media per giocatore).
// Anche «Hai qualche dolore o fastidio?» (dolore sì/no) è un DATO SANITARIO (decisione del 08/12/2026).
//   Atleta     nessun accesso a questi dati (vede solo l'esito del suo invio: archivio-demo.statoAtleta)
import { tabelleOasis, generaStoricoPrecedente, vistaUnificataMorning } from './archivio-demo.js';

// esporta: 'tutto' · 'non_sanitari' · 'no'
export const PERMESSI = {
// sanitari: consultazione dei dati sanitari individuali del Morning (Dolore traumatico, readiness individuale)
  admin: { nome: 'Admin', morning: true, zone: true, rpe: true, storico: true, sanitari: true, sblocco: true, esporta: 'tutto' },
  sanitario: { nome: 'Sanitario', morning: true, zone: true, rpe: true, storico: true, sanitari: true, sblocco: false, esporta: 'no' },
  tecnico: { nome: 'Tecnico (sola lettura)', morning: true, zone: false, rpe: true, storico: true, sanitari: false, sblocco: false, esporta: 'non_sanitari', configurabili: ['morning'] },
  staff: { nome: 'Staff', morning: true, zone: false, rpe: false, storico: false, sanitari: false, sblocco: false, esporta: 'no' },
  atleta: { nome: 'Atleta', morning: false, zone: false, rpe: false, storico: false, sanitari: false, sblocco: false, esporta: 'no' },
};

// Dati considerati SANITARI ai fini dell'esportazione (il Tecnico non li esporta):
// dettaglio della Body Map (zone, codici, categorie storiche, natura del fastidio) e la segnalazione «dolore sì/no».
// Dolore traumatico e readiness individuale (da cui il Dolore traumatico si ricava): mai ai ruoli senza «sanitari».
export const CAMPI_DOLORE_TRAUMATICO = ['traumatico', 'H_traumatico', 'readiness', 'L_readiness', 'readiness_media', 'readiness_min', 'readiness_max'];
// Dati sanitari INDIVIDUALI del Morning: non arrivano mai (nemmeno a schermo) ai ruoli senza «sanitari».
export const CAMPI_SANITARI_INDIVIDUALI = [...CAMPI_DOLORE_TRAUMATICO, 'dolore', 'I_dolore'];
export const CAMPI_SANITARI = ['J_dove', 'dove', 'zone_senza_storico', 'natura', 'natura_fastidio', 'n_zone', 'codici', 'storico', 'giorni_dolore', ...CAMPI_SANITARI_INDIVIDUALI];

// Permessi effettivi: per i ruoli con voci configurabili (Tecnico → Morning) vale la scelta dell'Admin;
// le altre voci non si possono cambiare. La Body Map richiede sempre anche il Morning.
export function permessiEffettivi(ruolo, scelti = null) {
  const base = PERMESSI[ruolo];
  if (!base) return null;
  const p = { ...base };
  if (base.configurabili && scelti) for (const k of base.configurabili) if (k in scelti) p[k] = !!scelti[k];
  if (!p.morning) p.zone = false;
  return p;
}
export const puoVedere = (ruolo, scelti = null) => { const p = permessiEffettivi(ruolo, scelti); return !!p && (p.morning || p.rpe); };
export const puoEsportare = (ruolo, scelti = null) => { const p = permessiEffettivi(ruolo, scelti); return !!p && p.esporta !== 'no' && (p.morning || p.rpe); };

const errore = (codice, msg) => Object.assign(new Error(msg), { codice });
const togli = (o, chiavi) => { const c = { ...o }; chiavi.forEach(k => delete c[k]); return c; };

/**
 * Dati dei questionari consentiti al ruolo. Unico punto da cui pagina staff ed esportazione leggono.
 * @param {string} ruolo
 * @param {{dal?:string, al?:string, giocatori?:string[]|null, soloValide?:boolean}} filtri
 * @param {object|null} scelti  voci configurabili scelte dall'Admin (oggi: Morning del Tecnico)
 */
export function datiPerRuolo(ruolo, filtri = {}, scelti = null) {
  const p = permessiEffettivi(ruolo, scelti);
  if (!p || !(p.morning || p.rpe)) throw errore('NON_AUTORIZZATO', 'Ruolo non autorizzato ai dati dei questionari');
  const tab = tabelleOasis(filtri);
  const tipi = new Set([p.morning && 'morning', p.rpe && 'rpe'].filter(Boolean));
  const questionari = tab.questionari.filter(q => tipi.has(q.tipo));
  const oasis = {
    questionari,
    risposte_morning: p.morning ? tab.risposte_morning.map(r => togli(r, [...(p.zone ? [] : ['natura_fastidio']), ...(p.sanitari ? [] : CAMPI_SANITARI_INDIVIDUALI)])) : [],
    zone_bodymap: p.zone ? tab.zone_bodymap : [],
    risposte_rpe: p.rpe ? tab.risposte_rpe : [],
    sblocchi_rpe: p.rpe ? tab.sblocchi_rpe : [],
  };
  let storico = null, unificata = null;
  if (p.storico) {
    const st = generaStoricoPrecedente();
    storico = {
      morning: p.morning ? st.morning.map(r => togli(r, [...(p.zone ? [] : ['J_dove']), ...(p.sanitari ? [] : CAMPI_SANITARI_INDIVIDUALI)])) : [],
      rpe: p.rpe ? st.rpe : [],
    };
    unificata = p.morning ? vistaUnificataMorning(filtri).map(r => togli(r, [...(p.zone ? [] : ['dove', 'zone_senza_storico']), ...(p.sanitari ? [] : CAMPI_SANITARI_INDIVIDUALI)])) : [];
  }
  return { permessi: p, oasis, storico, unificata };
}
