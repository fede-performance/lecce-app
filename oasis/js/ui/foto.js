// Foto del giocatore collegato (17/12/2026): ritratto da FootyLogos.com, scaricato una volta e conservato nell'app.
// L'elenco nome → file (foto-elenco.js) è GENERATO dall'app Staff (strumenti\aggiorna_immagini_footylogos.py): qui c'è solo
// il modo di trovarlo. Una foto data dal server (foto_url, caricata dallo staff) ha sempre la precedenza.
import { FOTO } from './foto-elenco.js';

const BASE = new URL('../../assets/giocatori/', import.meta.url).href;
export const CREDIT_FOTO = 'Foto: FootyLogos.com';

// parole del nome in ordine alfabetico («Berisha Medøn» = «Medon Berisha»): uguale a foto_giocatore.chiave_nome dell'app Staff
export const chiaveNome = (nome) => String(nome ?? '').replace(/ø/g, 'o').replace(/Ø/g, 'O').normalize('NFKD')
  .replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join('-');

export function fotoGiocatore(p) {
  if (!p) return null;
  if (p.foto_url) return p.foto_url;
  const f = FOTO[chiaveNome(`${p.cognome || ''} ${p.nome || ''}`)];
  return f ? BASE + f : null;
}
