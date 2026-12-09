// BODY MAP INTERATTIVA (SVG) · bodymap-2.0.
// Uso per l'atleta, in due tocchi:
//   1. sulla figura intera tocca la parte del corpo → la figura si ingrandisce su quella parte;
//   2. tocca la zona precisa → viene evidenziata e compare «Zona selezionata: … · destra».
// Può aggiungere altre zone (anche nell'altra vista) e toglierle dalle etichette con ×.
// L'atleta vede solo nomi semplici; codice, nome anatomico e categoria storica li registra il sistema.
// In alternativa alla figura: elenco per categorie (stessi codici della figura).
// Modalità staff: sola lettura, aree colorate in base al numero di segnalazioni, nomi anatomici.
import { t, tl } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { FORME, ZONE, CATEGORIE, SEGMENTI, SAGOMA_PATH, ZOOM_INTERO, zona, boxSegmento, lineeVista, sceltaZona, nomeAnatomico, vistePer } from './bodymap-dati.js';

const LATO_TESTO = { SX: 'bm_lato_sx', DX: 'bm_lato_dx', C: 'bm_lato_c' };
let progressivo = 0;

// Nome di una zona scelta: semplice per l'atleta, anatomico per lo staff.
export function nomeZona(z, staff = false) {
  const zz = zona(z.codice);
  if (!zz) return z.codice_completo || z.codice;
  const nome = staff ? nomeAnatomico(zz, document.documentElement.lang === 'en' ? 'en' : 'it') : tl(zz.atleta);
  return z.lato === 'C' ? nome : `${nome} · ${t(LATO_TESTO[z.lato])}`;
}

