// Sceglie da dove arrivano i dati: demo (inventati) o reale (scheletro senza rete).
// Lo schermo chiama sempre servizio().metodo(): non sa e non deve sapere quale dei due c'è dietro.
import { CONFIG } from '../config.js';
import { METODI_SERVIZIO } from './contratti.js';
import { creaServizioDemo } from './demo/servizio-demo.js';
import { creaServizioReale } from './real/servizio-reale.js';

let attivo = null;
let modalita = CONFIG.modalita;

export function scegliModalita(m) {
  // Solo per le prove: ?dati=reale mostra come si comporta l'app quando i dati veri non rispondono.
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
