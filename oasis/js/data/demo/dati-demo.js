// DATI DIMOSTRATIVI · tutti inventati.
// Giocatore, squadre avversarie ("Squadra B", "Squadra C"…) e numeri non corrispondono a persone o gare vere.
// Sono generati a partire dalla data di oggi, così la demo è sempre "attuale"; a parità di giorno
// escono sempre gli stessi numeri (generatore pseudo-casuale con seme fisso).
import { piuGiorni, lunediDi, giorniTra } from '../../core/format.js';

// generatore ripetibile: stesso seme → stessi numeri
function generatore(seme) {
  let h = 1779033703 ^ seme.length;
  for (let i = 0; i < seme.length; i++) { h = Math.imul(h ^ seme.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
const tra = (r, a, b, dec = 0) => { const f = 10 ** dec; return Math.round((a + r() * (b - a)) * f) / f; };

export const PROFILO_DEMO = {
  id: 'demo-08',
  nome: 'Federico',
  cognome: 'Rinaldi',
  numero: 8,
  ruolo: 'CC',
  nascita: '2001-03-14',
  piede: 'destro',
  altezza_cm: 182,
  peso_kg: 76,
  foto_url: null,          // nella demo manca: si vede come appare un dato «da inserire»
  lingua: 'it',
};

const AVVERSARI = ['B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N'];
const ORARI_GARA = ['15:00', '20:45', '18:00', '12:30'];
const L = (it, en) => ({ it, en });
const CENTRO = L('Centro sportivo · campo 1', 'Training ground · pitch 1');

// Microciclo con gara la domenica: lunedì MD+1 … domenica MD.
const MICROCICLO = [
  { md: 'MD+1', eventi: [{ tipo: 'recupero', ora: '10:30', titolo: L('Recupero attivo', 'Active recovery'), luogo: CENTRO }] },
  { md: 'MD+2', eventi: [{ tipo: 'riposo', ora: null, titolo: L('Riposo', 'Rest day'), luogo: '' }] },
  { md: 'MD-4', eventi: [
    { tipo: 'allenamento', ora: '10:30', titolo: L('Allenamento', 'Training'), luogo: CENTRO },
    { tipo: 'palestra', ora: '16:00', titolo: L('Palestra · forza', 'Gym · strength'), luogo: L('Palestra del centro sportivo', 'Training ground gym'), note: L('Programma di forza in corso: lo trovi in Palestra.', 'Current strength programme: see the Gym section.') },
  ] },
  { md: 'MD-3', eventi: [{ tipo: 'allenamento', ora: '15:00', titolo: L('Allenamento', 'Training'), luogo: CENTRO, note: L('Porta le scarpe da sintetico.', 'Bring turf shoes.') }] },
  { md: 'MD-2', eventi: [
    { tipo: 'riunione', ora: '09:45', titolo: L('Riunione video', 'Video meeting'), luogo: L('Sala video', 'Video room') },
    { tipo: 'allenamento', ora: '10:30', titolo: L('Allenamento', 'Training'), luogo: CENTRO },
  ] },
  { md: 'MD-1', eventi: [{ tipo: 'allenamento', ora: '10:30', titolo: L('Rifinitura', 'Final session'), luogo: L('Stadio', 'Stadium') }] },
  { md: 'MD', eventi: [] },   // la gara si aggiunge sotto
];

// Settimane generate: 8 prima e 5 dopo quella di oggi.
const SETTIMANE_PRIMA = 8, SETTIMANE_DOPO = 5;

export function creaEventi(oggi) {
  const lun0 = lunediDi(oggi);
  const eventi = [];
  for (let w = -SETTIMANE_PRIMA; w <= SETTIMANE_DOPO; w++) {
    const lun = piuGiorni(lun0, 7 * w);
    const casa = ((w % 2) + 2) % 2 === 0;
    const avv = 'Squadra ' + AVVERSARI[(w + 40) % AVVERSARI.length];
    MICROCICLO.forEach((g, i) => {
      const data = piuGiorni(lun, i);
      g.eventi.forEach((e, j) => eventi.push({
        id: `ev-${data}-${j}`, data, ora: e.ora, tipo: e.tipo, titolo: e.titolo, luogo: e.luogo, note: e.note || '',
        campo: null, stato: 'confermato', fonte: 'demo', aggiornato: piuGiorni(lun, -2) + 'T18:00', md: g.md,
      }));
    });
    // sabato: partenza se la gara è in trasferta
    if (!casa) {
      const sab = piuGiorni(lun, 5);
      eventi.push({ id: `ev-${sab}-via`, data: sab, ora: '15:30', tipo: 'viaggio', titolo: L('Partenza per la trasferta', 'Departure for the away match'),
        luogo: L('Davanti al centro sportivo', 'Outside the training ground'), note: L('Divisa ufficiale.', 'Official kit.'), campo: null,
        stato: 'confermato', fonte: 'demo', aggiornato: piuGiorni(lun, -2) + 'T18:00', md: 'MD-1' });
    }
    // domenica: gara (tra 3 settimane l'orario è ancora da confermare, come succede col calendario vero)
    const dom = piuGiorni(lun, 6);
    const daConfermare = w === 3;
    eventi.push({
      id: `ev-${dom}-gara`, data: dom, ora: daConfermare ? null : ORARI_GARA[(w + 40) % ORARI_GARA.length], tipo: 'gara',
      titolo: casa ? `Squadra A – ${avv}` : `${avv} – Squadra A`,
      luogo: casa ? L('Stadio di casa', 'Home stadium') : L('Stadio di ' + avv, avv + ' stadium'),
      note: casa ? L('Ritrovo allo stadio 2 ore prima del calcio d\'inizio.', 'Meet at the stadium 2 hours before kick-off.') : '',
      campo: casa ? 'casa' : 'trasferta', stato: daConfermare ? 'da_confermare' : 'confermato', fonte: 'demo',
      aggiornato: piuGiorni(lun, -6) + 'T12:00', md: 'MD',
    });
  }
  // un impegno «altro» la settimana prossima
  const gio = piuGiorni(lun0, 10);
  eventi.push({ id: `ev-${gio}-foto`, data: gio, ora: '13:00', tipo: 'altro', titolo: L('Foto ufficiali della squadra', 'Official team photos'),
    luogo: L('Stadio di casa', 'Home stadium'), note: L('Divisa da gara completa.', 'Full match kit.'), campo: null,
    stato: 'confermato', fonte: 'demo', aggiornato: piuGiorni(oggi, -1) + 'T17:30', md: 'MD-3' });
  return eventi.sort((a, b) => (a.data + (a.ora || '00:00')).localeCompare(b.data + (b.ora || '00:00')));
}

// Valori tipici per giorno MD (inventati ma realistici per un centrocampista di Serie A).
const PROFILI_MD = {
  'MD+1': { td: [3.0, 4.0, 2], hsr: [40, 90], spr: [0, 15], acc: [15, 25], dec: [14, 24], vmax: [22, 25.5, 1], pl: [300, 380] },
  'MD-4': { td: [6.6, 7.8, 2], hsr: [300, 450], spr: [90, 170], acc: [50, 65], dec: [48, 62], vmax: [29.5, 32, 1], pl: [700, 800] },
  'MD-3': { td: [5.5, 6.5, 2], hsr: [200, 300], spr: [50, 90], acc: [42, 52], dec: [40, 50], vmax: [28, 30.5, 1], pl: [560, 650] },
  'MD-2': { td: [4.5, 5.4, 2], hsr: [140, 220], spr: [30, 60], acc: [32, 42], dec: [30, 40], vmax: [27, 29.5, 1], pl: [460, 540] },
  'MD-1': { td: [3.6, 4.4, 2], hsr: [60, 120], spr: [20, 45], acc: [25, 33], dec: [22, 30], vmax: [26, 29, 1], pl: [380, 440] },
};
const MINUTI = [90, 90, 78, 90, 64, 90, 85, 90];

export function creaGps(oggi, eventi) {
  const allenamenti = [], gare = [];
  eventi.filter(e => e.data < oggi).forEach(e => {
    const r = generatore(e.id);
    if ((e.tipo === 'allenamento' || e.tipo === 'recupero') && PROFILI_MD[e.md]) {
      const p = PROFILI_MD[e.md];
      allenamenti.push({ id: 'gps-' + e.id, data: e.data, tipo: 'allenamento', md: e.md, gara: null, minuti: null,
        td_km: tra(r, ...p.td), hsr_m: tra(r, ...p.hsr), sprint_m: tra(r, ...p.spr), acc_n: tra(r, ...p.acc), dec_n: tra(r, ...p.dec),
        vmax_kmh: tra(r, ...p.vmax), player_load: tra(r, ...p.pl) });
    }
    if (e.tipo === 'gara') {
      const min = MINUTI[Math.abs(giorniTra('2020-01-05', e.data) / 7) % MINUTI.length];
      const k = min / 90;
      gare.push({ id: 'gps-' + e.id, data: e.data, tipo: 'gara', md: 'MD', gara: e.titolo, minuti: min,
        td_km: Math.round(tra(r, 10.4, 11.4, 2) * k * 100) / 100, hsr_m: Math.round(tra(r, 520, 650) * k), sprint_m: Math.round(tra(r, 180, 240) * k),
        acc_n: Math.round(tra(r, 60, 75) * k), dec_n: Math.round(tra(r, 55, 70) * k), vmax_kmh: tra(r, 31, 33.5, 1),
        player_load: Math.round(tra(r, 980, 1120) * k) });
    }
  });
  return { allenamenti, gare };
}

export function creaVald(oggi) {
  const out = [];
  for (let i = 0; i < 6; i++) {
    const data = piuGiorni(oggi, -3 - 28 * (5 - i));
    const r = generatore('vald-' + data);
    out.push({ id: `cmj-${data}`, data, test: 'CMJ', valore: tra(r, 38 + i * 0.7, 39.2 + i * 0.7, 1), unita: 'cm', metrica: 'altezza' });
    if (i % 2 === 1) out.push({ id: `sj-${data}`, data, test: 'SJ', valore: tra(r, 34 + i * 0.4, 35 + i * 0.4, 1), unita: 'cm', metrica: 'altezza' });
    if (i % 2 === 0) out.push({ id: `slj-${data}`, data, test: 'SLJ', valore: tra(r, 10 - i * 1.1, 11 - i * 1.1, 1), unita: '%', metrica: 'asimmetria' });
  }
  return out;
}

export function creaAvvisi(oggi) {
  const lun = lunediDi(oggi);
  return [
    { id: 'av-1', priorita: 'alta', destinatari: 'squadra', categoria: 'organizzazione', pubblicato: oggi + 'T07:50', scadenza: piuGiorni(oggi, 3),
      autore: L('Staff tecnico', 'Coaching staff'),
      titolo: L('Ritrovo 45 minuti prima', 'Meet 45 minutes early'),
      testo: L('Da questa settimana il ritrovo è 45 minuti prima dell\'orario della seduta indicato nel Programma.', 'From this week, meet 45 minutes before the session time shown in the Schedule.') },
    { id: 'av-2', priorita: 'normale', destinatari: 'individuale', categoria: 'palestra', pubblicato: piuGiorni(oggi, -1) + 'T18:10', scadenza: null,
      autore: L('Preparatori atletici', 'Fitness coaches'),
      titolo: L('Test di forza prima della palestra', 'Strength test before the gym'),
      testo: L('Prima della palestra di mercoledì passa dallo staff per il test di forza. Ci vogliono 10 minuti.', 'Before Wednesday\'s gym session, see the staff for the strength test. It takes 10 minutes.') },
    { id: 'av-3', priorita: 'normale', destinatari: 'squadra', categoria: 'gara', pubblicato: piuGiorni(oggi, -2) + 'T16:00', scadenza: piuGiorni(lun, 6),
      autore: L('Staff tecnico', 'Coaching staff'),
      titolo: L('Convocazioni', 'Squad list'),
      testo: L('La lista dei convocati per la gara di domenica sarà in bacheca sabato alle 12:00.', 'The squad list for Sunday\'s match will be on the board on Saturday at 12:00.') },
    { id: 'av-4', priorita: 'alta', destinatari: 'squadra', categoria: 'promemoria', pubblicato: piuGiorni(oggi, -3) + 'T11:20', scadenza: piuGiorni(lun, 10),
      autore: L('Segreteria', 'Club office'),
      titolo: L('Foto ufficiali', 'Official photos'),
      testo: L('Giovedì prossimo alle 13:00 foto ufficiali allo stadio, con la divisa da gara completa.', 'Next Thursday at 13:00, official photos at the stadium in full match kit.') },
    { id: 'av-5', priorita: 'normale', destinatari: 'squadra', categoria: 'allenamento', pubblicato: piuGiorni(oggi, -10) + 'T09:00', scadenza: piuGiorni(oggi, -8),
      autore: L('Staff tecnico', 'Coaching staff'),
      titolo: L('Cambio di campo', 'Pitch change'),
      testo: L('Sabato la rifinitura si è svolta sul campo 2.', 'Saturday\'s final session took place on pitch 2.') },
  ];
}
export const AVVISI_GIA_LETTI = ['av-3', 'av-5'];

export function creaProgrammi(oggi) {
  const lun = lunediDi(oggi);
  const ex = (id, nome, serie, rip, carico, intensita, rec, tecnica, nota = '') => ({
    id, nome, immagine_url: null, video_url: null, serie, ripetizioni: rip, carico, intensita, recupero: rec, tecnica, nota_staff: nota,
  });
  const corpo = L('corpo libero', 'bodyweight');
  return [
    { id: 'pg-3', fonte: 'demo', dal: piuGiorni(lun, -7), al: piuGiorni(lun, 13),
      titolo: L('Forza arti inferiori · fase 2', 'Lower-body strength · phase 2'),
      obiettivo: L('Forza massima e prevenzione posteriore coscia', 'Maximal strength and hamstring prevention'),
      giorni: L('MD-4 (mercoledì)', 'MD-4 (Wednesday)'),
      nota_staff: L('Ultima serie a velocità controllata. Se senti fastidio fermati e avvisa lo staff.', 'Last set at controlled speed. If you feel discomfort, stop and tell the staff.'),
      esercizi: [
        ex('e1', 'Back squat', 4, '5', '80 kg', L('80% 1RM', '80% 1RM'), '2\'', L('Piedi alla larghezza delle spalle, scendi fino alle cosce parallele, risali spingendo dal tallone.', 'Feet shoulder-width, lower to parallel thighs, drive up through the heels.'), L('Carico aumentato di 5 kg rispetto alla fase 1.', 'Load up 5 kg from phase 1.')),
        ex('e2', 'Romanian deadlift', 3, '8', '60 kg', L('RPE 7', 'RPE 7'), '90"', L('Schiena neutra, anca indietro, bilanciere vicino alle gambe.', 'Neutral spine, hips back, bar close to the legs.')),
        ex('e3', 'Bulgarian split squat', 3, L('8 per gamba', '8 per leg'), '2 × 12 kg', L('RPE 7', 'RPE 7'), '90"', L('Piede dietro su panca, busto dritto, ginocchio in linea con il piede.', 'Rear foot on bench, upright torso, knee over the foot.')),
        ex('e4', 'Nordic hamstring', 3, '5', corpo, L('Eccentrica lenta', 'Slow eccentric'), '2\'', L('Scendi il più lentamente possibile, anche con le mani pronte a frenare.', 'Lower as slowly as possible, hands ready to catch you.')),
        ex('e5', 'Copenhagen plank', 3, L('20" per lato', '20" per side'), corpo, L('Isometrica', 'Isometric'), '60"', L('Ginocchio sulla panca, bacino alto, corpo in linea.', 'Knee on bench, hips up, body in line.')),
      ] },
    { id: 'pg-2', fonte: 'demo', dal: piuGiorni(lun, -35), al: piuGiorni(lun, -8),
      titolo: L('Forza arti inferiori · fase 1', 'Lower-body strength · phase 1'),
      obiettivo: L('Base di forza', 'Strength base'), giorni: L('MD-4 (mercoledì)', 'MD-4 (Wednesday)'), nota_staff: '',
      esercizi: [
        ex('e1', 'Back squat', 4, '6', '75 kg', L('75% 1RM', '75% 1RM'), '2\'', L('Piedi alla larghezza delle spalle, cosce parallele.', 'Feet shoulder-width, parallel thighs.')),
        ex('e2', 'Hip thrust', 3, '10', '70 kg', L('RPE 7', 'RPE 7'), '90"', L('Spalle sulla panca, spingi col tallone, glutei contratti in alto.', 'Shoulders on bench, drive through the heels, squeeze at the top.')),
        ex('e3', 'Nordic hamstring', 3, '4', corpo, L('Eccentrica lenta', 'Slow eccentric'), '2\'', L('Scendi il più lentamente possibile.', 'Lower as slowly as possible.')),
      ] },
    { id: 'pg-1', fonte: 'demo', dal: piuGiorni(lun, -63), al: piuGiorni(lun, -36),
      titolo: L('Core e adduttori', 'Core and adductors'),
      obiettivo: L('Stabilità del tronco', 'Trunk stability'), giorni: L('MD-4 e MD-3', 'MD-4 and MD-3'), nota_staff: '',
      esercizi: [
        ex('e1', 'Dead bug', 3, '10', corpo, L('Controllo', 'Control'), '45"', L('Zona lombare a terra per tutta la serie.', 'Lower back on the floor for the whole set.')),
        ex('e2', 'Copenhagen plank', 3, L('15" per lato', '15" per side'), corpo, L('Isometrica', 'Isometric'), '60"', L('Bacino alto, corpo in linea.', 'Hips up, body in line.')),
      ] },
  ];
}

// RADAR DEMO: stessa forma della risposta del server (GET /v1/atleta/radar), valori presi dai dati demo del giocatore,
// percentili INVENTATI (nella demo non esistono compagni). Mostra tutti gli stati: ok, datato, campione insufficiente.
export function creaRadar(oggi, gps, vald) {
  const ultimo = (test, metrica) => vald.filter(v => v.test === test && v.metrica === metrica).sort((a, b) => a.data.localeCompare(b.data)).pop() || null;
  const cmj = ultimo('CMJ', 'altezza'), slj = ultimo('SLJ', 'asimmetria');
  const limiteVel = piuGiorni(oggi, -42);
  const recenti = [...gps.allenamenti, ...gps.gare].filter(s => s.data >= limiteVel && s.vmax_kmh !== null);
  const vmax = recenti.length ? Math.max(...recenti.map(s => s.vmax_kmh)) : null;
  const base = (chiave, etichetta, unita, direzione, riferimento) => ({ chiave, etichetta, unita, direzione, riferimento, valore: null, data: null,
    percentile: null, n_riferimento: null, stato: 'non_disponibile', motivo: 'Nessun test registrato', migliore_personale: null, precedente: null });
  const ok = (d, valore, data, percentile, n) => ({ ...d, valore, data, percentile, n_riferimento: n, stato: 'ok', motivo: null });
  return {
    atleta_id: PROFILO_DEMO.id, data_calcolo: oggi, stagione_dal: (Number(oggi.slice(5, 7)) >= 7 ? oggi.slice(0, 4) : String(Number(oggi.slice(0, 4)) - 1)) + '-07-01',
    regole: 'proposta-2026-12-10', portiere: false, demo: true,
    nota: 'Percentile tra i compagni di movimento (per la gara: stesso ruolo). 50 = a metà del gruppo. Nessun punteggio unico.',
    dimensioni: [
      cmj ? ok(base('esplosivita', 'Esplosività (CMJ)', 'cm', 'alto_meglio', 'squadra'), cmj.valore, cmj.data, 64, 21) : base('esplosivita', 'Esplosività (CMJ)', 'cm', 'alto_meglio', 'squadra'),
      { ...base('reattivita', 'Reattività (RSI modificato)', 'm/s', 'alto_meglio', 'squadra'), motivo: 'Nella demo non c\'è questo dato' },
      { ...base('forza_relativa', 'Forza relativa (picco concentrico)', 'N/kg', 'alto_meglio', 'squadra'), motivo: 'Nella demo non c\'è questo dato' },
      slj ? { ...base('simmetria', 'Simmetria (SLJ)', '%', 'basso_meglio', 'squadra'), valore: Math.abs(slj.valore), data: slj.data, stato: giorniFa(slj.data, oggi) > 60 ? 'datato' : 'ok',
        percentile: giorniFa(slj.data, oggi) > 60 ? null : 41, n_riferimento: giorniFa(slj.data, oggi) > 60 ? null : 19,
        motivo: giorniFa(slj.data, oggi) > 60 ? 'Ultimo test di oltre 60 giorni: escluso dal confronto con i compagni' : null } : base('simmetria', 'Simmetria (SLJ)', '%', 'basso_meglio', 'squadra'),
      vmax !== null ? ok(base('velocita_massima', 'Velocità massima (6 settimane)', 'km/h', 'alto_meglio', 'squadra'), vmax, null, 72, 22) : base('velocita_massima', 'Velocità massima (6 settimane)', 'km/h', 'alto_meglio', 'squadra'),
      ok(base('alta_intensita_gara', 'Corsa oltre 20 km/h in gara', 'm/min', 'alto_meglio', 'ruolo'), 8.4, null, 57, 9),
      { ...base('sprint_gara', 'Corsa oltre 25 km/h in gara', 'm/min', 'alto_meglio', 'ruolo'), stato: 'campione_insufficiente', n_riferimento: 5,
        motivo: 'Compagni di ruolo con almeno 3 gare: 5, servono almeno 8' },
    ],
  };
}
const giorniFa = (data, oggi) => giorniTra(data, oggi);
