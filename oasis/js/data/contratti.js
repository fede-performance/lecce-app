// CONTRATTI DEI DATI di OASIS Athlete.
// Descrivono la forma che i dati devono avere sullo schermo, qualunque sia la fonte.
// I collegamenti futuri (Apps Script, file del ramo dati, GPS K-Sport, VALD) dovranno solo
// trasformare i loro dati in queste forme: lo schermo non cambia.
//
// REGOLE FISSE (dal brief della Fase A – fondazione frontend – e dalle decisioni del 07/12/2026)
// - Nessun dato sanitario, infortunio, riabilitazione o informazione clinica arriva all'atleta:
//   i contratti NON hanno campi per questi dati, e verificaNessunDatoSanitario() lo controlla.
// - forza.json e il foglio «Schede palestra» restano due fonti distinte: ProgrammaPalestra.fonte
//   dice da dove arriva ogni programma; non si uniscono e non si inventano collegamenti tra i due.
// - L'RPE ufficiale resta quello che lo staff scrive nel Database.
// - Questionari (dal 08/12/2026, solo demo): l'atleta INVIA Morning, zone della Body Map ed RPE, ma
//   dal servizio gli tornano solo esito, ora e readiness. Le zone e lo storico dei sintomi li vede
//   solo lo staff autorizzato (struttura in js/questionari/archivio-demo.js e docs/DATI_E_ESPORTAZIONE.md).

/**
 * @typedef {{it: string, en: string} | string} TestoBilingue  Testo già tradotto dallo staff, oppure in una lingua sola.
 *
 * @typedef {Object} Profilo
 * @property {string} id                   identificativo interno (mai il codice personale attuale)
 * @property {string} nome
 * @property {string} cognome
 * @property {number|null} numero
 * @property {'DC'|'EST'|'CC'|'ATe'|'ATc'|'POR'|null} ruolo   stessi ruoli della colonna Position Name
 * @property {string|null} nascita          AAAA-MM-GG
 * @property {'destro'|'sinistro'|'ambidestro'|null} piede
 * @property {number|null} altezza_cm
 * @property {number|null} peso_kg
 * @property {string|null} foto_url         la carica solo un Admin
 * @property {'it'|'en'} lingua              preferenza salvata sul profilo
 *
 * @typedef {Object} StatoOggi
 * @property {string} data                  AAAA-MM-GG
 * @property {{previsto: boolean, scadenza: string|null, compilato: boolean, ora: string|null, readiness: number|null}} morning
 * @property {{previsto: boolean, apertura: string|null, scadenza: string|null, compilato: boolean, ora: string|null}} rpe
 *
 * @typedef {Object} SedutaRpe            seduta di oggi a cui è legato l'RPE (il giocatore non la sceglie)
 * @property {string} id
 * @property {string} data
 * @property {string} ora                   inizio HH:MM
 * @property {string} fine                  fine prevista HH:MM
 * @property {'allenamento'|'recupero'|'gara'} tipo
 * @property {string|null} md
 * @property {TestoBilingue} titolo
 * @property {string} apertura              da quando si può compilare (fine della seduta)
 * @property {string} scadenza              fino a quando (poi serve lo sblocco dello staff)
 *
 * @typedef {Object} ContestoRpe
 * @property {string} data
 * @property {string} ora
 * @property {{seduta: SedutaRpe, stato: 'non_aperta'|'aperta'|'chiusa'|'sbloccata'|'compilata', ora_invio: string|null}[]} sedute
 *
 * @typedef {'allenamento'|'gara'|'recupero'|'palestra'|'riposo'|'viaggio'|'riunione'|'altro'} TipoEvento
 *
 * @typedef {Object} Evento                 una voce del calendario unico (Season Plan, calendario gare, staff)
 * @property {string} id
 * @property {string} data                  AAAA-MM-GG
 * @property {string|null} ora              HH:MM; null = tutto il giorno o da confermare
 * @property {TipoEvento} tipo
 * @property {TestoBilingue} titolo
 * @property {TestoBilingue} luogo
 * @property {TestoBilingue} note
 * @property {'casa'|'trasferta'|null} campo   solo per le gare
 * @property {'confermato'|'da_confermare'} stato
 * @property {'staff'|'calendario_gare'|'demo'} fonte
 * @property {string} aggiornato            AAAA-MM-GGTHH:MM
 *
 * @typedef {Object} Avviso
 * @property {string} id
 * @property {TestoBilingue} titolo
 * @property {TestoBilingue} testo
 * @property {'squadra'|'individuale'} destinatari
 * @property {'alta'|'normale'} priorita
 * @property {'organizzazione'|'allenamento'|'gara'|'promemoria'|'palestra'} categoria
 * @property {string} pubblicato            AAAA-MM-GGTHH:MM
 * @property {string|null} scadenza         AAAA-MM-GG
 * @property {TestoBilingue} autore
 * @property {boolean} letto
 *
 * @typedef {Object} Esercizio
 * @property {string} id
 * @property {string} nome
 * @property {string|null} immagine_url
 * @property {string|null} video_url
 * @property {number} serie
 * @property {TestoBilingue} ripetizioni
 * @property {TestoBilingue} carico
 * @property {TestoBilingue} intensita
 * @property {string} recupero
 * @property {TestoBilingue} tecnica
 * @property {TestoBilingue} nota_staff
 *
 * @typedef {Object} ProgrammaPalestra
 * @property {string} id
 * @property {'forza_json'|'schede_palestra'|'demo'} fonte   fonti distinte, mai unite
 * @property {TestoBilingue} titolo
 * @property {TestoBilingue} obiettivo
 * @property {string} dal                   AAAA-MM-GG
 * @property {string} al                    AAAA-MM-GG
 * @property {TestoBilingue} giorni
 * @property {TestoBilingue} nota_staff
 * @property {Esercizio[]} esercizi
 *
 * @typedef {Object} SedutaGps              una riga Full Training o Full Match del giocatore
 * @property {string} id
 * @property {string} data
 * @property {'allenamento'|'gara'|'individuale'} tipo   individuale = seduta individuale di campo (fuori da totali e medie)
 * @property {string} md                    giorno MD dal Season Plan (es. MD-3, MD+1, MD)
 * @property {TestoBilingue|null} gara      solo per le gare
 * @property {number|null} minuti           solo per le gare
 * @property {number} td_km
 * @property {number} hsr_m                 metri tra 20 e 25 km/h
 * @property {number} sprint_m              metri sopra 25 km/h
 * @property {number} acc_n
 * @property {number} dec_n
 * @property {number} vmax_kmh
 * @property {number} player_load
 *
 * @typedef {Object} TestVald
 * @property {string} id
 * @property {string} data
 * @property {'CMJ'|'SJ'|'SLJ'} test
 * @property {number} valore
 * @property {'cm'|'%'} unita
 * @property {'altezza'|'asimmetria'} metrica
 */

