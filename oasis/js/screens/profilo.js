// IL MIO PROFILO (dall'indicatore in alto a destra): lingua, notifiche, accesso.
// (11/12/2026, RC1) In modalità reale il riquadro della demo è sostituito da «Scollega questo telefono»: annulla il token sul server
// (POST /v1/atleta/esci) e lo toglie dal telefono; per rientrare serve la passkey o un nuovo codice dello staff.
// (fase 23) Riquadro «Passkey»: le SUE passkey attive (nome, data, «questo telefono»), aggiungi e rimuovi. Mai chiavi o identificativi.
import { t, lingua, impostaLingua, LINGUE_DISPONIBILI, bandiera } from '../core/i18n.js';
import { esc, dataCompleta } from '../core/format.js';
import { memoria } from '../core/store.js';
import { riquadro } from '../ui/componenti.js';
import { ICONE } from '../ui/icone.js';
import { eDemo } from '../data/servizio.js';
import { scollegaTelefono, elencoPasskey, aggiungiPasskey, togliPasskey } from '../data/real/servizio-reale.js';
import { passkeyDisponibili } from '../core/webauthn.js';

export default {
  titolo: 'acc_titolo',
  async disegna({ profilo }) {
    const l = lingua();
    return `<div class="testa-sezione"><h1>${esc(t('acc_titolo'))}</h1></div>
    <div class="griglia">
      ${riquadro({ titolo: t('lingua'), corpo: `<div class="scelta-lingua" role="group" aria-label="${esc(t('lingua'))}">
        ${LINGUE_DISPONIBILI.map(x => `<button type="button" data-lingua-profilo="${x}" aria-pressed="${x === l}" lang="${x}">${bandiera(x, 30)}${esc(t('lingua_' + x))}</button>`).join('')}</div>
        <p class="piccolo muto">${esc(t(eDemo() ? 'acc_lingua_nota' : 'acc_lingua_nota_reale'))}</p>` })}
      ${riquadro({ titolo: t('acc_notifiche'), corpo: `<p class="riga-icona">${ICONE.campana_off}${esc(t(eDemo() ? 'acc_notifiche_nota' : 'acc_notifiche_nota_reale'))}</p>` })}
      ${riquadro({ titolo: t('acc_accesso'), corpo: `<p class="riga-icona">${ICONE.lucchetto}${esc(t(eDemo() ? 'acc_accesso_nota' : 'acc_accesso_nota_reale'))}</p>` })}
      ${!eDemo() ? riquadro({ titolo: t('pk_riquadro'), corpo: `<p class="muto">${esc(t('pk_riquadro_nota'))}</p>
        <ul class="elenco-passkey" data-passkey-elenco aria-live="polite"><li class="muto">${esc(t('caricamento'))}</li></ul>
        ${passkeyDisponibili() ? `<div class="azioni"><button type="button" class="btn btn-secondario" data-aggiungi-passkey>${ICONE.impronta}${esc(t('pk_aggiungi'))}</button></div>`
          : `<p class="piccolo muto">${esc(t('pk_non_supportata'))}</p>`}
        <p class="piccolo esito-modulo" data-tipo="errore" data-passkey-esito role="alert"></p>` }) : ''}
      ${!eDemo() ? riquadro({ titolo: t('acc_telefono'), corpo: `<p class="muto">${esc(t('acc_scollega_nota'))}</p>
        <div class="azioni"><button type="button" class="btn btn-secondario" data-scollega>${esc(t('acc_scollega'))}</button></div>` }) : ''}
      ${!eDemo() ? '' : riquadro({ titolo: t('demo_titolo'), corpo: `<p class="muto">${esc(profilo ? profilo.nome + ' ' + profilo.cognome : '')} · ${esc(t('demo_striscia'))}</p>
        <div class="azioni"><button type="button" class="btn btn-secondario" data-azzera>${esc(t('acc_azzera_demo'))}</button>
        <button type="button" class="btn btn-secondario" data-esci>${esc(t('acc_esci_demo'))}</button></div>
        <p class="piccolo esito" role="status" hidden>${esc(t('acc_azzerato'))}</p>` })}
    </div>`;
  },
  collega(pagina, ctx) {
    const elenco = pagina.querySelector('[data-passkey-elenco]'), esitoPk = pagina.querySelector('[data-passkey-esito]');
    const mostraPasskey = async () => {
      if (!elenco) return;
      try {
        const lista = await elencoPasskey();
        elenco.innerHTML = lista.length ? lista.map(p => `<li><span><b>${esc(p.nome || t('pk_senza_nome'))}</b>
            ${p.questo_telefono ? `<span class="etichetta-pk">${esc(t('pk_questo'))}</span>` : ''}
            <span class="piccolo muto">${esc(t('pk_registrata'))} ${esc(dataCompleta(p.creato.slice(0, 10)))}${p.sincronizzata ? ' · ' + esc(t('pk_sincronizzata')) : ''}</span></span>
            <button type="button" class="btn btn-secondario piccolo" data-togli-passkey="${esc(p.id)}">${esc(t('pk_togli'))}</button></li>`).join('')
          : `<li class="muto">${esc(t('pk_nessuna'))}</li>`;
      } catch { elenco.innerHTML = `<li class="muto">${esc(t('pk_elenco_errore'))}</li>`; }
    };
    if (!eDemo()) mostraPasskey();
    pagina.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-aggiungi-passkey')) {
        b.disabled = true; esitoPk.textContent = '';
        try { await aggiungiPasskey(); await mostraPasskey(); }
        catch (err) { esitoPk.textContent = t({ PK_ANNULLATA: 'pk_annullata', PK_GIA_PRESENTE: 'pk_gia_presente', PASSKEY_GIA_REGISTRATA: 'pk_gia_presente',
          TROPPE_PASSKEY: 'pk_troppe', RETE: 'att_errore_rete' }[err.codice] || 'pk_errore'); }
        b.disabled = false;
        return;
      }
      if (b.dataset.togliPasskey) {
        if (!window.confirm(t('pk_togli_conferma'))) return;
        b.disabled = true; esitoPk.textContent = '';
        try {
          const r = await togliPasskey(b.dataset.togliPasskey);
          if (r.questo_telefono) { location.hash = '#/accesso'; location.reload(); return; }   // la sessione di questo telefono è chiusa
          await mostraPasskey();
        } catch { esitoPk.textContent = t('pk_errore'); b.disabled = false; }
        return;
      }
      if (b.dataset.linguaProfilo) return impostaLingua(b.dataset.linguaProfilo);
      if (b.hasAttribute('data-scollega')) {
        if (!window.confirm(t('acc_scollega_conferma'))) return;
        b.disabled = true;
        try { await scollegaTelefono(); } catch { /* il token è già tolto dal telefono; se il server non risponde lo staff può revocarlo */ }
        location.hash = '#/accesso'; location.reload();
        return;
      }
      if (b.hasAttribute('data-azzera')) {
        const lingua = memoria.leggi('lingua');
        memoria.azzeraDemo(); memoria.scrivi('demo_entrato', true); if (lingua) memoria.scrivi('lingua', lingua);
        await ctx.aggiornaNonLetti();
        const esito = document.querySelector('.esito'); if (esito) esito.hidden = false;
      }
      if (b.hasAttribute('data-esci')) { memoria.togli('demo_entrato'); location.hash = '#/accesso'; }
    });
  },
};
