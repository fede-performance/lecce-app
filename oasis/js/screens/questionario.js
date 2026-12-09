// QUESTIONARI · pezzi comuni a Morning Wellness (morning.js) ed RPE (rpe.js).
// Fino alla Fase A qui c'era un questionario dimostrativo a passi; dal 08/12/2026 i due questionari
// sono ricostruiti sulle schermate di riferimento e sulla vecchia pagina Wellness & RPE.
import { t } from '../core/i18n.js';
import { esc, dataMedia, oggiIso } from '../core/format.js';
import { ICONE } from '../ui/icone.js';

// Intestazione con lo stemma U.S. Lecce (file del club, mai deformato né ricolorato).
export function testata(titolo, sotto = dataMedia(oggiIso())) {
  return `<header class="q-testa">
    <img class="q-stemma" src="assets/stemma-lecce.png" alt="U.S. Lecce" width="48" height="60">
    <div class="q-testa-testo"><p class="q-club">U.S. LECCE</p><h1>${esc(titolo)}</h1><p class="q-data">${esc(sotto)}</p></div>
  </header>`;
}

export const indietro = () => `<div class="testa-sezione"><a class="indietro" href="#/oggi">${ICONE.sinistra}${esc(t('torna_oggi'))}</a></div>`;

// Schermata di conferma dopo l'invio (all'atleta: esito, readiness per il Morning, messaggio di chiusura).
export function conferma({ titolo, valoreEtichetta, valore, unita = '', messaggio }) {
  return `<section class="riquadro fatto-ok" role="status" aria-live="polite">
    <span class="fatto-icona" aria-hidden="true">${ICONE.spunta}</span>
    <h1>${esc(titolo)}</h1>
    ${valore !== undefined && valore !== null ? `<p class="readiness centrata"><span class="readiness-etichetta">${esc(valoreEtichetta)}</span><span class="readiness-valore">${esc(valore)}<small>${esc(unita)}</small></span></p>` : ''}
    <p class="fatto-messaggio">${esc(messaggio)}</p>
    <a class="btn btn-primario largo" href="#/oggi">${esc(t('torna_oggi'))}</a>
  </section>`;
}
