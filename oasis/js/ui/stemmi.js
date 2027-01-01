// Stemmi delle squadre nell'app atleti (16/12/2026). L'elenco nome → stemma è generato dall'app Staff (stemmi-elenco.js):
// qui c'è solo il modo di mostrarlo. Una squadra senza stemma (amichevoli) ha un cerchio con le iniziali.
import { esc } from '../core/format.js';
import { ALIAS, SIGLE } from './stemmi-elenco.js';

const BASE = new URL('../../assets/stemmi/', import.meta.url).href;

export const chiave = (nome) => String(nome ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// file dello stemma: nome intero, poi senza annotazioni [..] e senza sigle societarie («FC Genoa», «S.S. Lazio»)
export function fileSquadra(nome) {
  const pulito = String(nome ?? '').replace(/\[[^\]]*\]/g, ' ');
  const diretto = ALIAS[chiave(pulito)];
  if (diretto) return diretto;
  const senzaSigle = pulito.split(/[\s.]+/).map(chiave).filter(p => p && !SIGLE.includes(p)).join('');
  return ALIAS[senzaSigle] || null;
}

const iniziali = (nome) => (String(nome ?? '').trim().split(/\s+/).slice(0, 2).map(p => p[0] || '').join('') || '?').toUpperCase();

export function stemma(nome, px = 20) {
  const f = fileSquadra(nome), n = esc(nome);
  if (f) return `<img class="stemma" src="${BASE}${f}.png" alt="" title="${n}" width="${px}" height="${px}" loading="lazy" decoding="async">`;
  return `<span class="stemma stemma-vuoto" style="width:${px}px;height:${px}px;font-size:${Math.max(8, Math.round(px * 0.42))}px" title="${n}" aria-hidden="true">${esc(iniziali(nome))}</span>`;
}

// «Gara · Lecce - Inter» (anche tradotto «Match · …») → «Gara · [stemma] Lecce - Inter [stemma]»; altrimenti il testo com'è.
export function titoloConStemmi(testo, px = 20) {
  const m = /^(\s*(?:gara|match)\s*·\s*)?(.+?)\s+[-–]\s+(.+?)\s*$/i.exec(String(testo ?? ''));
  if (!m || (!fileSquadra(m[2]) && !fileSquadra(m[3]))) return esc(testo);
  return `${esc(m[1] || '')}<span class="incontro">${stemma(m[2], px)}${esc(m[2])} - ${esc(m[3])}${stemma(m[3], px)}</span>`;
}

// nome di gara libero (dati GPS, es. «Lecce vs Inter»): stemma dell'avversaria davanti, se la si riconosce
export function garaConStemma(testo, px = 18) {
  const s = String(testo ?? '');
  if (/\s[-–]\s/.test(s)) return titoloConStemmi(s, px);
  const parole = s.split(/\s+|vs\.?/i).filter(Boolean);
  const avv = parole.find(p => { const f = fileSquadra(p); return f && f !== 'lecce'; });
  return avv ? `${stemma(avv, px)}${esc(s)}` : esc(s);
}

// (01/01/2027) avversaria di una gara dal titolo del calendario («Lecce - Parma», «Gara · Parma – U.S. Lecce»): la squadra che non è il Lecce.
// Se il Lecce non si riconosce (dati demo «Squadra A – Squadra B»), decide il campo: in casa l'ospite, in trasferta chi ospita. Altrimenti null.
export function avversaria(titolo, campo) {
  const m = /^(?:[^·]*·\s*)?(.+?)\s+[-–]\s+(.+?)\s*$/.exec(String(titolo ?? ''));
  if (!m) return null;
  const a = m[1].trim(), b = m[2].trim();
  const lecce = (x) => fileSquadra(x) === 'lecce' || /\blecce\b/i.test(x);
  if (lecce(a) && !lecce(b)) return b;
  if (lecce(b) && !lecce(a)) return a;
  if (campo === 'casa') return b;
  if (campo === 'trasferta') return a;
  return null;
}
