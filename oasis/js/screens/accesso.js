// ACCESSO · SOLO DEMO.
// Non è un sistema di autenticazione: i campi sono disattivati, nessuna credenziale viene letta,
// controllata o salvata, nessun account viene creato, e i codici personali attuali non si usano.
// Il pulsante «Entra nella demo» ricorda solo che la demo è stata aperta (oasis_demo_entrato).
// Direzione approvata per dopo: soluzione interna con nome utente e password, poi passkey.
import { t, lingua, impostaLingua } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { memoria } from '../core/store.js';
import { ICONE } from '../ui/icone.js';

export default {
  titolo: 'login_titolo',
  async disegna() {
    const l = lingua();
    return `<div class="accesso">
      <div class="accesso-lingue" role="group" aria-label="${esc(t('cambia_lingua'))}">${['it', 'en'].map(x => `<button type="button" data-lingua-accesso="${x}" aria-pressed="${x === l}" lang="${x}">${x.toUpperCase()}</button>`).join('')}</div>
      <div class="accesso-marchio"><img src="assets/oasis-marchio.png" alt="OASIS Elite Performance" class="accesso-scritta" width="568" height="120"></div>
      <section class="accesso-scheda" aria-labelledby="titolo-accesso">
        <span class="demo-bollino">${esc(t('demo_bollino'))}</span>
        <h1 id="titolo-accesso">${esc(t('login_titolo'))}</h1>
        <p class="avviso-accesso" role="note">${ICONE.info}${esc(t('login_demo_avviso'))}</p>
        <label class="campo"><span>${esc(t('login_utente'))}</span><input type="text" disabled placeholder="${esc(t('login_non_attivo'))}" autocomplete="off"></label>
        <label class="campo"><span>${esc(t('login_password'))}</span><input type="text" disabled placeholder="${esc(t('login_non_attivo'))}" autocomplete="off"></label>
        <button type="button" class="btn btn-primario largo" data-entra>${esc(t('login_entra_demo'))}</button>
        <button type="button" class="btn btn-secondario largo" disabled>${ICONE.impronta}${esc(t('login_passkey'))}</button>
        <p class="piccolo muto centrato">${esc(t('login_passkey_nota'))}</p>
      </section>
      <p class="accesso-piede">${esc(t('login_piede'))}</p>
    </div>`;
  },
  collega(pagina) {
    pagina.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.linguaAccesso) return impostaLingua(b.dataset.linguaAccesso);
      if (b.hasAttribute('data-entra')) { memoria.scrivi('demo_entrato', true); location.hash = '#/oggi'; }
    });
  },
};
