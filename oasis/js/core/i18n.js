// Traduzioni: un solo punto da cui passano tutti i testi.
// Nessuna traduzione automatica: ogni testo è scritto a mano in strings/it.js e strings/en.js.
import it from './strings/it.js';
import en from './strings/en.js';
import { memoria, store } from './store.js';

export const LINGUE = { it, en };
export const LINGUE_DISPONIBILI = ['it', 'en'];
const LOCALE = { it: 'it-IT', en: 'en-GB' };

// Preferenza: 1) salvata sul dispositivo; 2) lingua del telefono; 3) italiano.
// In futuro: 0) preferenza salvata sul profilo del giocatore (contratto Profilo.lingua).
export function linguaIniziale() {
  const salvata = memoria.leggi('lingua');
  if (LINGUE_DISPONIBILI.includes(salvata)) return salvata;
  const tel = (navigator.language || 'it').slice(0, 2).toLowerCase();
  return LINGUE_DISPONIBILI.includes(tel) ? tel : 'it';
}

export function impostaLingua(l) {
  if (!LINGUE_DISPONIBILI.includes(l)) return;
  memoria.scrivi('lingua', l);
  document.documentElement.lang = l;
  store.set({ lingua: l });
}

export const lingua = () => store.get('lingua');
export const locale = () => LOCALE[lingua()];

// t('chiave', {n: 3}) → testo nella lingua attuale. Una chiave mancante si vede subito (⟦chiave⟧).
export function t(chiave, parametri) {
  const testo = LINGUE[lingua()][chiave] ?? LINGUE.it[chiave];
  if (testo === undefined) {
    console.warn('[i18n] chiave mancante:', chiave);
    return '⟦' + chiave + '⟧';
  }
  return parametri ? testo.replace(/\{(\w+)\}/g, (m, k) => (k in parametri ? parametri[k] : m)) : testo;
}

// Testi dei dati che arrivano già in due lingue ({it, en}): sceglie quella giusta.
export function tl(v) {
  if (v && typeof v === 'object') return v[lingua()] ?? v.it ?? '';
  return v ?? '';
}
