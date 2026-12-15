// MORNING WELLNESS (questionario morning-1.1).
// Cinque schede da 1 a 5 (1 = condizione peggiore, 5 = migliore), domanda sul dolore; se «Sì» la Body Map
// e la domanda FACOLTATIVA sulla natura del fastidio. INVIA WELLNESS si attiva a questionario completo.
// Dopo l'invio l'atleta può CORREGGERE nella stessa giornata: si apre il modulo con le sue risposte di oggi
// e l'invio crea una nuova versione (la precedente resta salvata).
// La pagina si aggiorna «sul posto» a ogni tocco (niente ridisegno completo): la posizione non salta.
import { t, tl } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { avvisoDemo } from '../ui/componenti.js';
import { MORNING, morningCompleto, readiness } from '../questionari/definizioni.js';
import { creaBodyMap } from '../questionari/bodymap.js';
import { testata, indietro, conferma } from './questionario.js';

const D = MORNING;
let bozza = { risposte: {}, zone: [] };
let appenaInviato = null;          // { readiness, correzione } subito dopo l'invio
let correzione = null;             // { ora } quando l'atleta sta correggendo l'invio di oggi

const scheda = (v) => {
  const r = bozza.risposte[v.k];
  return `<fieldset class="q-card" data-voce="${v.k}">
    <legend class="q-titolo"><span class="q-icona" aria-hidden="true">${v.icona}</span><span class="q-domanda">${esc(tl(v.domanda))}</span></legend>
    ${tl(v.descrizione) ? `<p class="q-desc">${esc(tl(v.descrizione))}</p>` : ''}
    <div class="q-scala" role="radiogroup" aria-label="${esc(tl(v.domanda))}">${D.valori.map(n =>
      `<button type="button" role="radio" data-k="${v.k}" data-v="${n}" aria-checked="${r === n}" aria-label="${n}${n === 1 ? ' – ' + esc(tl(v.min)) : n === 5 ? ' – ' + esc(tl(v.max)) : ''}">${n}</button>`).join('')}</div>
    <div class="q-estremi" aria-hidden="true"><span><b>1</b> ${esc(tl(v.min))}</span><span>${esc(tl(v.max))} <b>5</b></span></div>
  </fieldset>`;
};

function mancanti() {
  const m = D.voci.filter(v => !Number.isInteger(bozza.risposte[v.k])).map(v => tl(v.domanda));
  if (bozza.risposte.dolore === undefined) m.push(tl(D.dolore.domanda));
  else if (bozza.risposte.dolore === true && !bozza.zone.length) m.push(t('m_manca_zona'));
  return m;
}
const risposteDate = () => D.voci.filter(v => Number.isInteger(bozza.risposte[v.k])).length
  + (bozza.risposte.dolore === false || (bozza.risposte.dolore === true && bozza.zone.length) ? 1 : 0);

