// Guscio dell'app: barra in alto, menu delle 5 sezioni, area del contenuto.
// Nessun menu dello staff: l'atleta vede solo le sue 5 sezioni e il suo profilo.
import { t, lingua, impostaLingua, LINGUE_DISPONIBILI, bandiera } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { store } from '../core/store.js';
import { ICONE } from './icone.js';
import { eDemo } from '../data/servizio.js';
import { eProvaLocale } from '../data/real/servizio-reale.js';

// Bollino e striscia: DEMO (dati inventati sul telefono) oppure PROVA LOCALE (API di prova sul PC, dati fittizi).
// Con l'API vera (dopo il rilascio) non compare nessuna striscia.
function bollino() {
  if (eDemo()) return { b: t('demo_bollino'), s: t('demo_striscia') };
  if (eProvaLocale()) return { b: t('reale_bollino'), s: t('reale_striscia') };
  return null;
}

export const SEZIONI = [
  { id: 'oggi', icona: 'oggi', testo: 'n_oggi' },
  { id: 'programma', icona: 'programma', testo: 'n_programma' },
  { id: 'palestra', icona: 'palestra', testo: 'n_palestra' },
  { id: 'avvisi', icona: 'avvisi', testo: 'n_avvisi' },
  { id: 'id', icona: 'id', testo: 'n_id' },
];

export function disegnaGuscio(radice, { iniziali, foto }) {
  const l = lingua();
  const bl = bollino();
  const nonLetti = store.get('nonLetti');
  radice.innerHTML = `
  <a class="salta" href="#contenuto">${esc(t('salta_contenuto'))}</a>
  <div class="app">
    <nav class="nav" aria-label="${esc(t('menu_principale'))}">
      <div class="marchio-nav">
        <img class="marchio-simbolo" src="assets/oep-simbolo.png" alt="" width="40" height="37">
        <img class="marchio-esteso" src="assets/oasis-marchio.png" alt="OASIS Elite Performance" width="568" height="120">
        <small>${esc(t('app_sotto'))}</small>
      </div>
      ${SEZIONI.map(s => `<a href="#/${s.id}" data-sezione="${s.id}">${ICONE[s.icona]}<span>${esc(t(s.testo))}</span>${s.id === 'avvisi' && nonLetti ? `<span class="punto" aria-hidden="true"></span><span class="sr-only">${esc(nonLetti === 1 ? t('avviso_da_leggere') : t('avvisi_da_leggere', { n: nonLetti }))}</span>` : ''}</a>`).join('')}
    </nav>
    <div class="colonna">
      <header class="top">
        <img class="simbolo" src="assets/oep-simbolo.png" alt="" width="34" height="32">
        <div class="nome-app">OASIS<small>${esc(t('app_sotto'))}</small></div>
        <span class="spazio"></span>
        ${bl ? `<span class="demo-bollino" title="${esc(bl.s)}">${esc(bl.b)}</span>` : ''}
        <div class="lingue" role="group" aria-label="${esc(t('cambia_lingua'))}">
          ${LINGUE_DISPONIBILI.map(x => `<button type="button" data-lingua="${x}" aria-pressed="${x === l}" lang="${x}" title="${esc(t('lingua_' + x))}" aria-label="${esc(t('lingua_' + x))}">${bandiera(x)}</button>`).join('')}
        </div>
        <a class="avatar" href="#/profilo" aria-label="${esc(t('profilo'))}" title="${esc(t('profilo'))}">${foto ? `<img src="${esc(foto)}" alt="">` : esc(iniziali)}</a>
      </header>
      <main id="contenuto" class="principale" tabindex="-1">
        ${bl ? `<p class="striscia-demo"><b>${esc(bl.b)}</b>${esc(bl.s)}</p>` : ''}
        <div id="pagina"></div>
      </main>
    </div>
  </div>`;
  radice.querySelector('.lingue').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lingua]'); if (b) impostaLingua(b.dataset.lingua);
  });
}

export function segnaSezione(radice, sezione) {
  radice.querySelectorAll('.nav a').forEach(a => {
    if (a.dataset.sezione === sezione) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
