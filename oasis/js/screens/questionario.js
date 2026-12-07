// QUESTIONARI DEMO: Morning (6 domande) ed RPE (0–10).
// NON inviano nulla: la risposta resta su questo dispositivo fino a domani (servizio demo).
// Le domande sono quelle del modulo Wellness attuale; le etichette vere della scala
// si copieranno dal modulo ufficiale senza cambiarle (decisione del 07/12/2026).
import { t } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { avvisoDemo } from '../ui/componenti.js';
import { ICONE } from '../ui/icone.js';

const DOMANDE = [
  { k: 'sonno', testo: 'q_sonno' },
  { k: 'recupero', testo: 'q_recupero' },
  { k: 'indolenzimento', testo: 'q_indolenzimento', aiuto: 'q_indolenzimento_aiuto' },
  { k: 'trauma', testo: 'q_trauma', aiuto: 'q_trauma_aiuto' },
  { k: 'fastidio', testo: 'q_fastidio', siNo: true },
  { k: 'motivazione', testo: 'q_motivazione', aiuto: 'q_motivazione_aiuto' },
];

// stato del questionario in corso: solo in memoria, si perde chiudendo la pagina
let bozza = { passo: 0, risposte: {}, rpe: null };
let fatto = null;   // 'morning' | 'rpe' dopo l'invio

function schermataFatto(tipo, readiness) {
  return `<section class="riquadro fatto-ok" role="status">
    <span class="fatto-icona" aria-hidden="true">${ICONE.spunta}</span>
    <h1>${esc(t(tipo === 'morning' ? 'q_inviato_morning' : 'q_inviato_rpe'))}</h1>
    ${readiness !== undefined ? `<p class="readiness centrata"><span class="readiness-etichetta">${esc(t('readiness'))}</span><span class="readiness-valore">${readiness}<small>/100</small></span></p>` : ''}
    <p>${esc(t('q_inviato_testo'))}</p>
    <a class="btn btn-primario largo" href="#/oggi">${esc(t('torna_oggi'))}</a>
  </section>`;
}

export default {
  titolo: 'q_titolo_morning',
  async disegna({ rotta, servizio }) {
    const tipo = rotta.sezione;   // 'morning' | 'rpe'
    const st = await servizio.oggi();
    const gia = tipo === 'morning' ? st.morning.compilato : st.rpe.compilato;
    const testa = `<div class="testa-sezione"><a class="indietro" href="#/oggi">${ICONE.sinistra}${esc(t('annulla'))}</a></div>`;
    if (gia) {
      if (fatto === tipo) { fatto = null; return schermataFatto(tipo, tipo === 'morning' ? st.morning.readiness : undefined); }
      return `${testa}<section class="riquadro"><h1 class="titolo-q">${esc(t(tipo === 'morning' ? 'q_titolo_morning' : 'q_titolo_rpe'))}</h1><p>${esc(t('q_gia_inviato'))}</p>
        <a class="btn btn-primario largo" href="#/oggi">${esc(t('torna_oggi'))}</a></section>`;
    }

    if (tipo === 'rpe') {
      return `${testa}<div class="questionario">
        <h1 class="titolo-q">${esc(t('q_titolo_rpe'))}</h1>
        ${avvisoDemo(t('q_demo_avviso'))}
        <fieldset class="riquadro domanda"><legend>${esc(t('q_rpe_domanda'))}</legend><p class="aiuto">${esc(t('q_rpe_aiuto'))}</p>
          <div class="scala scala-11">${Array.from({ length: 11 }, (_, v) => `<button type="button" data-valore="${v}" aria-pressed="${bozza.rpe === v}">${v}</button>`).join('')}</div>
        </fieldset>
        <p class="piccolo muto">${esc(t('q_rpe_nota'))}</p>
        <button type="button" class="btn btn-primario largo" data-invia ${bozza.rpe === null ? 'disabled' : ''}>${esc(t('q_invia_demo'))}</button>
      </div>`;
    }

    const d = DOMANDE[bozza.passo], tot = DOMANDE.length, r = bozza.risposte[d.k];
    const pronta = d.siNo ? r !== undefined : r !== undefined;
    const corpo = d.siNo
      ? `<div class="si-no">${[['si', true], ['no', false]].map(([k, v]) => `<button type="button" data-sino="${k}" aria-pressed="${r === v}">${esc(t(k))}</button>`).join('')}</div>
         ${r === true ? `<label class="campo"><span>${esc(t('q_fastidio_dove'))}</span><input type="text" data-dove placeholder="${esc(t('q_fastidio_esempio'))}" autocomplete="off"></label>` : ''}`
      : `<div class="scala">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-valore="${v}" aria-pressed="${r === v}">${v}</button>`).join('')}</div>`;
    return `${testa}<div class="questionario">
      <h1 class="titolo-q">${esc(t('q_titolo_morning'))}</h1>
      ${avvisoDemo(t('q_demo_avviso'))}
      <p class="muto" aria-live="polite">${esc(t('q_domanda_di', { n: bozza.passo + 1, tot }))}</p>
      <div class="avanzamento" role="progressbar" aria-valuemin="1" aria-valuemax="${tot}" aria-valuenow="${bozza.passo + 1}"><i style="width:${(bozza.passo + 1) / tot * 100}%"></i></div>
      <fieldset class="riquadro domanda"><legend>${esc(t(d.testo))}</legend>${d.aiuto ? `<p class="aiuto">${esc(t(d.aiuto))}</p>` : ''}${corpo}</fieldset>
      ${bozza.passo === 0 ? `<p class="piccolo muto">${esc(t('q_scala_nota'))}</p>` : ''}
      <div class="azioni-q">
        ${bozza.passo > 0 ? `<button type="button" class="btn btn-secondario" data-indietro>${esc(t('q_indietro'))}</button>` : ''}
        <button type="button" class="btn btn-primario" data-avanti ${pronta ? '' : 'disabled'}>${esc(bozza.passo === tot - 1 ? t('q_invia_demo') : t('q_avanti'))}</button>
      </div>
      ${pronta ? '' : `<p class="piccolo muto">${esc(t('q_scegli'))}</p>`}
    </div>`;
  },
  collega(pagina, ctx) {
    const tipo = ctx.rotta.sezione;
    pagina.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (tipo === 'rpe') {
        if (b.dataset.valore !== undefined) { bozza.rpe = Number(b.dataset.valore); return ctx.ridisegna(); }
        if (b.hasAttribute('data-invia')) {
          b.disabled = true;
          try { await ctx.servizio.inviaRpe(bozza.rpe); fatto = 'rpe'; } catch { /* già inviato: la schermata lo dice */ }
          bozza.rpe = null; return ctx.ridisegna();
        }
        return;
      }
      const d = DOMANDE[bozza.passo];
      if (b.dataset.valore !== undefined) { bozza.risposte[d.k] = Number(b.dataset.valore); return ctx.ridisegna(); }
      if (b.dataset.sino) { bozza.risposte[d.k] = b.dataset.sino === 'si'; return ctx.ridisegna(); }
      if (b.hasAttribute('data-indietro')) { bozza.passo--; return ctx.ridisegna(); }
      if (b.hasAttribute('data-avanti')) {
        if (bozza.passo < DOMANDE.length - 1) { bozza.passo++; return ctx.ridisegna(); }
        b.disabled = true;
        // il testo libero "dove" non viene conservato nemmeno sul telefono
        try { await ctx.servizio.inviaMorning(bozza.risposte); fatto = 'morning'; } catch { /* già inviato */ }
        bozza = { passo: 0, risposte: {}, rpe: null };
        return ctx.ridisegna();
      }
    });
  },
};
