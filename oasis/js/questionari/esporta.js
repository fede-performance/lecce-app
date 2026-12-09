// ESPORTAZIONE DEI QUESTIONARI (Excel .xlsx e CSV) · solo staff autorizzato.
//
// - Le tabelle si costruiscono SOLO da accesso.js → datiPerRuolo: i permessi sono già applicati ai dati
//   (un ruolo senza Body Map non riceve le zone, quindi non può esportarle nemmeno per errore).
// - Il file Excel è scritto da questo modulo (formato OOXML + ZIP senza compressione), senza librerie esterne.
// - Fogli: Morning, BodyMap (una riga per zona, con codice anatomico e categoria storica), RPE, Riepilogo;
//   inoltre, a richiesta, lo storico precedente (formato originale) e la vista unificata.
import { giocatore, sedutePeriodo } from './archivio-demo.js';
import { datiPerRuolo, permessiEffettivi, puoVedere, puoEsportare, PERMESSI, CAMPI_SANITARI, CAMPI_SANITARI_INDIVIDUALI } from './accesso.js';
import { zona, nomeAnatomico, REGIONI, LIVELLI, STATI_CORRISPONDENZA, SEPARATORE_STORICO } from './bodymap-dati.js';
import { MORNING, valoreRpeAmmesso } from './definizioni.js';

export { PERMESSI, puoEsportare, puoVedere };

const media = (v) => (v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length * 10) / 10 : null);
const NATURA = Object.fromEntries(MORNING.natura.opzioni.map(o => [o.k, o.nome.it]));
const LATO = { DX: 'DX (destro)', SX: 'SX (sinistro)', C: 'centrale' };

/**
 * Prepara le tabelle da esportare.
 * @param {{ruolo:string, permessi?:object, dal?:string, al?:string, giocatori?:string[]|null, tipo?:'tutti'|'morning'|'rpe',
 *          fonte?:'oasis'|'storico'|'unificata', revisioni?:'valide'|'tutte'}} f
 * @returns {{nome:string, colonne:{k:string,titolo:string,tipo?:'data'|'dataora'|'numero'}[], righe:object[]}[]}
 */
// Tabelle per l'ESPORTAZIONE: rifiuta i ruoli senza esportazione (Sanitario, Staff, Atleta) e, per il Tecnico,
// toglie anche i dati sanitari (dolore sì/no) che può vedere a schermo ma non esportare.
export function preparaTabelle(f) {
  if (!puoEsportare(f.ruolo, f.permessi || null)) throw Object.assign(new Error('Esportazione non autorizzata per questo ruolo'), { codice: 'NON_AUTORIZZATO' });
  const fogli = costruisciTabelle(f);
  if (permessiEffettivi(f.ruolo, f.permessi || null).esporta === 'tutto') return fogli;
  return fogli.map(x => ({ ...x, colonne: x.colonne.filter(c => !CAMPI_SANITARI.includes(c.k)),
    righe: x.righe.map(r => Object.fromEntries(Object.entries(r).filter(([k]) => !CAMPI_SANITARI.includes(k)))) }));
}

// Tabelle per la CONSULTAZIONE a schermo (pagina staff): stessi dati consentiti dall'accesso, senza esportazione.
export function tabelleVista(f) {
  if (!puoVedere(f.ruolo, f.permessi || null)) throw Object.assign(new Error('Ruolo non autorizzato'), { codice: 'NON_AUTORIZZATO' });
  return costruisciTabelle(f);
}