export const TIPI_EVENTO = ['allenamento', 'gara', 'recupero', 'palestra', 'riposo', 'viaggio', 'riunione', 'altro'];
export const RUOLI = ['DC', 'EST', 'CC', 'ATe', 'ATc', 'POR'];
export const CATEGORIE_AVVISO = ['organizzazione', 'allenamento', 'gara', 'promemoria', 'palestra'];
export const TEST_VALD = ['CMJ', 'SJ', 'SLJ'];
// Metriche GPS di una seduta (null = dato non disponibile). hsr_m = 20–25 km/h, sprint_m = oltre 25 km/h (come Performance Lab)
export const METRICHE_SEDUTA = ['td_km', 'hsr_m', 'sprint_m', 'acc_n', 'dec_n', 'vmax_kmh', 'player_load'];
export const METRICHE_VALD = ['altezza', 'asimmetria', 'rsi', 'forza_rel'];
export const STATI_RADAR = ['ok', 'datato', 'campione_insufficiente', 'non_disponibile'];

// Parole che non devono MAI comparire come campo di un dato mostrato all'atleta.
const CAMPI_VIETATI = ['infortun', 'injur', 'lesion', 'diagnos', 'sanitar', 'medic', 'clinic', 'riabilit', 'rehab', 'terapi', 'fisioterap', 'rtp', 'rientro'];

const iso = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const ora = (s) => s === null || (typeof s === 'string' && /^\d{2}:\d{2}$/.test(s));
const testo = (v) => typeof v === 'string' || (v && typeof v === 'object' && typeof v.it === 'string' && typeof v.en === 'string');
const numeroO = (v) => v === null || (typeof v === 'number' && Number.isFinite(v));

