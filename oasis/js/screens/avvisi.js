// AVVISI: generali e individuali, priorità, pubblicazione, scadenza, letto / da leggere, dettaglio.
// (30/12/2026) Riquadro «Notifiche»: con i dati reali il telefono si iscrive alle notifiche OASIS (Web Push standard,
// nessun servizio di terzi). Nella demo resta la nota: la demo non invia nulla.
import { t, tl } from '../core/i18n.js';
import { esc, oggiIso, dataBreve, dataLunga } from '../core/format.js';
import { selettore, vuoto, apriFoglio, avvisoDemo, riquadro } from '../ui/componenti.js';
import { vai } from '../core/router.js';
import { eDemo } from '../data/servizio.js';
import { ambiente, statoDiBase, iscrizioneAttuale, iscrivi, disiscrivi, datiIscrizione } from '../core/notifiche.js';
import { statoNotifiche, iscriviNotifiche, disiscriviNotifiche, provaNotifiche } from '../data/real/servizio-reale.js';

const MESSAGGIO_BASE = { ios_home: 'not_ios_home', non_supportate: 'not_non_supportate', bloccate: 'not_bloccate' };
const riquadroNotifiche = () => riquadro({ titolo: t('not_titolo'), id: 'riquadro-notifiche', corpo: `
    <p data-not-testo aria-live="polite">${esc(t('caricamento'))}</p>
    <div class="azioni" data-not-azioni></div>
    <p class="piccolo esito-modulo" data-not-esito role="status"></p>` });
const bottone = (azione, testo, primario) => `<button type="button" class="btn ${primario ? 'btn-primario' : 'btn-secondario'}" data-not="${azione}">${esc(t(testo))}</button>`;

// Stato del riquadro: prima cosa offre il telefono, poi il server, poi l'iscrizione di QUESTO telefono.
async function mostraNotifiche(box) {
  const testo = box.querySelector('[data-not-testo]'), azioni = box.querySelector('[data-not-azioni]'), esito = box.querySelector('[data-not-esito]');
  const scrivi = (chiave, bottoni = '') => { testo.textContent = t(chiave); azioni.innerHTML = bottoni; };
  const errore = (chiave) => { esito.dataset.tipo = 'errore'; esito.textContent = t(chiave); };
  const base = statoDiBase(ambiente());
  if (base !== 'pronte') return scrivi(MESSAGGIO_BASE[base]);
  let server, sub = null;
  try { server = await statoNotifiche(); } catch { return scrivi('not_errore'); }
  if (!server.disponibili) return scrivi('not_non_disponibili');
  try { sub = await iscrizioneAttuale(); } catch { return scrivi('not_non_supportate'); }
  const attive = !!sub && Notification.permission === 'granted';
  // il server riceve di nuovo l'iscrizione: se l'aveva chiusa (telefono ricollegato, servizio push cambiato) si riallinea
  if (attive) { try { await iscriviNotifiche(datiIscrizione(sub)); } catch { /* resta com'era */ } }
  scrivi(attive ? 'not_attive' : 'not_spente', attive ? bottone('prova', 'not_prova') + bottone('disattiva', 'not_disattiva') : bottone('attiva', 'not_attiva', true));
  box.onclick = async (e) => {
    const b = e.target.closest('[data-not]');
    if (!b || b.disabled) return;
    b.disabled = true; esito.textContent = ''; delete esito.dataset.tipo;
    try {
      if (b.dataset.not === 'attiva') { await iscriviNotifiche(await iscrivi(server.chiave_pubblica)); return mostraNotifiche(box); }
      if (b.dataset.not === 'disattiva') { const ep = await disiscrivi(); if (ep) await disiscriviNotifiche(ep); return mostraNotifiche(box); }
      if (b.dataset.not === 'prova') { const r = await provaNotifiche(); esito.textContent = t(r.telefoni ? 'not_prova_ok' : 'not_prova_nessuno'); }
    } catch (err) {
      errore({ BLOCCATE: 'not_bloccate', RIFIUTATE: 'not_rifiutate', TROPPO_PRESTO: 'not_troppo_presto', NOTIFICHE_NON_CONFIGURATE: 'not_non_disponibili',
        NON_SUPPORTATE: 'not_non_supportate' }[err && err.codice] || 'not_errore');
    } finally { b.disabled = false; }
  };
}

const FILTRI = ['tutti', 'da_leggere', 'per_te', 'squadra', 'scaduti'];
const scaduto = (a, oggi) => a.scadenza && a.scadenza < oggi;
const quando = (a) => `${dataBreve(a.pubblicato.slice(0, 10))} ${a.pubblicato.slice(11, 16)}`;

function filtra(lista, f, oggi) {
  if (f === 'scaduti') return lista.filter(a => scaduto(a, oggi));
  const validi = lista.filter(a => !scaduto(a, oggi));
  return { tutti: validi, da_leggere: validi.filter(a => !a.letto), per_te: validi.filter(a => a.destinatari === 'individuale'),
    squadra: validi.filter(a => a.destinatari === 'squadra') }[f];
}