function costruisciTabelle(f) {
  const filtri = { dal: f.dal || null, al: f.al || null, giocatori: f.giocatori && f.giocatori.length ? f.giocatori : null, soloValide: (f.revisioni || 'valide') === 'valide' };
  const d = datiPerRuolo(f.ruolo, filtri, f.permessi || null);           // lancia NON_AUTORIZZATO per l'atleta
  const p = d.permessi;
  const tipo = f.tipo || 'tutti', fonte = f.fonte || 'oasis';
  const fogli = [];
  const vuoleMorning = p.morning && tipo !== 'rpe', vuoleRpe = p.rpe && tipo !== 'morning';
  // senza «sanitari» le colonne Dolore traumatico, dolore sì/no e readiness individuale non esistono
  // (i dati non arrivano da accesso.js; qui si tolgono anche le colonne e le chiavi calcolate, es. «No» di default)
  const senza = (x) => (p.sanitari ? x : { ...x, colonne: x.colonne.filter(c => !CAMPI_SANITARI_INDIVIDUALI.includes(c.k)),
    righe: x.righe.map(r => Object.fromEntries(Object.entries(r).filter(([k]) => !CAMPI_SANITARI_INDIVIDUALI.includes(k)))) });

  if (fonte === 'oasis') {
    const tab = d.oasis;
    const zonePer = (id) => tab.zone_bodymap.filter(z => z.questionario_id === id);
    const qPer = Object.fromEntries(tab.questionari.map(q => [q.id, q]));
    const rmPer = Object.fromEntries(tab.risposte_morning.map(r => [r.questionario_id, r]));
    if (vuoleMorning) {
      const righe = tab.questionari.filter(q => q.tipo === 'morning').map(q => {
        const r = rmPer[q.id], z = zonePer(q.id), g = giocatore(q.giocatore_id);
        return { id: q.id, data: q.data_riferimento, creato: q.creato_server, giocatore_id: q.giocatore_id, cognome: g?.cognome || '', nome: g?.nome || '',
          versione: q.versione, revisione: q.revisione || 1, sostituisce: q.sostituisce_id || '', valido: q.valido ? 'sì' : 'no (corretto dopo)',
          sonno: r.sonno, recupero: r.recupero, indolenzimento: r.indolenzimento, traumatico: r.traumatico, motivazione: r.motivazione,
          readiness: r.readiness, dolore: r.dolore ? 'Sì' : 'No',
          ...(p.zone ? { n_zone: z.length, natura: r.natura_fastidio ? NATURA[r.natura_fastidio] : '', codici: z.map(x => x.codice_completo).join(', '),
            storico: r.dolore ? [...new Set(z.map(x => x.valore_storico).filter(Boolean))].join(SEPARATORE_STORICO) : 'Nulla - Nothing' } : {}) };
      });
      fogli.push({ nome: 'Morning', colonne: [
        { k: 'id', titolo: 'ID questionario' }, { k: 'data', titolo: 'Data', tipo: 'data' }, { k: 'creato', titolo: 'Data e ora invio (server)', tipo: 'dataora' },
        { k: 'giocatore_id', titolo: 'ID giocatore' }, { k: 'cognome', titolo: 'Cognome' }, { k: 'nome', titolo: 'Nome' },
        { k: 'versione', titolo: 'Versione questionario' }, { k: 'revisione', titolo: 'Invio n.', tipo: 'numero' }, { k: 'sostituisce', titolo: 'Corregge l\'invio' },
        { k: 'valido', titolo: 'Versione valida' },
        { k: 'sonno', titolo: 'Sonno (1-5)', tipo: 'numero' }, { k: 'recupero', titolo: 'Recupero (1-5)', tipo: 'numero' },
        { k: 'indolenzimento', titolo: 'Indolenzimento (1-5)', tipo: 'numero' }, { k: 'traumatico', titolo: 'Dolore traumatico (1-5)', tipo: 'numero' },
        { k: 'motivazione', titolo: 'Motivazione (1-5)', tipo: 'numero' }, { k: 'readiness', titolo: 'Readiness (somma x 4)', tipo: 'numero' },
        { k: 'dolore', titolo: 'Dolore o fastidio' },
        ...(p.zone ? [{ k: 'n_zone', titolo: 'N. zone', tipo: 'numero' }, { k: 'natura', titolo: 'Natura riferita dal giocatore (facoltativa)' },
          { k: 'codici', titolo: 'Codici anatomici' }, { k: 'storico', titolo: 'Categorie storiche certe (formato foglio)' }] : []),
      ], righe });
    }
    if (vuoleMorning && p.zone) {
      const righe = tab.zone_bodymap.map(z => {
        const q = qPer[z.questionario_id], g = giocatore(q.giocatore_id), zz = zona(z.codice), r = rmPer[q.id];
        return { id: z.id, questionario_id: z.questionario_id, data: q.data_riferimento, valido: q.valido ? 'sì' : 'no (corretto dopo)', giocatore_id: q.giocatore_id,
          cognome: g?.cognome || '', nome: g?.nome || '', regione: REGIONI[zz.regione].it, sottoregione: zz.anat.it, livello: zz.livello ? LIVELLI[zz.livello].it : '',
          nome_anatomico: nomeAnatomico(zz), lato: LATO[z.lato], codice: z.codice_completo, vista: z.vista, zona_atleta: zz.atleta.it,
          valore_storico: z.valore_storico || '', corrispondenza: STATI_CORRISPONDENZA[z.corrispondenza].it, proposta: z.proposta_storica || '',
          natura: r.natura_fastidio ? NATURA[r.natura_fastidio] : '', fonte_selezione: z.fonte_selezione, versione_bodymap: z.versione_bodymap };
      }).sort((a, b) => a.data.localeCompare(b.data));
      fogli.push({ nome: 'BodyMap', colonne: [
        { k: 'id', titolo: 'ID zona' }, { k: 'questionario_id', titolo: 'ID questionario' }, { k: 'data', titolo: 'Data', tipo: 'data' }, { k: 'valido', titolo: 'Versione valida' },
        { k: 'giocatore_id', titolo: 'ID giocatore' }, { k: 'cognome', titolo: 'Cognome' }, { k: 'nome', titolo: 'Nome' },
        { k: 'regione', titolo: 'Regione' }, { k: 'sottoregione', titolo: 'Sottoregione' }, { k: 'livello', titolo: 'Livello' }, { k: 'nome_anatomico', titolo: 'Nome anatomico' },
        { k: 'lato', titolo: 'Lateralità' }, { k: 'codice', titolo: 'Codice anatomico' }, { k: 'vista', titolo: 'Vista' }, { k: 'zona_atleta', titolo: 'Zona come la vede il giocatore' },
        { k: 'valore_storico', titolo: 'Categoria storica equivalente' }, { k: 'corrispondenza', titolo: 'Corrispondenza storica' }, { k: 'proposta', titolo: 'Proposta da confermare' },
        { k: 'natura', titolo: 'Natura riferita (muscolo/tendine/osso-articolazione/non so) · per questionario' },
        { k: 'fonte_selezione', titolo: 'Scelta da (mappa/elenco)' }, { k: 'versione_bodymap', titolo: 'Versione Body Map' },
      ], righe });
    }
    if (vuoleRpe) {
      const sedute = Object.fromEntries(sedutePeriodo(null, null).map(s => [s.id, s]));
      const righe = tab.questionari.filter(q => q.tipo === 'rpe').map(q => {
        const r = tab.risposte_rpe.find(x => x.questionario_id === q.id), s = sedute[r.seduta_id], g = giocatore(q.giocatore_id);
        return { id: q.id, data: q.data_riferimento, creato: q.creato_server, giocatore_id: q.giocatore_id, cognome: g?.cognome || '',
          seduta_id: r.seduta_id, seduta_tipo: s?.tipo || '', seduta_md: s?.md || '', seduta_inizio: s?.ora || '', seduta_fine: s?.fine || '',
          durata: s?.durata_min ?? null, valore: r.valore, versione: q.versione, in_ritardo: r.in_ritardo ? 'sì (sblocco staff)' : '', stato: q.stato };
      });
      fogli.push({ nome: 'RPE', colonne: [
        { k: 'id', titolo: 'ID questionario' }, { k: 'data', titolo: 'Data', tipo: 'data' }, { k: 'creato', titolo: 'Data e ora invio (server)', tipo: 'dataora' },
        { k: 'giocatore_id', titolo: 'ID giocatore' }, { k: 'cognome', titolo: 'Cognome' }, { k: 'seduta_id', titolo: 'ID seduta' },
        { k: 'seduta_tipo', titolo: 'Tipo seduta' }, { k: 'seduta_md', titolo: 'Giorno MD' }, { k: 'seduta_inizio', titolo: 'Inizio' }, { k: 'seduta_fine', titolo: 'Fine' },
        { k: 'durata', titolo: 'Durata prevista (min)', tipo: 'numero' }, { k: 'valore', titolo: 'RPE (0,5-10)', tipo: 'numero' },
        { k: 'versione', titolo: 'Versione scala' }, { k: 'in_ritardo', titolo: 'Compilato in ritardo' }, { k: 'stato', titolo: 'Stato' },
      ], righe });
    }
    // riepilogo per giocatore: SOLO versioni valide
    const validi = tab.questionari.filter(q => q.valido);
    const ids = [...new Set(tab.questionari.map(q => q.giocatore_id))].sort();
    const righe = ids.map(id => {
      const g = giocatore(id);
      const qm = validi.filter(q => q.giocatore_id === id && q.tipo === 'morning'), qr = validi.filter(q => q.giocatore_id === id && q.tipo === 'rpe');
      const rm = qm.map(q => rmPer[q.id]);
      const zone = tab.zone_bodymap.filter(z => qm.some(q => q.id === z.questionario_id));
      const conta = (lista, f) => { const c = {}; lista.forEach(x => { const k = f(x); c[k] = (c[k] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]; };
      const zf = conta(zone, z => `${nomeAnatomico(zona(z.codice))} ${z.lato}`), cf = conta(zone.filter(z => z.valore_storico), z => z.valore_storico);
      return { giocatore_id: id, cognome: g?.cognome || '', ruolo: g?.ruolo || '',
        ...(p.morning ? { morning_n: qm.length, correzioni: tab.questionari.filter(q => q.giocatore_id === id && q.tipo === 'morning' && (q.revisione || 1) > 1).length,
          readiness_media: media(rm.map(r => r.readiness)), readiness_min: rm.length ? Math.min(...rm.map(r => r.readiness)) : null, readiness_max: rm.length ? Math.max(...rm.map(r => r.readiness)) : null } : {}),
        ...(p.zone ? { giorni_dolore: rm.filter(r => r.dolore).length, zone_n: zone.length, zona_frequente: zf ? `${zf[0]} (${zf[1]})` : '', categoria_frequente: cf ? `${cf[0]} (${cf[1]})` : '' } : {}),
        ...(p.rpe ? { rpe_n: qr.length, rpe_medio: media(qr.map(q => tab.risposte_rpe.find(r => r.questionario_id === q.id).valore)) } : {}) };
    });
    fogli.push({ nome: 'Riepilogo', colonne: [
      { k: 'giocatore_id', titolo: 'ID giocatore' }, { k: 'cognome', titolo: 'Cognome' }, { k: 'ruolo', titolo: 'Ruolo' },
      ...(p.morning ? [{ k: 'morning_n', titolo: 'Morning compilati (validi)', tipo: 'numero' }, { k: 'correzioni', titolo: 'Correzioni', tipo: 'numero' },
        { k: 'readiness_media', titolo: 'Readiness media', tipo: 'numero' }, { k: 'readiness_min', titolo: 'Readiness minima', tipo: 'numero' }, { k: 'readiness_max', titolo: 'Readiness massima', tipo: 'numero' }] : []),
      ...(p.zone ? [{ k: 'giorni_dolore', titolo: 'Giorni con dolore', tipo: 'numero' }, { k: 'zone_n', titolo: 'Zone segnalate', tipo: 'numero' },
        { k: 'zona_frequente', titolo: 'Zona anatomica più segnalata' }, { k: 'categoria_frequente', titolo: 'Categoria storica più segnalata' }] : []),
      ...(p.rpe ? [{ k: 'rpe_n', titolo: 'RPE compilati', tipo: 'numero' }, { k: 'rpe_medio', titolo: 'RPE medio', tipo: 'numero' }] : []),
    ], righe });
  }

  if (fonte === 'storico' && d.storico) {
    const cognomi = filtri.giocatori ? filtri.giocatori.map(id => giocatore(id)?.cognome) : null;
    const ok = (dt, c) => (!filtri.dal || dt >= filtri.dal) && (!filtri.al || dt <= filtri.al) && (!cognomi || cognomi.includes(c));
    if (vuoleMorning) fogli.push({ nome: 'Storico_Morning', colonne: [
      { k: 'riga', titolo: 'Riga del foglio', tipo: 'numero' }, { k: 'A_ora_invio', titolo: 'A · Informazioni cronologiche', tipo: 'dataora' }, { k: 'C_data', titolo: 'C · Data', tipo: 'data' },
      { k: 'D_cognome', titolo: 'D · Cognome' }, { k: 'E_sonno', titolo: 'E · Sonno', tipo: 'numero' }, { k: 'F_recupero', titolo: 'F · Recupero', tipo: 'numero' },
      { k: 'G_indolenzimento', titolo: 'G · Indolenzimento', tipo: 'numero' }, { k: 'H_traumatico', titolo: 'H · Dolore traumatico', tipo: 'numero' },
      { k: 'I_dolore', titolo: 'I · Dolore o fastidio' }, ...(p.zone ? [{ k: 'J_dove', titolo: 'J · Se sì dove' }] : []),
      { k: 'K_motivazione', titolo: 'K · Motivazione', tipo: 'numero' }, { k: 'L_readiness', titolo: 'L · Readiness', tipo: 'numero' },
    ], righe: d.storico.morning.filter(r => ok(r.C_data, r.D_cognome)) });
    // RPE storico: valori riportati IDENTICI all'originale; quelli fuori scala (es. 3,4) sono segnalati, mai arrotondati
    if (vuoleRpe) fogli.push({ nome: 'Storico_RPE', colonne: [
      { k: 'data', titolo: 'Data', tipo: 'data' }, { k: 'cognome', titolo: 'Cognome' }, { k: 'sessione', titolo: 'AM/PM' }, { k: 'rpe', titolo: 'RPE (valore originale)', tipo: 'numero' },
      { k: 'controllo', titolo: 'Controllo' },
    ], righe: d.storico.rpe.filter(r => ok(r.data, r.cognome)).map(r => ({ ...r, controllo: valoreRpeAmmesso(r.rpe) ? '' : 'Fuori scala 0,5-10 a passi di 0,5: valore originale mantenuto, da verificare' })) });
  }

  if (fonte === 'unificata' && d.unificata && vuoleMorning) {
    fogli.push({ nome: 'Morning_unificato', colonne: [
      { k: 'fonte', titolo: 'Fonte' }, { k: 'data', titolo: 'Data', tipo: 'data' }, { k: 'ora', titolo: 'Ora' }, { k: 'giocatore_id', titolo: 'ID giocatore' },
      { k: 'cognome', titolo: 'Cognome' }, { k: 'sonno', titolo: 'Sonno', tipo: 'numero' }, { k: 'recupero', titolo: 'Recupero', tipo: 'numero' },
      { k: 'indolenzimento', titolo: 'Indolenzimento', tipo: 'numero' }, { k: 'traumatico', titolo: 'Dolore traumatico', tipo: 'numero' },
      { k: 'motivazione', titolo: 'Motivazione', tipo: 'numero' }, { k: 'readiness', titolo: 'Readiness', tipo: 'numero' }, { k: 'dolore', titolo: 'Dolore o fastidio' },
      ...(p.zone ? [{ k: 'dove', titolo: 'Zone (categorie storiche equivalenti)' }, { k: 'zone_senza_storico', titolo: 'Zone senza categoria storica (codici)' }] : []),
      { k: 'riferimento', titolo: 'Riferimento all\'originale' },
    ], righe: d.unificata });
  }
  return fogli.map(senza);
}

export function foglioInfo(f, fogli, quando) {
  const p = permessiEffettivi(f.ruolo, f.permessi || null);
  const esp = { tutto: 'completa', non_sanitari: 'senza dati sanitari (niente Body Map, natura del fastidio, dolore sì/no, Dolore traumatico, readiness individuale)', no: 'non consentita' }[p.esporta];
  return { nome: 'Info', colonne: [{ k: 'voce', titolo: 'Voce' }, { k: 'valore', titolo: 'Valore' }], righe: [
    { voce: 'Contenuto', valore: 'DEMO OASIS Athlete: dati INVENTATI, nessun giocatore reale' },
    { voce: 'Esportato il', valore: quando },
    { voce: 'Ruolo (simulato)', valore: p.nome },
    { voce: 'Esportazione', valore: esp },
    { voce: 'Dati consentiti', valore: ['morning', 'zone', 'rpe', 'storico'].filter(k => p[k]).map(k => ({ morning: 'Morning', zone: 'Body Map e natura del fastidio', rpe: 'RPE', storico: 'storico precedente' })[k]).join(', ') },
    { voce: 'Periodo', valore: `${f.dal || 'inizio'} → ${f.al || 'oggi'}` },
    { voce: 'Giocatori', valore: f.giocatori && f.giocatori.length ? f.giocatori.map(id => giocatore(id)?.cognome || id).join(', ') : 'tutti' },
    { voce: 'Tipo', valore: f.tipo || 'tutti' },
    { voce: 'Fonte', valore: { oasis: 'Nuove compilazioni OASIS', storico: 'Storico precedente (formato del foglio, non modificato)', unificata: 'Vista unificata in sola lettura (nessuna fusione)' }[f.fonte || 'oasis'] },
    { voce: 'Correzioni del Morning', valore: (f.revisioni || 'valide') === 'valide' ? 'Solo l\'ultima versione valida di ogni giorno' : 'Tutti gli invii, con «Invio n.» e «Versione valida»' },
    { voce: 'Fogli', valore: fogli.map(x => `${x.nome} (${x.righe.length} righe)`).join(' · ') },
    { voce: 'Readiness', valore: p.sanitari ? 'Somma delle 5 voci x 4 (formula della colonna L del foglio Wellness)' : 'Non inclusa: la readiness individuale contiene il Dolore traumatico (dato sanitario), che se ne ricaverebbe con un conto' },
    { voce: 'Scala RPE', valore: '0,5-10 a passi di 0,5 (rpe-1.0, decisione del 08/12/2026). Valori storici fuori scala mantenuti e segnalati' },
    { voce: 'Body Map', valore: 'bodymap-2.0: una riga per zona con codice anatomico; la categoria storica equivalente è scritta solo per le corrispondenze certe e per le mappature operative approvate il 08/12/2026 (convenzioni di lavoro, non classificazioni cliniche); vuota per braccio, avambraccio, mano, torace, addome e gamba anteriore' },
  ] };
}

// ---------- CSV (Excel italiano: separatore «;», decimali con la virgola, UTF-8 con BOM) ----------
export function csv(foglio) {
  const cella = (v, tipo) => {
    if (v === null || v === undefined) return '';
    if (tipo === 'numero' && typeof v === 'number') return String(v).replace('.', ',');
    if (tipo === 'dataora' && typeof v === 'string') v = v.replace('T', ' ').slice(0, 16);
    const s = String(v);
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const righe = [foglio.colonne.map(c => cella(c.titolo)).join(';'), ...foglio.righe.map(r => foglio.colonne.map(c => cella(r[c.k], c.tipo)).join(';'))];
  return '﻿' + righe.join('\r\n') + '\r\n';
}

// ---------- XLSX (OOXML) ----------
const xml = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const colonna = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
const serialeData = (iso) => { const [a, m, g] = iso.slice(0, 10).split('-').map(Number); return (Date.UTC(a, m - 1, g) - Date.UTC(1899, 11, 30)) / 86400000; };
const serialeOra = (iso) => { const [h, mi, se = 0] = iso.slice(11, 19).split(':').map(Number); return (h * 3600 + mi * 60 + se) / 86400; };

function foglioXml(f) {
  const larghezze = f.colonne.map(c => Math.min(48, Math.max(c.titolo.length + 2, ...f.righe.slice(0, 200).map(r => String(r[c.k] ?? '').length + 2), 9)));
  const intest = `<row r="1">${f.colonne.map((c, i) => `<c r="${colonna(i)}1" t="inlineStr" s="3"><is><t>${xml(c.titolo)}</t></is></c>`).join('')}</row>`;
  const corpo = f.righe.map((r, ri) => {
    const n = ri + 2;
    return `<row r="${n}">${f.colonne.map((c, i) => {
      const v = r[c.k], ref = `${colonna(i)}${n}`;
      if (v === null || v === undefined || v === '') return '';
      if (c.tipo === 'data' && /^\d{4}-\d{2}-\d{2}/.test(v)) return `<c r="${ref}" s="1"><v>${serialeData(v)}</v></c>`;
      if (c.tipo === 'dataora' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return `<c r="${ref}" s="2"><v>${serialeData(v) + serialeOra(v)}</v></c>`;
      if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
    }).join('')}</row>`;
  }).join('');
  const ultima = `${colonna(f.colonne.length - 1)}${Math.max(1, f.righe.length + 1)}`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${ultima}"/>
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${larghezze.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${intest}${corpo}</sheetData>
${f.righe.length ? `<autoFilter ref="A1:${ultima}"/>` : ''}
</worksheet>`;
}

const STILI = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy hh:mm"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0A1A33"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

export function xlsx(fogli) {
  const nomi = fogli.map(f => f.nome.replace(/[\\/?*[\]:]/g, '_').slice(0, 31));
  const file = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${fogli.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nomi.map((n, i) => `<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${(() => { const nd = fogli.map((f, i) => f.righe.length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xml(nomi[i])}'!$A$1:$${colonna(f.colonne.length - 1)}$${f.righe.length + 1}</definedName>` : '').join(''); return nd ? `<definedNames>${nd}</definedNames>` : ''; })()}</workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${fogli.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${fogli.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STILI],
    ...fogli.map((f, i) => [`xl/worksheets/sheet${i + 1}.xml`, foglioXml(f)]),
  ];
  return zip(file);
}

// ---------- ZIP senza compressione (metodo 0) ----------
const TABELLA_CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = TABELLA_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

export function zip(file) {
  const enc = new TextEncoder();
  const parti = [], centrale = [];
  let offset = 0;
  const d = new Date(), ora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), data = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const [nome, contenuto] of file) {
    const n = enc.encode(nome), dati = typeof contenuto === 'string' ? enc.encode(contenuto) : contenuto, crc = crc32(dati);
    const loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true);
    loc.setUint16(10, ora, true); loc.setUint16(12, data, true); loc.setUint32(14, crc, true); loc.setUint32(18, dati.length, true);
    loc.setUint32(22, dati.length, true); loc.setUint16(26, n.length, true); loc.setUint16(28, 0, true);
    parti.push(new Uint8Array(loc.buffer), n, dati);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true);
    cen.setUint16(12, ora, true); cen.setUint16(14, data, true); cen.setUint32(16, crc, true); cen.setUint32(20, dati.length, true); cen.setUint32(24, dati.length, true);
    cen.setUint16(28, n.length, true); cen.setUint16(30, 0, true); cen.setUint16(32, 0, true); cen.setUint16(34, 0, true); cen.setUint16(36, 0, true);
    cen.setUint32(38, 0, true); cen.setUint32(42, offset, true);
    centrale.push(new Uint8Array(cen.buffer), n);
    offset += 30 + n.length + dati.length;
  }
  const dimCentrale = centrale.reduce((s, p) => s + p.length, 0);
  const fine = new DataView(new ArrayBuffer(22));
  fine.setUint32(0, 0x06054b50, true); fine.setUint16(8, file.length, true); fine.setUint16(10, file.length, true);
  fine.setUint32(12, dimCentrale, true); fine.setUint32(16, offset, true);
  return new Blob([...parti, ...centrale, new Uint8Array(fine.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export function scarica(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nome });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