// Controlli usati dalla prova automatica e, in sviluppo, a ogni caricamento: restituiscono l'elenco dei problemi.
export const verifica = {
  profilo: (p) => [
    !p.id && 'id', !p.nome && 'nome', !p.cognome && 'cognome',
    !numeroO(p.numero) && 'numero', p.ruolo !== null && !RUOLI.includes(p.ruolo) && 'ruolo',
    p.nascita !== null && !iso(p.nascita) && 'nascita', !numeroO(p.altezza_cm) && 'altezza_cm', !numeroO(p.peso_kg) && 'peso_kg',
    !['it', 'en', 'es', 'de', 'fr', 'pt'].includes(p.lingua) && 'lingua',
  ].filter(Boolean),
  evento: (e) => [
    !e.id && 'id', !iso(e.data) && 'data', !ora(e.ora) && 'ora', !TIPI_EVENTO.includes(e.tipo) && 'tipo',
    !testo(e.titolo) && 'titolo', !testo(e.luogo) && 'luogo', !testo(e.note) && 'note',
    !['confermato', 'da_confermare'].includes(e.stato) && 'stato', !['staff', 'calendario_gare', 'demo'].includes(e.fonte) && 'fonte',
  ].filter(Boolean),
  avviso: (a) => [
    !a.id && 'id', !testo(a.titolo) && 'titolo', !testo(a.testo) && 'testo',
    !['squadra', 'individuale'].includes(a.destinatari) && 'destinatari', !['alta', 'normale'].includes(a.priorita) && 'priorita',
    !CATEGORIE_AVVISO.includes(a.categoria) && 'categoria', !iso((a.pubblicato || '').slice(0, 10)) && 'pubblicato',
    a.scadenza !== null && !iso(a.scadenza) && 'scadenza', typeof a.letto !== 'boolean' && 'letto',
  ].filter(Boolean),
  programma: (p) => [
    !p.id && 'id', !['forza_json', 'schede_palestra', 'demo'].includes(p.fonte) && 'fonte', !iso(p.dal) && 'dal', !iso(p.al) && 'al',
    !Array.isArray(p.esercizi) && 'esercizi',
    ...(p.esercizi || []).flatMap(x => [!x.nome && 'esercizio.nome', !(x.serie > 0) && 'esercizio.serie', !testo(x.ripetizioni) && 'esercizio.ripetizioni']),
  ].filter(Boolean),
  seduta: (s) => [
    !s.id && 'id', !iso(s.data) && 'data', !['allenamento', 'gara', 'individuale'].includes(s.tipo) && 'tipo',   // individuale dal 01/01/2027
    // null = «dato non disponibile» (mai sostituito con zero); un numero deve essere ≥ 0
    ...METRICHE_SEDUTA.filter(k => !(s[k] === null || (typeof s[k] === 'number' && s[k] >= 0))),
    s.tipo === 'gara' && !(s.minuti > 0 && s.minuti <= 130) && 'minuti',
  ].filter(Boolean),
  vald: (v) => [
    !v.id && 'id', !iso(v.data) && 'data', !TEST_VALD.includes(v.test) && 'test', !numeroO(v.valore) && 'valore',
    v.metrica !== undefined && !METRICHE_VALD.includes(v.metrica) && 'metrica',
  ].filter(Boolean),
  // Radar: calcolato SOLO dal server (o dalla DEMO); l'app lo disegna e basta. Mai valori dei compagni.
  radar: (r) => [
    typeof r.portiere !== 'boolean' && 'portiere', !Array.isArray(r.dimensioni) && 'dimensioni', !iso(r.data_calcolo) && 'data_calcolo',
    ...(r.dimensioni || []).flatMap(d => [
      !d.chiave && 'dimensione.chiave', !STATI_RADAR.includes(d.stato) && `${d.chiave}.stato`,
      !(d.percentile === null || (typeof d.percentile === 'number' && d.percentile >= 0 && d.percentile <= 100)) && `${d.chiave}.percentile`,
      d.stato === 'ok' && d.percentile === null && `${d.chiave}.percentile mancante`,
      !numeroO(d.valore) && `${d.chiave}.valore`,
      ...Object.keys(d).filter(k => /compagn|gruppo_valori|altri|valori_squadra/i.test(k)).map(k => `${d.chiave}.${k} vietato`),
    ]),
  ].filter(Boolean),
};

// Cerca in profondità campi con nomi sanitari. Restituisce i percorsi trovati (deve essere vuoto).
export function verificaNessunDatoSanitario(oggetto, percorso = '') {
  if (!oggetto || typeof oggetto !== 'object') return [];
  return Object.entries(oggetto).flatMap(([k, v]) => {
    const qui = percorso ? `${percorso}.${k}` : k;
    const vietato = CAMPI_VIETATI.some(p => k.toLowerCase().includes(p)) ? [qui] : [];
    return [...vietato, ...verificaNessunDatoSanitario(v, qui)];
  });
}

// L'interfaccia che ogni servizio dati (demo o reale) deve offrire.
export const METODI_SERVIZIO = [
  'profilo', 'oggi', 'eventi', 'avvisi', 'segnaAvviso', 'segnaTuttiLetti', 'programmiPalestra', 'gps', 'vald', 'radar',
  'inviaMorning', 'inviaRpe', 'rpeContesto', 'morningDaCorreggere',
];
