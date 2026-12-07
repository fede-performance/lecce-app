// OGGI: saluto, Morning, RPE, prossimo impegno, avvisi importanti, accesso rapido.
import { t, tl } from '../core/i18n.js';
import { esc, oggiIso, oraAdesso, dataLunga, giornoSett, dataBreve, piuGiorni } from '../core/format.js';
import { stato, riquadro, avvisoDemo } from '../ui/componenti.js';
import { ICONE } from '../ui/icone.js';
import { SEZIONI } from '../ui/guscio.js';
import { etichettaTipo } from './programma.js';

function statoMorning(m, ora) {
  if (!m.previsto) return 'no';
  if (m.compilato) return 'fatto';
  return ora > m.scadenza ? 'ritardo' : 'da_fare';
}
function statoRpe(r, ora) {
  if (!r.previsto) return 'no';
  if (r.compilato) return 'fatto';
  if (ora < r.apertura) return 'dopo';
  return ora > r.scadenza ? 'ritardo' : 'da_fare';
}

export default {
  titolo: 'n_oggi',
  async disegna({ servizio, profilo }) {
    const oggi = oggiIso(), ora = oraAdesso();
    const [st, eventi, avvisi] = await Promise.all([servizio.oggi(), servizio.eventi(oggi, piuGiorni(oggi, 21)), servizio.avvisi()]);
    const diOggi = eventi.filter(e => e.data === oggi);
    const md = diOggi.find(e => e.md)?.md;
    const prossimo = eventi.find(e => e.tipo !== 'riposo' && (e.data > oggi || (e.data === oggi && (e.ora || '99:99') >= ora)));
    const importanti = avvisi.filter(a => !a.letto && a.priorita === 'alta' && !(a.scadenza && a.scadenza < oggi));

    const sm = statoMorning(st.morning, ora), sr = statoRpe(st.rpe, ora);
    const morningRiga = {
      no: t('morning_non_previsto'), fatto: t('morning_inviato', { ora: st.morning.ora }),
      da_fare: t('morning_entro', { ora: st.morning.scadenza }), ritardo: t('morning_ritardo', { ora: st.morning.scadenza }),
    }[sm];
    const rpeRiga = {
      no: t('rpe_non_previsto'), fatto: t('rpe_inviato', { ora: st.rpe.ora }), dopo: t('rpe_dopo', { ora: st.rpe.apertura }),
      da_fare: t('rpe_aperto', { ora: st.rpe.scadenza }), ritardo: t('rpe_aperto', { ora: st.rpe.scadenza }),
    }[sr];

    const giornata = `<section class="giornata intera" aria-labelledby="saluto">
      <div class="giornata-testo">
        <h1 id="saluto">${esc(t('ciao', { nome: profilo ? profilo.nome : '' }))}</h1>
        <p class="giornata-data">${esc(dataLunga(oggi))}</p>
      </div>
      ${md ? `<div class="giornata-md" aria-label="MD"><span>${esc(md)}</span></div>` : ''}
      ${diOggi.length ? `<ul class="giornata-eventi">${diOggi.map(e => `<li><i class="pallino tipo-${e.tipo}" aria-hidden="true"></i><b>${esc(e.ora || '—')}</b> ${esc(tl(e.titolo))}</li>`).join('')}</ul>` : ''}
    </section>`;

    const compito = (icona, titolo, riga, s, extra) => `<div class="compito">
      <span class="compito-icona" aria-hidden="true">${ICONE[icona]}</span>
      <div class="compito-testo"><h2>${esc(titolo)}</h2><p>${esc(riga)}</p></div>${stato(s)}</div>${extra}`;

    const morning = riquadro({ classe: 'riquadro-compito', corpo: compito('sole', t('morning_titolo'), morningRiga, sm,
      st.morning.compilato
        ? `<div class="readiness"><span class="readiness-etichetta">${esc(t('readiness'))}</span><span class="readiness-valore">${st.morning.readiness}<small>/100</small></span></div><p class="piccolo">${esc(t('readiness_nota'))}</p>`
        : st.morning.previsto ? `<a class="btn btn-primario largo" href="#/morning">${esc(t('morning_compila'))}</a>` : '') });

    const rpe = riquadro({ classe: 'riquadro-compito', corpo: compito('fulmine', t('rpe_titolo'), rpeRiga, sr,
      st.rpe.previsto && !st.rpe.compilato ? `<a class="btn ${sr === 'dopo' ? 'btn-secondario' : 'btn-primario'} largo" href="#/rpe">${esc(t('rpe_compila'))}</a>` : '') });

    const imp = prossimo ? `<button type="button" class="prossimo" data-evento="${esc(prossimo.id)}">
        <span class="prossimo-quando"><b>${esc(prossimo.ora || '—')}</b><small>${esc(prossimo.data === oggi ? t('oggi_etichetta') : giornoSett(prossimo.data) + ' ' + dataBreve(prossimo.data))}</small></span>
        <span class="prossimo-cosa"><span class="etichetta-tipo tipo-${prossimo.tipo}">${esc(etichettaTipo(prossimo.tipo))}</span>
          <b>${esc(tl(prossimo.titolo))}</b><small>${esc(tl(prossimo.luogo))}</small>${tl(prossimo.note) ? `<small class="nota-evento">${esc(tl(prossimo.note))}</small>` : ''}</span>
      </button>` : `<p class="muto">${esc(t('nessun_impegno'))}</p>`;

    const avv = importanti.length
      ? `<ul class="lista-avvisi compatta">${importanti.map(a => `<li><a class="avviso alta non-letto" href="#/avvisi/${esc(a.id)}"><span class="avviso-meta"><span class="etichetta-priorita">! ${esc(t('avv_priorita_alta'))}</span></span><b>${esc(tl(a.titolo))}</b><span class="avviso-anteprima">${esc(tl(a.testo))}</span></a></li>`).join('')}</ul>`
      : `<p class="muto">${esc(t('nessun_avviso_importante'))}</p>`;

    const rapido = `<nav class="rapido" aria-label="${esc(t('accesso_rapido'))}">${SEZIONI.filter(s => s.id !== 'oggi').map(s =>
      `<a href="#/${s.id}">${ICONE[s.icona]}<span>${esc(t(s.testo))}</span></a>`).join('')}</nav>`;

    return `<div class="griglia">
      ${giornata}
      ${morning}
      ${rpe}
      ${riquadro({ titolo: t('prossimo_impegno'), corpo: imp, azione: `<a class="link" href="#/programma">${esc(t('vedi_programma'))}</a>` })}
      ${riquadro({ titolo: t('avvisi_importanti'), corpo: avv, azione: `<a class="link" href="#/avvisi">${esc(t('vedi_avvisi'))}</a>` })}
      ${riquadro({ titolo: t('accesso_rapido'), classe: 'intera', corpo: rapido })}
      <div class="intera">${avvisoDemo(t('oggi_demo_nota'))}</div>
    </div>`;
  },
  collega(pagina, ctx) {
    pagina.querySelector('[data-evento]')?.addEventListener('click', async (e) => {
      const id = e.currentTarget.dataset.evento;
      const { apriDettaglioEvento } = await import('./programma.js');
      const lista = await ctx.servizio.eventi(oggiIso(), piuGiorni(oggiIso(), 21));
      apriDettaglioEvento(lista.find(x => x.id === id));
    });
  },
};