function voce(a, oggi) {
  return `<li><a class="avviso ${a.priorita === 'alta' ? 'alta' : ''} ${a.letto ? 'letto' : 'non-letto'} ${scaduto(a, oggi) ? 'scaduto' : ''}" href="#/avvisi/${esc(a.id)}">
    <span class="avviso-meta">
      ${a.priorita === 'alta' ? `<span class="etichetta-priorita">! ${esc(t('avv_priorita_alta'))}</span>` : ''}
      <span class="etichetta ${a.destinatari === 'individuale' ? 'per-te' : ''}">${esc(t(a.destinatari === 'individuale' ? 'avv_individuale' : 'avv_generale'))}</span>
      <span class="etichetta">${esc(t('cat_' + a.categoria))}</span>
      ${a.letto ? '' : `<span class="etichetta nuovo">${esc(t('avv_nuovo'))}</span>`}
    </span>
    <b>${esc(tl(a.titolo))}</b>
    <span class="avviso-anteprima">${esc(tl(a.testo))}</span>
    <small>${esc(quando(a))}${a.scadenza ? ' · ' + esc(t(scaduto(a, oggi) ? 'avv_scaduto' : 'avv_scade', { data: dataBreve(a.scadenza) })) : ''}</small>
  </a></li>`;
}

export default {
  titolo: 'n_avvisi',
  async disegna({ rotta, servizio }) {
    const oggi = oggiIso();
    const lista = (await servizio.avvisi()).sort((a, b) => b.pubblicato.localeCompare(a.pubblicato));
    const f = FILTRI.includes(rotta.parametri.filtro) ? rotta.parametri.filtro : 'tutti';
    const nonLetti = lista.filter(a => !a.letto && !scaduto(a, oggi)).length;
    const visibili = filtra(lista, f, oggi);
    const conta = (n) => n ? ` <span class="conta">${n}</span>` : '';
    return `<div class="testa-sezione"><h1>${esc(t('avv_titolo'))}</h1>
        ${nonLetti ? `<button type="button" class="btn btn-secondario piccolo" data-tutti-letti>${esc(t('avv_segna_tutti'))}</button>` : ''}</div>
      ${eDemo() ? '' : riquadroNotifiche()}
      ${selettore('filtro', [['tutti', t('avv_filtro_tutti')], ['da_leggere', t('avv_filtro_da_leggere'), conta(nonLetti)], ['per_te', t('avv_filtro_per_te')], ['squadra', t('avv_filtro_squadra')], ['scaduti', t('avv_filtro_scaduti')]], f, t('avv_titolo'))}
      <section class="riquadro">${visibili.length ? `<ul class="lista-avvisi">${visibili.map(a => voce(a, oggi)).join('')}</ul>` : vuoto(t('avv_nessuno'))}</section>
      ${avvisoDemo(t('avv_notifiche_nota'))}`;
  },
  async collega(pagina, { rotta, servizio, aggiornaNonLetti, ridisegna }) {
    const f = rotta.parametri.filtro;
    pagina.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-filtro]');
      if (b) return vai('avvisi', [], { filtro: b.dataset.filtro === 'tutti' ? '' : b.dataset.filtro });
      if (e.target.closest('[data-tutti-letti]')) { await servizio.segnaTuttiLetti(); await aggiornaNonLetti(); ridisegna(); }
    });
    const box = pagina.querySelector('#riquadro-notifiche');
    if (box) mostraNotifiche(box);
    // #/avvisi/<id>: apre il dettaglio e lo segna come letto
    const id = rotta.parti[0];
    if (!id) return;
    const a = (await servizio.avvisi()).find(x => x.id === id);
    if (!a) return vai('avvisi', [], { filtro: f }, { sostituisci: true });
    if (!a.letto) { await servizio.segnaAvviso(id, true); a.letto = true; }
    const oggi = oggiIso();
    const { finestra, chiudi } = apriFoglio(`
      <div class="avviso-meta">${a.priorita === 'alta' ? `<span class="etichetta-priorita">! ${esc(t('avv_priorita_alta'))}</span>` : ''}
        <span class="etichetta ${a.destinatari === 'individuale' ? 'per-te' : ''}">${esc(t(a.destinatari === 'individuale' ? 'avv_individuale' : 'avv_generale'))}</span>
        <span class="etichetta">${esc(t('cat_' + a.categoria))}</span></div>
      <h2 class="foglio-titolo">${esc(tl(a.titolo))}</h2>
      <p class="avviso-testo">${esc(tl(a.testo))}</p>
      <dl class="kv">
        <div class="kv-riga"><dt>${esc(t('avv_da'))}</dt><dd>${esc(tl(a.autore))}</dd></div>
        <div class="kv-riga"><dt>${esc(t('avv_pubblicato', { data: '' }).trim())}</dt><dd>${esc(dataLunga(a.pubblicato.slice(0, 10)))} · ${esc(a.pubblicato.slice(11, 16))}</dd></div>
        ${a.scadenza ? `<div class="kv-riga"><dt>${esc(t(scaduto(a, oggi) ? 'avv_scaduto' : 'avv_scade', { data: '' }).trim())}</dt><dd>${esc(dataLunga(a.scadenza))}</dd></div>` : ''}
      </dl>
      <div class="azioni"><button type="button" class="btn btn-secondario" data-non-letto>${esc(t('avv_segna_non_letto'))}</button>
      <button type="button" class="btn btn-primario" data-chiudi>${esc(t('chiudi'))}</button></div>`,
    { alChiudere: () => { aggiornaNonLetti(); vai('avvisi', [], { filtro: f }, { sostituisci: true }); } });
    finestra.querySelector('[data-non-letto]').addEventListener('click', async () => { await servizio.segnaAvviso(id, false); chiudi(); });
  },
};
