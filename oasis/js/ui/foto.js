// Foto del giocatore collegato (17/12/2026): ritratto da FootyLogos.com, scaricato una volta e conservato nell'app.
// L'elenco nome → file (foto-elenco.js) è GENERATO dall'app Staff (strumenti\aggiorna_immagini_footylogos.py): qui c'è solo
// il modo di trovarlo. (18/12/2026) Il ritratto (FootyLogos o foto del club) ha la precedenza; una foto data dal server
// (foto_url, caricata dallo staff) si usa solo per chi non ha un ritratto, come nell'app Staff.
import { FOTO, FONTI, CREDIT } from './foto-elenco.js';

const BASE = new URL('../../assets/giocatori/', import.meta.url).href;
export const CREDIT_FOTO = 'Foto: FootyLogos.com';

// parole del nome in ordine alfabetico («Berisha Medøn» = «Medon Berisha»): uguale a foto_giocatore.chiave_nome dell'app Staff
export const chiaveNome = (nome) => String(nome ?? '').replace(/ø/g, 'o').replace(/Ø/g, 'O').normalize('NFKD')
  .replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).sort().join('-');

const fileRitratto = (p) => (p ? FOTO[chiaveNome(`${p.cognome || ''} ${p.nome || ''}`)] : null);

export function fotoGiocatore(p) {
  if (!p) return null;
  const f = fileRitratto(p);
  if (f) return BASE + f;
  return p.foto_url || null;
}

// didascalia della foto secondo la fonte; vuota per una foto caricata dallo staff
export function creditFoto(p) {
  const f = fileRitratto(p);
  if (!f) return '';
  return CREDIT[FONTI[f] || 'footylogos'] || CREDIT_FOTO;
}
