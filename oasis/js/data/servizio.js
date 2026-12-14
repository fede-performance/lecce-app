// Sceglie da dove arrivano i dati: demo (inventati) o reale (scheletro senza rete).
// Lo schermo chiama sempre servizio().metodo(): non sa e non deve sapere quale dei due c'è dietro.
import { CONFIG } from '../config.js';
import { METODI_SERVIZIO } from './contratti.js';
import { creaServizioDemo } from './demo/servizio-demo.js';
import { creaServizioReale } from './real/servizio-reale.js';

// Sul PC (127.0.0.1 / localhost) si parte dalla DEMO e si può scegliere con ?dati=; sul sito pubblicato si usano
// SOLO i dati reali e il parametro è ignorato (14/12/2026: nessuna demo in produzione).
const SUL_PC = typeof location !== 'undefined' && ['127.0.0.1', 'localhost'].includes(location.hostname);
let attivo = null;
let modalita = SUL_PC ? 'demo' : CONFIG.modalita;

export function scegliModalita(m) {
  if (!SUL_PC) return;
  if (m === 'reale' || m === 'demo') { modalita = m; attivo = null; }
}
export const modalitaAttiva = () => modalita;
export const eDemo = () => modalita === 'demo';

export function servizio() {
  if (!attivo) {
    attivo = modalita === 'reale' ? creaServizioReale() : creaServizioDemo();
    const mancanti = METODI_SERVIZIO.filter(m => typeof attivo[m] !== 'function');
    if (mancanti.length) throw new Error('Servizio dati incompleto: ' + mancanti.join(', '));
  }
  return attivo;
}
