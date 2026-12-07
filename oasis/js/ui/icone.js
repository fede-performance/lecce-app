// Icone a linea (24×24, tratto 2): stesse forme del prototipo v2.
const svg = (corpo, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${corpo}</svg>`;
export const ICONE = {
  oggi: svg('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
  programma: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  palestra: svg('<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'),
  avvisi: svg('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>'),
  id: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17c.8-2 2-3 3.5-3s2.7 1 3.5 3M15 10h3M15 14h3"/>'),
  sole: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  fulmine: svg('<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>'),
  spunta: svg('<path d="M5 12l5 5 9-10"/>'),
  orologio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  luogo: svg('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'),
  nota: svg('<path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h4"/>'),
  sinistra: svg('<path d="M15 18l-6-6 6-6"/>'),
  destra: svg('<path d="M9 18l6-6-6-6"/>'),
  chiudi: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  tabella: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>'),
  grafico: svg('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  utente: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
  lucchetto: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  impronta: svg('<path d="M12 11v3a8 8 0 0 0 1.5 4.6M8.5 7.5A5 5 0 0 1 17 11v1.5M7 11a5 5 0 0 1 .4-2M7 11v2a12 12 0 0 0 1 5M10 21a14 14 0 0 1-1.2-4M16.7 17.5A16 16 0 0 0 17 15"/>'),
  campana_off: svg('<path d="M6 8a6 6 0 0 1 9.5-4.9M18 8c0 7 3 8 3 8H8M3 3l18 18M10 20a2 2 0 0 0 4 0"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
};

// Disegno dimostrativo di un esercizio (dal prototipo v2): in futuro arriverà dalla libreria esercizi OASIS.
export const FIGURA_ESERCIZIO = '<svg viewBox="0 0 120 100" aria-hidden="true"><line x1="10" y1="92" x2="110" y2="92" stroke="#B9C3D6" stroke-width="2"/><g stroke="#B9C3D6" stroke-width="5" stroke-linecap="round" fill="none"><path d="M60 22v28M60 50l-12 18 4 22M60 50l12 18-4 22M60 30l-14 10M60 30l14 10"/></g><circle cx="60" cy="14" r="7" fill="#B9C3D6"/><g stroke="#0A1A33" stroke-width="5" stroke-linecap="round" fill="none"><path d="M60 40v22M60 62l-18 8 8 20M60 62l18 8-8 20M60 46l-20-2M60 46l20-2"/></g><circle cx="60" cy="32" r="7" fill="#0A1A33"/><line x1="30" y1="44" x2="90" y2="44" stroke="#0FA3B8" stroke-width="4"/></svg>';
