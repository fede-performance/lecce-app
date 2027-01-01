// DEFINIZIONI VERSIONATE DEI QUESTIONARI (Morning Wellness e RPE).
//
// Ogni compilazione salva la versione con cui è stata fatta: se un giorno cambiano testi o scale,
// si crea una versione NUOVA qui sotto e le vecchie restano leggibili così come erano.
//
// FONTI (verificate il 07–08/12/2026, vedi docs/QUESTIONARI.md):
//  - testi, icone ed etichette degli estremi: pagina Apps Script «U.S. Lecce · Wellness & RPE»
//    (codice della pagina, letto in sola lettura), che dal 13/10/2026 produce la maggior parte delle risposte;
//  - domande Morning: intestazioni del foglio «WELLNESS QUESTIONNAIRE (Risposte)», colonne E–K;
//  - readiness: formula della colonna L del foglio = media delle 5 voci / 5 × 100 = somma × 4;
//  - scala RPE: 0,5–10 a passi di 0,5 (decisione dell'utente del 08/12/2026, = vecchia pagina e Database).
// Nessuna intensità né classificazione clinica. Unica aggiunta (brief del 08/12/2026): la domanda FACOLTATIVA
// «Secondo te, dove senti principalmente il fastidio?», una sola per questionario (docs/QUESTIONARI.md §3).
//
// VERSIONI: morning-1.0 (DEMO del 08/12, solo Body Map a 12 distretti) · morning-1.1 (Body Map anatomica
// bodymap-2.0, domanda facoltativa sulla natura del fastidio, correzione nella stessa giornata).

// (01/01/2027) aggiunti spagnolo (es) e tedesco (de): solo traduzioni, domande e scale restano le stesse, quindi le versioni non cambiano.
// Una lingua mancante ricade sull'italiano (tl in core/i18n.js).
const L = (it, en, es, de) => ({ it, en, es, de });

export const MORNING = {
  id: 'morning',
  versione: 'morning-1.1',
  valida_dal: '2026-12-08',
  fonte: 'Pagina Apps Script «U.S. Lecce · Wellness & RPE» + intestazioni del foglio Wellness (07/12/2026)',
  direzione: L('1 = condizione peggiore · 5 = condizione migliore', '1 = worst condition · 5 = best condition', '1 = peor estado · 5 = mejor estado', '1 = schlechtester Zustand · 5 = bester Zustand'),
  // ordine e chiavi = colonne E, F, G, H, K del foglio storico
  voci: [
    { k: 'sonno', colonna: 'E', icona: '😴',
      domanda: L('Qualità del sonno', 'Sleep quality', 'Calidad del sueño', 'Schlafqualität'),
      descrizione: L('', '', '', ''),
      min: L('Molto male', 'Very poorly', 'Muy mal', 'Sehr schlecht'), max: L('Molto bene', 'Very well', 'Muy bien', 'Sehr gut') },
    { k: 'recupero', colonna: 'F', icona: '♻️',
      domanda: L('Quanto ti senti di aver recuperato dopo l\'ultima sessione?', 'How recovered do you feel from your last session?', '¿Cuánto te sientes recuperado después de la última sesión?', 'Wie erholt fühlst du dich nach der letzten Einheit?'),
      descrizione: L('', '', '', ''),
      min: L('Non recuperato', 'Not recovered', 'Nada recuperado', 'Nicht erholt'), max: L('Totalmente recuperato', 'Fully recovered', 'Totalmente recuperado', 'Vollständig erholt') },
    { k: 'indolenzimento', colonna: 'G', icona: '🔋',
      domanda: L('Indolenzimento muscolare', 'Muscle soreness', 'Agujetas / dolor muscular', 'Muskelkater'),
      descrizione: L('Dolore muscolare odierno dovuto all\'allenamento di ieri.', 'Muscle soreness today from yesterday\'s training', 'Dolor muscular de hoy debido al entrenamiento de ayer.', 'Muskelschmerzen heute durch das gestrige Training.'),
      min: L('Molto dolore', 'Very sore', 'Mucho dolor', 'Starke Schmerzen'), max: L('No dolore', 'No sore', 'Sin dolor', 'Keine Schmerzen') },
    { k: 'traumatico', colonna: 'H', icona: '💪',
      domanda: L('Dolore traumatico', 'Traumatic pain', 'Dolor traumático', 'Traumatische Schmerzen'),
      descrizione: L('Dolore traumatico odierno dovuto all\'allenamento di ieri.', 'Traumatic pain today from yesterday\'s training', 'Dolor traumático de hoy debido al entrenamiento de ayer.', 'Schmerzen heute durch eine Verletzung oder einen Schlag im gestrigen Training.'),
      min: L('Molto dolore', 'Very sore', 'Mucho dolor', 'Starke Schmerzen'), max: L('No dolore', 'No sore', 'Sin dolor', 'Keine Schmerzen') },
    { k: 'motivazione', colonna: 'K', icona: '🔥',
      domanda: L('Livello motivazionale', 'Motivational level', 'Nivel de motivación', 'Motivation'),
      descrizione: L('Quanto ti senti pronto ad allenarti oggi?', 'How ready do you feel to train today?', '¿Cuánto te sientes preparado para entrenar hoy?', 'Wie bereit fühlst du dich heute für das Training?'),
      min: L('Per niente pronto', 'Not ready', 'Nada preparado', 'Gar nicht bereit'), max: L('Prontissimo', 'Fully ready', 'Totalmente preparado', 'Voll bereit') },
  ],
  dolore: {
    colonna: 'I', icona: '🩹',
    domanda: L('Hai qualche dolore o fastidio?', 'Any pain or niggles?', '¿Tienes algún dolor o molestia?', 'Hast du Schmerzen oder Beschwerden?'),
    dove: L('Dove senti dolore o fastidio?', 'Where do you feel pain or discomfort?', '¿Dónde sientes dolor o molestia?', 'Wo hast du Schmerzen oder Beschwerden?'),
    dove_aiuto: L('Tocca la parte del corpo per ingrandirla, poi la zona precisa. Puoi sceglierne più di una.', 'Tap the body part to zoom in, then the exact spot. You can choose more than one.', 'Toca la parte del cuerpo para ampliarla y luego la zona exacta. Puedes elegir más de una.', 'Tippe auf den Körperteil, um ihn zu vergrößern, dann auf die genaue Stelle. Du kannst mehrere wählen.'),
  },
  // domanda FACOLTATIVA, una sola per questionario, dopo la Body Map. Non è una diagnosi.
  natura: {
    domanda: L('Secondo te, dove senti principalmente il fastidio?', 'Where do you mainly feel it, in your opinion?', 'En tu opinión, ¿dónde sientes principalmente la molestia?', 'Wo spürst du die Beschwerden deiner Meinung nach hauptsächlich?'),
    aiuto: L('Facoltativa: rispondi solo se ti viene facile. Non è una diagnosi.', 'Optional: answer only if it is easy for you. It is not a diagnosis.', 'Opcional: responde solo si te resulta fácil. No es un diagnóstico.', 'Freiwillig: antworte nur, wenn es dir leichtfällt. Es ist keine Diagnose.'),
    opzioni: [
      { k: 'muscolo', nome: L('Muscolo', 'Muscle', 'Músculo', 'Muskel') },
      { k: 'tendine', nome: L('Tendine', 'Tendon', 'Tendón', 'Sehne') },
      { k: 'osso_articolazione', nome: L('Osso / articolazione', 'Bone / joint', 'Hueso / articulación', 'Knochen / Gelenk') },
      { k: 'non_so', nome: L('Non saprei', 'Not sure', 'No lo sé', 'Weiß nicht') },
    ],
  },
  valori: [1, 2, 3, 4, 5],
};