function modulo() {
  const tot = D.voci.length + 1, fatte = risposteDate();
  const dol = bozza.risposte.dolore, nat = bozza.risposte.natura ?? null;
  return `${indietro()}<form class="q-pagina" novalidate>
    ${testata(t('m_titolo'))}
    ${correzione ? `<p class="q-correzione" role="status">${esc(t('m_correggi_banner', { ora: correzione.ora }))}</p>` : ''}
    <p class="q-direzione"><span class="q-dir"><span class="q-pallino q-p1">1</span><span>${esc(t('m_peggiore'))}</span></span><span class="q-freccia" aria-hidden="true"></span><span class="q-dir q-dir-5"><span>${esc(t('m_migliore'))}</span><span class="q-pallino q-p5">5</span></span></p>
    <div class="q-progresso"><p aria-live="polite"><span data-fatte>${fatte}</span> / ${tot} ${esc(t('m_risposte'))}</p>
      <div class="avanzamento" role="progressbar" aria-label="${esc(t('m_avanzamento'))}" aria-valuemin="0" aria-valuemax="${tot}" aria-valuenow="${fatte}"><i style="width:${fatte / tot * 100}%"></i></div></div>
    ${avvisoDemo(t('q_demo_avviso'))}
    ${D.voci.map(scheda).join('')}
    <fieldset class="q-card q-card-dolore">
      <legend class="q-titolo"><span class="q-icona" aria-hidden="true">${D.dolore.icona}</span><span class="q-domanda">${esc(tl(D.dolore.domanda))}</span></legend>
      <div class="q-sino" role="radiogroup" aria-label="${esc(tl(D.dolore.domanda))}">
        <button type="button" role="radio" data-dolore="si" aria-checked="${dol === true}">${esc(t('si_maiuscolo'))}</button>
        <button type="button" role="radio" data-dolore="no" aria-checked="${dol === false}">${esc(t('no_maiuscolo'))}</button>
      </div>
    </fieldset>
    <section class="q-card q-dove" ${dol === true ? '' : 'hidden'} aria-labelledby="titolo-dove">
      <h2 id="titolo-dove" class="q-titolo"><span class="q-domanda">${esc(tl(D.dolore.dove))}</span></h2>
      <p class="q-desc">${esc(tl(D.dolore.dove_aiuto))}</p>
      <div data-bodymap></div>
    </section>
    <fieldset class="q-card q-natura" ${dol === true ? '' : 'hidden'}>
      <legend class="q-titolo"><span class="q-domanda">${esc(tl(D.natura.domanda))}</span><span class="q-facoltativa">${esc(t('facoltativa'))}</span></legend>
      <p class="q-desc">${esc(tl(D.natura.aiuto))}</p>
      <div class="q-opzioni" role="radiogroup" aria-label="${esc(tl(D.natura.domanda))}">${D.natura.opzioni.map(o =>
        `<button type="button" role="radio" data-natura="${o.k}" aria-checked="${nat === o.k}">${esc(tl(o.nome))}</button>`).join('')}</div>
    </fieldset>
    <div class="q-invio">
      <p class="q-manca" aria-live="polite"></p>
      <button type="submit" class="btn btn-primario largo q-invia" disabled>${esc(t(correzione ? 'm_invia_correzione' : 'm_invia'))}</button>
      ${correzione ? `<button type="button" class="link q-annulla" data-annulla>${esc(t('m_annulla_correzione'))}</button>` : ''}
    </div>
  </form>`;
}

