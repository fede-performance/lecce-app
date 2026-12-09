// Date, ore e numeri nel formato della lingua scelta (Intl del browser, nessuna libreria).
import { locale, lingua } from './i18n.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// --- date in formato ISO "AAAA-MM-GG" (giorno locale, senza fusi orari)
export const isoDi = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daIso = (s) => { const [a, m, g] = s.split('-').map(Number); return new Date(a, m - 1, g); };
export const piuGiorni = (iso, n) => { const d = daIso(iso); d.setDate(d.getDate() + n); return isoDi(d); };
export const lunediDi = (iso) => { const d = daIso(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoDi(d); };
export const primoDelMese = (iso) => iso.slice(0, 8) + '01';
export const piuMesi = (iso, n) => { const d = daIso(primoDelMese(iso)); d.setMonth(d.getMonth() + n); return isoDi(d); };
export const giorniTra = (a, b) => Math.round((daIso(b) - daIso(a)) / 86400000);
export const valida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(daIso(s));

// "Oggi": il giorno vero; per le prove si può fissare con ?oggi=AAAA-MM-GG nell'indirizzo.
let oggiFisso = null, oraFissa = null;
export function fissaOggi(iso) { oggiFisso = valida(iso) ? iso : null; }
// ?ora=HH:MM (solo prove, insieme a ?oggi=): per vedere per esempio l'RPE con la finestra aperta
export function fissaOra(hhmm) { oraFissa = /^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm || '') ? hhmm : null; }
export const oggiIso = () => oggiFisso || isoDi(new Date());
export const oraAdesso = () => {
  if (oraFissa) return oraFissa;
  if (oggiFisso) return '09:00';            // con il giorno fissato anche l'ora è fissa: prove ripetibili
  const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const fmt = (opz) => new Intl.DateTimeFormat(locale(), opz);
const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const dataLunga = (iso) => maiuscola(fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(daIso(iso)));
export const dataMedia = (iso) => maiuscola(fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(daIso(iso)));
export const dataBreve = (iso) => fmt({ day: '2-digit', month: '2-digit' }).format(daIso(iso));
export const dataCompleta = (iso) => fmt({ day: '2-digit', month: '2-digit', year: 'numeric' }).format(daIso(iso));
export const giornoSett = (iso) => maiuscola(fmt({ weekday: 'short' }).format(daIso(iso)).replace('.', ''));
export const meseAnno = (iso) => maiuscola(fmt({ month: 'long', year: 'numeric' }).format(daIso(iso)));
export const meseBreve = (iso) => maiuscola(fmt({ month: 'short' }).format(daIso(iso)).replace('.', ''));
export const intervallo = (a, b) => `${dataBreve(a)} – ${dataBreve(b)}`;
// iniziali dei giorni da lunedì: L M M G V S D / M T W T F S S
export const inizialiGiorni = () => {
  const base = daIso('2026-01-05'); // un lunedì
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(base); d.setDate(base.getDate() + i); return fmt({ weekday: 'narrow' }).format(d); });
};

export function numero(v, decimali = 0) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return new Intl.NumberFormat(locale(), { minimumFractionDigits: decimali, maximumFractionDigits: decimali }).format(v);
}
export function differenza(v, decimali = 0) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const s = numero(Math.abs(v), decimali);
  return (v > 0 ? '+' : v < 0 ? '−' : '±') + s;
}
export const percentuale = (nuovo, vecchio) => (vecchio ? (nuovo - vecchio) / vecchio * 100 : null);
export const linguaCorrente = lingua;
