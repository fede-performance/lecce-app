// PALESTRA: programma attivo e programmi precedenti, con ogni esercizio completo.
// Le fonti vere (forza.json e foglio «Schede palestra») restano distinte: qui si legge solo
// ProgrammaPalestra, che porta con sé la sua fonte. Nella Fase A solo dati dimostrativi.
import { t, tl } from '../core/i18n.js';
import { esc, oggiIso, dataBreve, dataCompleta } from '../core/format.js';
import { riquadro, vuoto, avvisoDemo } from '../ui/componenti.js';
import { ICONE, FIGURA_ESERCIZIO } from '../ui/icone.js';

function esercizio(x, i, aperto) {
  const voce = (k, v) => `<div><dt>${esc(t(k))}</dt><dd>${esc(tl(v)) || '—'}</dd></div>`;
  const video = x.video_url
    ? `<a class="btn btn-secondario" href="${esc(x.video_url)}" target="_blank" rel="noopener">${ICONE.play}${esc(t('pal_video'))}</a>`
    : `<button type="button" class="btn btn-secondario" disabled>${ICONE.play}${esc(t('pal_video_assente'))}</button>`;
  return `<details class="esercizio" ${aperto ? 'open' : ''}>
    <summary><span class="es-num">${i + 1}</span><span class="es-nome">${esc(x.nome)}</span><span class="es-sintesi">${x.serie} × ${esc(tl(x.ripetizioni))}</span></summary>
    <div class="es-corpo">
      <figure class="es-figura">${x.immagine_url ? `<img src="${esc(x.immagine_url)}" alt="${esc(x.nome)}">` : FIGURA_ESERCIZIO}<figcaption>${esc(t('pal_immagine'))}</figcaption></figure>
      <div class="es-dati">
        <dl class="es-griglia">${voce('pal_serie', String(x.serie))}${voce('pal_ripetizioni', x.ripetizioni)}${voce('pal_carico', x.carico)}${voce('pal_intensita', x.intensita)}${voce('pal_recupero', x.recupero)}</dl>
        <h4>${esc(t('pal_tecnica'))}</h4><p>${esc(tl(x.tecnica))}</p>
        ${tl(x.nota_staff) ? `<p class="nota-staff"><b>${esc(t('pal_nota_staff'))}</b>${esc(tl(x.nota_staff))}</p>` : ''}
        ${video}
      </div>
    </div>
  </details>`;
}

function programmaCompleto(p, attivo) {
  return `<section class="riquadro programma ${attivo ? 'attivo' : ''}">
    <header class="programma-testa">
      <span class="etichetta-programma">${esc(t(attivo ? 'pal_attivo' : 'pal_precedenti'))}</span>
      <h2>${esc(tl(p.titolo))}</h2>
      <p>${esc(attivo ? t('pal_valido', { dal: dataBreve(p.dal), al: dataBreve(p.al) }) : t('pal_scaduto', { al: dataCompleta(p.al) }))}</p>
      <dl class="programma-info"><div><dt>${esc(t('pal_obiettivo'))}</dt><dd>${esc(tl(p.obiettivo))}</dd></div><div><dt>${esc(t('pal_giorni'))}</dt><dd>${esc(tl(p.giorni))}</dd></div></dl>
    </header>
    ${p.esercizi.map((x, i) => esercizio(x, i, attivo && i === 0)).join('')}
    ${tl(p.nota_staff) ? `<p class="nota-staff generale"><b>${esc(t('pal_nota_staff'))}</b>${esc(tl(p.nota_staff))}</p>` : ''}
  </section>`;
}

export default {
  titolo: 'n_palestra',
  async disegna({ rotta, servizio }) {
    const oggi = oggiIso();
    const programmi = (await servizio.programmiPalestra()).sort((a, b) => b.dal.localeCompare(a.dal));
    const attivo = programmi.find(p => p.dal <= oggi && p.al >= oggi);
    const precedenti = programmi.filter(p => p.al < oggi);
    const scelto = rotta.parti[0] && programmi.find(p => p.id === rotta.parti[0]);

    if (scelto) {
      return `<div class="testa-sezione"><a class="indietro" href="#/palestra">${ICONE.sinistra}${esc(t('pal_torna'))}</a></div>
        ${programmaCompleto(scelto, scelto === attivo)}`;
    }
    return `<div class="testa-sezione"><h1>${esc(t('pal_titolo'))}</h1></div>
      <div class="palestra">
        ${attivo ? programmaCompleto(attivo, true) : riquadro({ titolo: t('pal_attivo'), corpo: vuoto(t('pal_nessun_attivo')) })}
        ${riquadro({ titolo: t('pal_precedenti'), corpo: precedenti.length ? `<ul class="lista-programmi">${precedenti.map(p => `<li><a href="#/palestra/${esc(p.id)}">
          <span><b>${esc(tl(p.titolo))}</b><small>${esc(intervalloLungo(p))} · ${esc(t('pal_esercizi_n', { n: p.esercizi.length }))}</small></span>${ICONE.destra}</a></li>`).join('')}</ul>` : vuoto(t('nessun_dato')) })}
      </div>
      ${avvisoDemo(t('demo_striscia'))}`;
  },
};
const intervalloLungo = (p) => `${dataBreve(p.dal)} – ${dataCompleta(p.al)}`;