export default {
  titolo: 'm_titolo',
  async disegna({ servizio }) {
    const st = await servizio.oggi();
    if (appenaInviato) {
      const r = appenaInviato; appenaInviato = null;
      return conferma({ titolo: t(r.correzione ? 'm_corretto' : 'm_inviato'), valoreEtichetta: t('readiness'), valore: r.readiness, unita: '/100',
        messaggio: t(r.correzione ? 'm_corretto_testo' : 'm_inviato_testo') });
    }
    if (st.morning.compilato && !correzione) {
      return `${indietro()}<div class="q-pagina">${testata(t('m_titolo'))}
        <section class="riquadro q-gia" role="status"><h2>${esc(t('m_gia_inviato', { ora: st.morning.ora }))}</h2>
        ${st.morning.invii > 1 ? `<p class="q-desc">${esc(t('m_invii', { n: st.morning.invii, ora: st.morning.prima_ora }))}</p>` : ''}
        <p class="readiness"><span class="readiness-etichetta">${esc(t('readiness'))}</span><span class="readiness-valore">${st.morning.readiness}<small>/100</small></span></p>
        ${st.morning.correggibile ? `<button type="button" class="btn btn-secondario largo" data-correggi>${esc(t('m_correggi'))}</button>
        <p class="q-desc">${esc(t('m_correggi_nota', { ora: st.morning.limite_correzione }))}</p>`
          : `<p class="q-desc">${esc(t('m_correzione_chiusa', { ora: st.morning.limite_correzione }))}</p>`}</section></div>`;
    }
    if (!st.morning.previsto && !correzione) {
      return `${indietro()}<div class="q-pagina">${testata(t('m_titolo'))}<section class="riquadro"><p>${esc(t('morning_non_previsto'))}</p></section></div>`;
    }
    return modulo();
  },

  collega(pagina, ctx) {
    pagina.querySelector('[data-correggi]')?.addEventListener('click', async () => {
      const prec = await ctx.servizio.morningDaCorreggere();
      if (!prec) return ctx.ridisegna();
      bozza = { risposte: { ...prec.risposte }, zone: prec.zone.slice() };
      correzione = { ora: prec.ora };
      ctx.ridisegna();
    });
    const form = pagina.querySelector('form.q-pagina');
    if (!form) return;
    let mappa = null;
    const aggiorna = () => {
      const fatte = risposteDate(), tot = D.voci.length + 1;
      form.querySelector('[data-fatte]').textContent = fatte;
      const barra = form.querySelector('.avanzamento');
      barra.setAttribute('aria-valuenow', fatte); barra.querySelector('i').style.width = `${fatte / tot * 100}%`;
      const ok = morningCompleto(bozza.risposte, bozza.zone);
      form.querySelector('.q-invia').disabled = !ok;
      const m = mancanti();
      form.querySelector('.q-manca').textContent = ok ? t('m_pronto') : t('m_mancano', { n: m.length, elenco: m.slice(0, 2).join(' · ') + (m.length > 2 ? ' …' : '') });
    };
    const apriMappa = () => {
      const box = form.querySelector('.q-dove');
      box.hidden = false; form.querySelector('.q-natura').hidden = false;
      if (!mappa) mappa = creaBodyMap(box.querySelector('[data-bodymap]'), { zone: bozza.zone, alCambio: (z) => { bozza.zone = z; aggiorna(); } });
    };
    if (bozza.risposte.dolore === true) apriMappa();

    form.addEventListener('click', (e) => {
      if (e.target.closest('[data-annulla]')) { correzione = null; bozza = { risposte: {}, zone: [] }; return ctx.ridisegna(); }
      const b = e.target.closest('button[data-k], button[data-dolore], button[data-natura]');
      if (!b) return;
      const gruppo = b.parentElement.querySelectorAll('button');
      if (b.dataset.k) {
        bozza.risposte[b.dataset.k] = Number(b.dataset.v);
        gruppo.forEach(x => x.setAttribute('aria-checked', String(x === b)));
      } else if (b.dataset.natura) {
        // facoltativa: un secondo tocco sulla stessa risposta la toglie
        const v = bozza.risposte.natura === b.dataset.natura ? null : b.dataset.natura;
        bozza.risposte.natura = v;
        gruppo.forEach(x => x.setAttribute('aria-checked', String(x.dataset.natura === v)));
      } else {
        const si = b.dataset.dolore === 'si';
        bozza.risposte.dolore = si;
        gruppo.forEach(x => x.setAttribute('aria-checked', String(x === b)));
        if (si) { apriMappa(); form.querySelector('.q-dove').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); }
        else {
          form.querySelector('.q-dove').hidden = true; form.querySelector('.q-natura').hidden = true;
          bozza.zone = []; bozza.risposte.natura = null; if (mappa) mappa.imposta([]);
          form.querySelectorAll('[data-natura]').forEach(x => x.setAttribute('aria-checked', 'false'));
        }
      }
      aggiorna();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!morningCompleto(bozza.risposte, bozza.zone)) return aggiorna();
      const bottone = form.querySelector('.q-invia');
      bottone.disabled = true; bottone.textContent = t('invio_in_corso');
      const eraCorrezione = !!correzione;
      try {
        const r = await ctx.servizio.inviaMorning({ ...bozza.risposte }, bozza.zone.slice(), { correzione: eraCorrezione });
        appenaInviato = { readiness: r.readiness ?? readiness(bozza.risposte), correzione: eraCorrezione };
        bozza = { risposte: {}, zone: [] }; correzione = null;
        ctx.ridisegna();
      } catch (err) {
        if (['GIA_INVIATO', 'NIENTE_DA_CORREGGERE', 'CORREZIONE_SCADUTA', 'MORNING_NON_PREVISTO'].includes(err.codice)) { bozza = { risposte: {}, zone: [] }; correzione = null; return ctx.ridisegna(); }
        bottone.disabled = false; bottone.textContent = t(eraCorrezione ? 'm_invia_correzione' : 'm_invia');
        form.querySelector('.q-manca').textContent = t('errore_invio');
      }
    });
    aggiorna();
  },
};
