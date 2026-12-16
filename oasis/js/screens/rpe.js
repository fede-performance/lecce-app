// RPE · scala 0,5–10 a passi di 0,5 (rpe-1.0, decisione del 08/12/2026).
// L'RPE è sempre legato a UNA seduta di oggi, decisa dall'orario: il giocatore non può sceglierne un'altra.
// Dopo la scadenza serve lo sblocco dello staff (nella demo: pagina staff-demo).
import { t, tl } from '../core/i18n.js';
import { esc, numero, dataMedia } from '../core/format.js';
import { avvisoDemo, stato } from '../ui/componenti.js';
import { RPE_V1, RPE_ETICHETTE, SCALA_RPE } from '../questionari/definizioni.js';
import { etichettaTipo } from './programma.js';
import { testata, indietro, conferma } from './questionario.js';
import { titoloConStemmi } from '../ui/stemmi.js';

let scelto = null;
let appenaInviato = null;
const fmt = (v) => numero(v, Number.isInteger(v) ? 0 : 1);
const STATO_ETICHETTA = { compilata: 'fatto', aperta: 'da_fare', sbloccata: 'da_fare', non_aperta: 'dopo', chiusa: 'ritardo' };

function intestazioneSeduta(s) {
  return `<div class="r-seduta">
    <span class="r-tipo tipo-${s.tipo}">${esc(etichettaTipo(s.tipo).toUpperCase())}</span>
    <p class="r-quando"><b>${esc(dataMedia(s.data))}</b><span>${esc(s.ora)} – ${esc(s.fine)}</span></p>
    <p class="r-titolo">${titoloConStemmi(tl(s.titolo), 24)}${s.md ? ` · ${esc(s.md)}` : ''}</p>
  </div>`;
}

function areaScelta(v) {
  if (v === null) return `<p class="r-scelta r-scelta-vuota">${esc(t('r_tocca'))}</p>`;
  const lab = RPE_ETICHETTE[v];
  return `<p class="r-scelta"><span class="r-scelta-etichetta">${esc(t('r_hai_scelto'))}</span><b>${esc(fmt(v))}</b>${lab ? `<span class="r-scelta-testo">${esc(tl(lab))}</span>` : ''}</p>`;
}

export default {
  titolo: 'r_titolo',
  async disegna({ servizio }) {
    const c = await servizio.rpeContesto();
    if (appenaInviato) {
      const r = appenaInviato; appenaInviato = null;
      return conferma({ titolo: t('r_inviato'), valoreEtichetta: 'RPE', valore: fmt(r.valore), messaggio: t('r_inviato_testo') });
    }
    if (!c.sedute.length) return `${indietro()}<div class="q-pagina">${testata(t('r_titolo'))}<section class="riquadro"><p>${esc(t('rpe_non_previsto'))}</p></section></div>`;

    const attiva = c.sedute.find(x => ['aperta', 'sbloccata'].includes(x.stato));
    const mostrata = attiva || c.sedute.find(x => x.stato === 'non_aperta') || c.sedute[c.sedute.length - 1];
    const s = mostrata.seduta;
    const elenco = c.sedute.length > 1 ? `<section class="riquadro r-elenco"><h2>${esc(t('r_sedute_oggi'))}</h2><ul>${c.sedute.map(x =>
      `<li${x === mostrata ? ' aria-current="true"' : ''}><span><b>${esc(x.seduta.ora)}</b> ${titoloConStemmi(tl(x.seduta.titolo), 18)}</span>${stato(STATO_ETICHETTA[x.stato])}</li>`).join('')}</ul></section>` : '';

    let corpo;
    if (attiva) {
      const scala = SCALA_RPE;
      if (scelto !== null && !scala.valori.includes(scelto)) scelto = null;
      const max = scala.valori[scala.valori.length - 1];
      corpo = `<form class="riquadro r-modulo" novalidate>
        ${attiva.stato === 'sbloccata' ? `<p class="r-sbloccata">${esc(t('r_sbloccata'))}</p>` : ''}
        <h2 class="r-domanda">${esc(tl(s.tipo === 'gara' ? RPE_V1.domanda_gara : RPE_V1.domanda))}</h2>
        <p class="q-desc">${esc(tl(RPE_V1.aiuto))}</p>
        <div class="r-estremi" aria-hidden="true"><span>${esc(tl(RPE_V1.estremi.min))}</span><span>${esc(tl(RPE_V1.estremi.max))}</span></div>
        <div class="r-griglia" role="radiogroup" aria-label="${esc(tl(RPE_V1.domanda))}">${scala.valori.map(v => {
          const lab = RPE_ETICHETTE[v];
          return `<button type="button" role="radio" class="${v / max > 0.55 ? 'scuro' : ''}" data-v="${v}" aria-checked="${scelto === v}" style="--k:${(v / max).toFixed(3)}" aria-label="${esc(fmt(v))}${lab ? ' – ' + esc(tl(lab)) : ''}"><b>${esc(fmt(v))}</b>${lab ? `<small>${esc(tl(lab))}</small>` : ''}</button>`;
        }).join('')}</div>
        <div class="r-conferma" aria-live="polite">${areaScelta(scelto)}</div>
        <button type="submit" class="btn btn-primario largo r-invia" ${scelto === null ? 'disabled' : ''}>${esc(t('r_conferma'))}</button>
        <p class="q-manca" aria-live="polite"></p>
      </form>`;
    } else {
      const msg = {
        compilata: t('r_gia_inviato', { ora: mostrata.ora_invio || '—' }),
        non_aperta: t('r_non_aperta', { ora: s.apertura }),
        chiusa: t('r_chiusa', { ora: s.scadenza }),
      }[mostrata.stato];
      corpo = `<section class="riquadro r-stato" role="status"><p>${esc(msg)}</p></section>`;
    }
    return `${indietro()}<div class="q-pagina">
      ${testata(t('r_titolo'), '')}
      ${intestazioneSeduta(s)}
      ${avvisoDemo(t('q_demo_avviso'))}
      ${corpo}
      ${elenco}
    </div>`;
  },

  collega(pagina, ctx) {
    const form = pagina.querySelector('form.r-modulo');
    if (!form) return;
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]'); if (!b) return;
      scelto = Number(b.dataset.v);
      form.querySelectorAll('button[data-v]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
      form.querySelector('.r-conferma').innerHTML = areaScelta(scelto);
      form.querySelector('.r-invia').disabled = false;
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (scelto === null) return;
      const bottone = form.querySelector('.r-invia');
      bottone.disabled = true; bottone.textContent = t('invio_in_corso');
      const c = await ctx.servizio.rpeContesto();
      const attiva = c.sedute.find(x => ['aperta', 'sbloccata'].includes(x.stato));
      try {
        if (!attiva) throw Object.assign(new Error('non aperta'), { codice: 'SEDUTA_NON_APERTA' });
        const r = await ctx.servizio.inviaRpe({ seduta_id: attiva.seduta.id, valore: scelto });
        appenaInviato = { valore: r.valore }; scelto = null;
        ctx.ridisegna();
      } catch (err) {
        if (['GIA_INVIATO', 'SEDUTA_NON_APERTA'].includes(err.codice)) { scelto = null; return ctx.ridisegna(); }
        bottone.disabled = false; bottone.textContent = t('r_conferma');
        form.querySelector('.q-manca').textContent = t('errore_invio');
      }
    });
  },
};
