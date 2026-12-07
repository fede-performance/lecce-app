// Stato dell'app e memoria del dispositivo.
// Tutte le chiavi salvate iniziano con "oasis_": non si leggono MAI le chiavi dell'app attuale
// (lecce_c, lecce_cache, lecce_av), così le due app non si disturbano.
const PREFISSO = 'oasis_';

export const memoria = {
  leggi(chiave, predefinito = null) {
    try {
      const v = localStorage.getItem(PREFISSO + chiave);
      return v === null ? predefinito : JSON.parse(v);
    } catch { return predefinito; }
  },
  scrivi(chiave, valore) {
    try { localStorage.setItem(PREFISSO + chiave, JSON.stringify(valore)); } catch { /* memoria piena o privata: si continua senza */ }
  },
  togli(chiave) {
    try { localStorage.removeItem(PREFISSO + chiave); } catch { /* niente */ }
  },
  // cancella solo le chiavi della demo (prefisso oasis_demo_)
  azzeraDemo() {
    try {
      Object.keys(localStorage).filter(k => k.startsWith(PREFISSO + 'demo_')).forEach(k => localStorage.removeItem(k));
    } catch { /* niente */ }
  },
};

const ascoltatori = new Set();
const stato = {
  lingua: 'it',
  nonLetti: 0,     // per il pallino sul menu Avvisi
};

export const store = {
  get: (k) => stato[k],
  set(parziale) {
    let cambiato = false;
    for (const [k, v] of Object.entries(parziale)) {
      if (stato[k] !== v) { stato[k] = v; cambiato = true; }
    }
    if (cambiato) ascoltatori.forEach(f => f({ ...stato }));
  },
  ascolta(f) { ascoltatori.add(f); return () => ascoltatori.delete(f); },
};
