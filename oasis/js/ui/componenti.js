// Pezzi d'interfaccia riutilizzabili: restituiscono HTML già "pulito" (testi passati da esc()).
import { t } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { ICONE } from './icone.js';
import { eDemo } from '../data/servizio.js';

// Etichetta di stato: SOLO qui si usano verde / giallo / rosso. Sempre con icona o testo, mai solo colore.
export function stato(tipo) {
  const testi = { fatto: 'stato_fatto', da_fare: 'stato_da_fare', ritardo: 'stato_in_ritardo', dopo: 'stato_piu_tardi', no: 'stato_non_previsto' };
  const segni = { fatto: '✓', da_fare: '●', ritardo: '!', dopo: '…', no: '–' };
  return `<span class="stato stato-${tipo}"><span aria-hidden="true">${segni[tipo]}</span>${esc(t(testi[tipo]))}</span>`;
}

// Gruppo di pulsanti "uno solo attivo" (viste, periodi, filtri).
export function selettore(nome, voci, attiva, etichetta) {
  return `<div class="selettore" role="group" aria-label="${esc(etichetta || '')}">${voci.map(([valore, testo, extra = '']) =>
    `<button type="button" data-${nome}="${esc(valore)}" aria-pressed="${valore === attiva}">${esc(testo)}${extra}</button>`).join('')}</div>`;
}

export function riquadro({ titolo = '', classe = '', corpo = '', azione = '', id = '' }) {
  return `<section class="riquadro ${classe}" ${id ? `id="${id}"` : ''}>${titolo ? `<header class="riquadro-testa"><h2>${esc(titolo)}</h2>${azione}</header>` : ''}${corpo}</section>`;
}

// Numero grande con unità piccola: per KPI e indicatori.
export function indicatore(etichetta, valore, unita = '', sotto = '', tono = '') {
  return `<div class="indicatore ${tono}"><span class="ind-etichetta">${esc(etichetta)}</span><span class="ind-valore">${valore}<small>${esc(unita)}</small></span>${sotto ? `<span class="ind-sotto">${sotto}</span>` : ''}</div>`;
}

export function vuoto(testo, azione = '') {
  return `<div class="vuoto"><p>${esc(testo)}</p>${azione}</div>`;
}

export function caricamento() {
  return `<div class="caricamento" role="status" aria-live="polite"><span class="rotella" aria-hidden="true"></span>${esc(t('caricamento'))}</div>`;
}

export function errore(e) {
  const nonCollegato = e && e.codice === 'NON_COLLEGATO';
  return `<div class="errore-blocco" role="alert"><h2>${esc(t('errore_titolo'))}</h2>
    <p>${esc(nonCollegato ? t('errore_non_collegato') : t('errore_testo'))}</p>
    <div class="azioni"><button type="button" class="btn btn-primario" data-azione="riprova">${esc(t('riprova'))}</button>
    <a class="btn btn-secondario" href="#/oggi">${esc(t('torna_oggi'))}</a></div></div>`;
}

export function avvisoDemo(testo) {
  if (!eDemo()) return '';   // con i dati reali le note della demo non compaiono
  return `<p class="nota-demo"><span class="bollino-mini">${esc(t('demo_bollino'))}</span>${esc(testo)}</p>`;
}

export function pulsanteIcona(icona, etichetta, attributi = '') {
  return `<button type="button" class="btn-icona" aria-label="${esc(etichetta)}" title="${esc(etichetta)}" ${attributi}>${ICONE[icona]}</button>`;
}

// Finestra di dettaglio: <dialog> nativo (Esc chiude, il focus resta dentro).
// Sul telefono sale dal basso, su tablet e computer è centrata.
export function apriFoglio(html, { alChiudere } = {}) {
  const d = document.createElement('dialog');
  d.className = 'foglio';
  d.innerHTML = `<div class="foglio-dentro"><div class="foglio-maniglia" aria-hidden="true"></div>
    <button type="button" class="btn-icona foglio-chiudi" data-chiudi aria-label="${esc(t('chiudi'))}">${ICONE.chiudi}</button>${html}</div>`;
  document.body.appendChild(d);
  // la chiusura si gestisce subito (il browser può ritardare l'evento «close») e una sola volta
  let chiuso = false;
  const fine = () => { if (chiuso) return; chiuso = true; if (d.open) d.close(); d.remove(); alChiudere && alChiudere(); };
  const chiudi = fine;
  d.addEventListener('click', (ev) => { if (ev.target === d || ev.target.closest('[data-chiudi]')) chiudi(); });
  d.addEventListener('cancel', (ev) => { ev.preventDefault(); fine(); });
  d.addEventListener('close', fine);
  d.showModal();
  return { finestra: d, chiudi };
}