function svgVista(vista, chiaviScelte, idUnico, box, staff, zoomAttivo) {
  const forme = FORME.filter(f => f.vista === vista);
  const linee = lineeVista(vista);
  const clip = `bm-clip-${idUnico}`;
  const conteggi = staff?.conteggi || null;
  const massimo = conteggi ? Math.max(1, ...Object.values(conteggi)) : 1;
  const forma = (f) => {
    const zz = zona(f.codice);
    const nome = `${staff ? nomeAnatomico(zz) : tl(zz.atleta)}${f.lato !== 'C' ? ' · ' + t(LATO_TESTO[f.lato]) : ''}`;
    if (conteggi) {
      const n = conteggi[f.chiave] || 0;
      return `<path class="bm-area bm-conteggio" d="${f.path}" data-forma="${f.id}" data-seg="${zz.seg}" style="--quota:${n / massimo}"><title>${esc(nome)}: ${n}</title></path>`;
    }
    const sel = chiaviScelte.has(f.chiave);
    // sulla figura intera le zone non sono «caselle»: il tocco ingrandisce (la tastiera usa l'elenco)
    const attr = zoomAttivo ? `role="checkbox" tabindex="0" aria-checked="${sel}" aria-label="${esc(nome)}"` : 'aria-hidden="true"';
    return `<path class="bm-area${sel ? ' sel' : ''}" d="${f.path}" data-forma="${f.id}" data-seg="${zz.seg}" ${attr}><title>${esc(nome)}</title></path>`;
  };
  return `<svg class="bm-svg" viewBox="${box.join(' ')}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="${esc(t(vista === 'anteriore' ? 'bm_vista_ant' : 'bm_vista_post'))}">
    <defs>
      <clipPath id="${clip}"><path d="${SAGOMA_PATH}"/></clipPath>
      <linearGradient id="bm-luce-${idUnico}" x1="0" y1="0" x2="1" y2="0.25"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0A1A33" stop-opacity=".10"/></linearGradient>
    </defs>
    <path class="bm-ombra" d="${SAGOMA_PATH}" transform="translate(1.5 2)"/>
    <g clip-path="url(#${clip})">${forme.map(forma).join('')}<rect class="bm-luce" x="0" y="0" width="200" height="480" fill="url(#bm-luce-${idUnico})"/></g>
    <g class="bm-linee" aria-hidden="true">${linee.paths.map(d => `<path d="${d}"/>`).join('')}${linee.cerchi.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`).join('')}</g>
    <path class="bm-contorno" d="${SAGOMA_PATH}" aria-hidden="true"/>
  </svg>`;
}

// Lati scritti sopra la figura: nella vista anteriore il DX del giocatore è a SINISTRA dello schermo.
function lati(vista) {
  const [sin, des] = vista === 'anteriore' ? ['DX', 'SX'] : ['SX', 'DX'];
  return `<span class="bm-lato bm-lato-sin" aria-hidden="true"><b>${sin}</b>${esc(t(LATO_TESTO[sin]))}</span>
          <span class="bm-lato bm-lato-des" aria-hidden="true"><b>${des}</b>${esc(t(LATO_TESTO[des]))}</span>`;
}

/**
 * Crea la Body Map dentro `contenitore`.
 * @param {HTMLElement} contenitore
 * @param {{ zone?: Array, alCambio?: (zone:Array)=>void, staff?: {conteggi: Object<string,number>} }} opzioni
 *   zone: elenco iniziale (righe di sceltaZona); staff: sola lettura con i conteggi per «codice.lato»
 */
export function creaBodyMap(contenitore, { zone = [], alCambio = () => {}, staff = null } = {}) {
  const id = ++progressivo;
  const st = { vista: 'anteriore', zoom: null, modo: 'mappa', zone: zone.slice(), lente: '', categoria: null };
  const box = { attuale: ZOOM_INTERO.slice() };
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const chiavi = () => new Set(st.zone.map(z => z.codice_completo));
  const cambia = () => { alCambio(st.zone.slice()); };
  const boxAttuale = () => (st.zoom ? boxSegmento(st.zoom.seg, st.zoom.lato, st.vista) : ZOOM_INTERO.slice());

  function alterna(codice, lato, fonte, vista) {
    const chiave = `${codice}.${zona(codice).centrale ? 'C' : lato}`;
    const i = st.zone.findIndex(z => z.codice_completo === chiave);
    if (i >= 0) { const [via] = st.zone.splice(i, 1); st.lente = t('bm_tolta', { zona: nomeZona(via, !!staff) }); }
    else { const nuova = sceltaZona(codice, lato, fonte, vista); st.zone.push(nuova); st.lente = t('bm_selezionata', { zona: nomeZona(nuova, !!staff) }); }
  }

  function disegna() {
    const on = (a, b) => `aria-pressed="${a === b}"`;
    const scelte = st.zone.length
      ? `<ul class="bm-scelte">${st.zone.map(z => `<li><span>${esc(nomeZona(z, !!staff))}</span>
          <button type="button" class="bm-togli" data-togli="${esc(z.codice_completo)}" aria-label="${esc(t('bm_togli', { zona: nomeZona(z, !!staff) }))}">×</button></li>`).join('')}</ul>
         <button type="button" class="link bm-cancella" data-cancella>${esc(t('bm_cancella_tutte'))}</button>`
      : `<p class="bm-vuoto">${esc(t('bm_nessuna'))}</p>`;
    const titoloZoom = st.zoom ? `${tl(SEGMENTI[st.zoom.seg].nome)}${st.zoom.lato !== 'C' && !SEGMENTI[st.zoom.seg].centrale ? ' · ' + t(LATO_TESTO[st.zoom.lato]) : ''}` : '';

    const elenco = () => `<div class="bm-elenco">${CATEGORIE.map(c => {
      const aperta = st.categoria === c.id;
      const voci = ZONE.filter(zz => zz.cat === c.id);
      const n = st.zone.filter(z => zona(z.codice).cat === c.id).length;
      return `<section class="bm-cat${aperta ? ' aperta' : ''}">
        <button type="button" class="bm-cat-testa" data-categoria="${c.id}" aria-expanded="${aperta}"><span>${esc(tl(c.nome))}</span>${n ? `<b class="bm-cat-n">${n}</b>` : ''}<i aria-hidden="true"></i></button>
        ${aperta ? `<ul>${voci.map(zz => `<li class="bm-riga"><span class="bm-riga-nome">${esc(staff ? nomeAnatomico(zz) : tl(zz.atleta))}</span><span class="bm-riga-lati">${(zz.centrale ? ['C'] : ['DX', 'SX']).map(l =>
          `<button type="button" class="bm-chip-lato" data-elenco="${zz.codice}" data-lato="${l}" aria-pressed="${chiavi().has(`${zz.codice}.${l}`)}" aria-label="${esc(tl(zz.atleta) + (l === 'C' ? '' : ' · ' + t(LATO_TESTO[l])))}">${l === 'C' ? esc(t('bm_seleziona')) : l}</button>`).join('')}</span></li>`).join('')}</ul>` : ''}
      </section>`;
    }).join('')}</div>`;

    contenitore.innerHTML = `<div class="bm${staff ? ' bm-staff' : ''}">
      <div class="bm-comandi">
        <div class="selettore" role="group" aria-label="${esc(t('bm_vista'))}">
          <button type="button" data-vista="anteriore" ${on(st.vista, 'anteriore')}>${esc(t('bm_davanti'))}</button>
          <button type="button" data-vista="posteriore" ${on(st.vista, 'posteriore')}>${esc(t('bm_dietro'))}</button>
        </div>
        ${staff ? '' : `<div class="selettore" role="group" aria-label="${esc(t('bm_modo'))}">
          <button type="button" data-modo="mappa" ${on(st.modo, 'mappa')}>${esc(t('bm_mappa'))}</button>
          <button type="button" data-modo="elenco" ${on(st.modo, 'elenco')}>${esc(t('bm_elenco'))}</button>
        </div>`}
      </div>
      ${st.modo === 'mappa' || staff ? `
      <div class="bm-quadro">
        <div class="bm-barra">${st.zoom
          ? `<button type="button" class="bm-indietro" data-intero>${esc(t('bm_corpo_intero'))}</button><b class="bm-zoom-titolo">${esc(titoloZoom)}</b>`
          : `<p class="bm-guida">${esc(t(staff ? 'bm_guida_staff' : 'bm_guida_intero'))}</p>`}</div>
        <div class="bm-tela" data-zoom="${st.zoom ? 'si' : 'no'}">${lati(st.vista)}${svgVista(st.vista, chiavi(), id, box.attuale, staff, !!st.zoom)}</div>
        <p class="bm-guida bm-guida-lati">${esc(t((st.vista === 'anteriore' ? 'bm_guida_ant' : 'bm_guida_post') + (staff ? '_staff' : '')))}</p>
        ${staff ? '' : `<p class="bm-lente" aria-live="polite">${esc(st.lente || t(st.zoom ? 'bm_tocca_zona' : 'bm_tocca_parte'))}</p>`}
      </div>` : elenco()}
      ${staff ? '' : `<div class="bm-riepilogo"><h3>${esc(t('bm_scelte_titolo', { n: st.zone.length }))}</h3>${scelte}</div>`}
    </div>`;
  }

  let animazione = 0;                             // una sola animazione alla volta
  function animaVerso(verso) {
    const da = box.attuale.slice();
    const svg = contenitore.querySelector('.bm-svg');
    const mia = ++animazione;
    if (ridotto || !svg) { box.attuale = verso.slice(); return disegna(); }
    const inizio = performance.now(), durata = 280;
    const passo = (ora) => {
      if (mia !== animazione) return;              // superata da un altro tocco
      const k = Math.max(0, Math.min(1, (ora - inizio) / durata)), e = 1 - Math.pow(1 - k, 3);
      box.attuale = da.map((v, i) => v + (verso[i] - v) * e);
      contenitore.querySelector('.bm-svg')?.setAttribute('viewBox', box.attuale.map(v => v.toFixed(2)).join(' '));   // anche se nel frattempo è stata ridisegnata
      if (k < 1) requestAnimationFrame(passo); else { box.attuale = verso.slice(); disegna(); }
    };
    requestAnimationFrame(passo);
  }

  function ingrandisci(seg, lato) {
    st.zoom = { seg, lato: SEGMENTI[seg].centrale ? 'C' : lato };
    st.lente = '';
    disegna();                                    // le zone diventano caselle selezionabili
    animaVerso(boxAttuale());
  }

  function toccaForma(idForma) {
    const f = FORME.find(x => x.id === idForma);
    if (!f) return;
    if (!st.zoom) return ingrandisci(zona(f.codice).seg, f.lato);
    if (staff) return;
    alterna(f.codice, f.lato, 'mappa', f.vista);
    disegna(); cambia();
    contenitore.querySelector(`[data-forma="${CSS.escape(idForma)}"]`)?.focus({ preventScroll: true });
  }

  contenitore.addEventListener('click', (e) => {
    const p = e.target.closest('[data-forma]');
    if (p) return toccaForma(p.dataset.forma);
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.vista) {
      animazione++; st.vista = b.dataset.vista; st.lente = '';
      box.attuale = boxAttuale();                 // stesso segmento e stesso lato nell'altra vista
      return disegna();
    }
    if (b.dataset.modo) { st.modo = b.dataset.modo; return disegna(); }
    if (b.hasAttribute('data-intero')) { st.zoom = null; st.lente = ''; disegna(); return animaVerso(ZOOM_INTERO); }
    if (b.dataset.categoria) { st.categoria = st.categoria === b.dataset.categoria ? null : b.dataset.categoria; return disegna(); }
    if (b.dataset.togli) { const via = st.zone.find(z => z.codice_completo === b.dataset.togli); st.zone = st.zone.filter(z => z !== via); st.lente = via ? t('bm_tolta', { zona: nomeZona(via, !!staff) }) : ''; disegna(); return cambia(); }
    if (b.hasAttribute('data-cancella')) { st.zone = []; st.lente = ''; disegna(); return cambia(); }
    if (b.dataset.elenco) {
      const { elenco: cod, lato } = b.dataset;
      alterna(cod, lato, 'elenco', null);
      disegna(); cambia();
      contenitore.querySelector(`[data-elenco="${cod}"][data-lato="${lato}"]`)?.focus({ preventScroll: true });
    }
  });
  contenitore.addEventListener('keydown', (e) => {
    const p = e.target.closest('[data-forma][role="checkbox"]');
    if (p && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); toccaForma(p.dataset.forma); }
  });
  // sulla figura intera: il passaggio del mouse evidenzia tutta la parte che verrà ingrandita
  contenitore.addEventListener('pointerover', (e) => {
    if (st.zoom) return;
    const p = e.target.closest('[data-forma]');
    contenitore.querySelectorAll('.bm-seg-su').forEach(x => x.classList.remove('bm-seg-su'));
    if (!p) return;
    const f = FORME.find(x => x.id === p.dataset.forma);
    const seg = zona(f.codice).seg, centrale = SEGMENTI[seg].centrale;
    FORME.filter(x => x.vista === f.vista && zona(x.codice).seg === seg && (centrale || x.lato === f.lato || x.lato === 'C'))
      .forEach(x => contenitore.querySelector(`[data-forma="${CSS.escape(x.id)}"]`)?.classList.add('bm-seg-su'));
  });

  disegna();
  return {
    zone: () => st.zone.slice(),
    imposta(z) { st.zone = z.slice(); disegna(); },
    vista(v) { animazione++; st.vista = v; box.attuale = boxAttuale(); disegna(); },
    // per le prove: ingrandimento immediato su un segmento (senza animazione)
    ingrandisci(seg, lato) { animazione++; st.zoom = { seg, lato: SEGMENTI[seg].centrale ? 'C' : lato }; box.attuale = boxAttuale(); disegna(); },
    intero() { animazione++; st.zoom = null; box.attuale = ZOOM_INTERO.slice(); disegna(); },
    modo(m) { st.modo = m; disegna(); },
    categoria(c) { st.categoria = c; disegna(); },
    stato: () => ({ vista: st.vista, zoom: st.zoom && { ...st.zoom }, box: box.attuale.slice() }),
  };
}

export { vistePer };