// Readiness del club (colonna L del foglio): solo se ci sono tutte e 5 le voci.
export function readiness(risposte, def = MORNING) {
  const v = def.voci.map(x => risposte[x.k]);
  if (v.some(n => !Number.isInteger(n) || n < 1 || n > 5)) return null;
  return v.reduce((s, n) => s + n, 0) * 4;
}

// Il Morning è completo con le 5 voci, il Sì/No e, se Sì, almeno una zona.
// La natura del fastidio è facoltativa: non entra nel controllo.
export function morningCompleto(r, zone = []) {
  return MORNING.voci.every(x => Number.isInteger(r[x.k])) && (r.dolore === false || (r.dolore === true && zone.length > 0));
}

// SCALA RPE · DEFINITIVA (decisione dell'utente del 08/12/2026): da 0,5 a 10, passi di 0,5, uguale in IT e EN.
// Il valore anomalo 3,4 dello storico resta com'è e viene segnalato (mai arrotondato): vedi esporta.js.
export const SCALA_RPE = {
  id: 'CR10', versione: 'rpe-1.0',
  nome: L('Da 0,5 a 10, passi di 0,5', '0.5 to 10, steps of 0.5', 'De 0,5 a 10, en pasos de 0,5', '0,5 bis 10, in Schritten von 0,5'),
  fonte: 'Vecchia pagina Apps Script (CR-10) e Database, foglio external; decisione del 08/12/2026',
  valori: Array.from({ length: 20 }, (_, i) => (i + 1) / 2),
};
export const valoreRpeAmmesso = (v) => SCALA_RPE.valori.includes(v);

// Etichette dei valori: dalla vecchia pagina (RPE_LAB). Estremi RIPOSO / MASSIMALE dalla schermata di riferimento.
export const RPE_ETICHETTE = {
  1: L('Molto facile', 'Very easy', 'Muy fácil', 'Sehr leicht'), 2: L('Facile', 'Easy', 'Fácil', 'Leicht'), 3: L('Moderato', 'Moderate', 'Moderado', 'Mäßig'),
  4: L('Un po\' difficile', 'Somewhat hard', 'Algo duro', 'Etwas schwer'), 5: L('Difficile', 'Hard', 'Duro', 'Schwer'),
  7: L('Molto difficile', 'Very hard', 'Muy duro', 'Sehr schwer'), 10: L('Massimo sforzo', 'Maximal', 'Esfuerzo máximo', 'Maximal'),
};

export const RPE_V1 = {
  id: 'rpe',
  domanda: L('Quanto è stata intensa la seduta di allenamento di oggi?', 'How intense was today\'s training session?', '¿Qué intensidad ha tenido el entrenamiento de hoy?', 'Wie intensiv war die heutige Trainingseinheit?'),
  domanda_gara: L('Quanto è stata intensa la gara di oggi?', 'How intense was today\'s match?', '¿Qué intensidad ha tenido el partido de hoy?', 'Wie intensiv war das heutige Spiel?'),
  estremi: { min: L('RIPOSO', 'REST', 'REPOSO', 'RUHE'), max: L('MASSIMALE', 'MAXIMAL', 'MÁXIMO', 'MAXIMAL') },
  // testo della vecchia pagina, conservato per confronto: «Qual è il tuo stato di fatica? – Scala CR-10 · rispondi circa 30 minuti dopo la fine della sessione»
  aiuto: L('Rispondi circa 30 minuti dopo la fine della seduta.', 'Answer about 30 minutes after the end of the session.', 'Responde unos 30 minutos después del final de la sesión.', 'Antworte etwa 30 Minuten nach dem Ende der Einheit.'),
};

export const VERSIONI = ['morning-1.0', MORNING.versione, SCALA_RPE.versione];
