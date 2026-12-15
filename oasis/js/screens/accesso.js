// ACCESSO.
// DEMO: non è un sistema di autenticazione: i campi sono disattivati, nessuna credenziale viene letta,
// controllata o salvata, nessun account viene creato, e i codici personali attuali non si usano.
// Il pulsante «Entra nella demo» ricorda solo che la demo è stata aperta (oasis_demo_entrato).
// REALE (?dati=reale, provato solo in locale): il telefono si collega con il codice MONOUSO dato dallo staff;
// il server restituisce un token del dispositivo (unica cosa salvata). Il vecchio ?c= non vale come accesso.
import { t, lingua, impostaLingua } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { memoria } from '../core/store.js';
import { ICONE } from '../ui/icone.js';
import { eDemo } from '../data/servizio.js';
import { attivaTelefono, indirizzoApi, eProvaLocale } from '../data/real/servizio-reale.js';

const lingue = (l) => `<div class="accesso-lingue" role="group" aria-label="${esc(t('cambia_lingua'))}">${['it', 'en'].map(x => `<button type="button" data-lingua-accesso="${x}" aria-pressed="${x === l}" lang="${x}">${x.toUpperCase()}</button>`).join('')}</div>`;
const marchio = `<div class="accesso-marchio"><img src="assets/oasis-marchio.png" alt="OASIS Elite Performance" class="accesso-scritta" width="568" height="120"></div>`;

function schedaDemo() {
  return `<section class="accesso-scheda" aria-labelledby="titolo-accesso">
        <span class="demo-bollino">${esc(t('demo_bollino'))}</span>
        <h1 id="titolo-accesso">${esc(t('login_titolo'))}</h1>
        <p class="avviso-accesso" role="note">${ICONE.info}${esc(t('login_demo_avviso'))}</p>
        <label class="campo"><span>${esc(t('login_utente'))}</span><input type="text" disabled placeholder="${esc(t('login_non_attivo'))}" autocomplete="off"></label>
        <label class="campo"><span>${esc(t('login_password'))}</span><input type="text" disabled placeholder="${esc(t('login_non_attivo'))}" autocomplete="off"></label>
        <button type="button" class="btn btn-primario largo" data-entra>${esc(t('login_entra_demo'))}</button>
        <button type="button" class="btn btn-secondario largo" disabled>${ICONE.impronta}${esc(t('login_passkey'))}</button>
        <p class="piccolo muto centrato">${esc(t('login_passkey_nota'))}</p>
      </section>
      <p class="accesso-piede">${esc(t('login_piede'))}</p>`;
}

let messaggio = '';   // es. «collegamento non più valido», mostrato una volta
export const segnalaScollegato = () => { messaggio = 'att_scollegato'; };
// (fase 22) codice letto dal QR del tagliando (…/oasis/#codice=XXXXX-XXXXX): resta SOLO in memoria, mai salvato sul telefono;
// main.js toglie subito il frammento dalla barra degli indirizzi e dalla cronologia. Il collegamento resta quello di sempre.
let codiceQr = '';
export const impostaCodiceQr = (k) => { codiceQr = k; };
export const codiceQrInAttesa = () => !!codiceQr;

function schedaReale() {
  const configurata = !!indirizzoApi();
  return `<form class="accesso-scheda" aria-labelledby="titolo-accesso" novalidate>
        ${eProvaLocale() ? `<span class="demo-bollino">${esc(t('reale_bollino'))}</span>` : ''}
        <h1 id="titolo-accesso">${esc(t('att_titolo'))}</h1>
        <p>${esc(t(configurata ? 'att_testo' : 'att_non_configurato'))}</p>
        ${configurata ? `
        <label class="campo"><span>${esc(t('att_codice'))}</span>
          <input type="text" name="codice" inputmode="text" autocapitalize="characters" autocomplete="one-time-code" spellcheck="false"
            maxlength="16" placeholder="XXXXX-XXXXX" required aria-describedby="esito-accesso" value="${esc(codiceQr)}"></label>
        ${codiceQr ? `<p class="piccolo muto">${esc(t('att_codice_qr'))}</p>` : ''}
        <p id="esito-accesso" class="piccolo esito-modulo" data-tipo="errore" role="alert">${messaggio ? esc(t(messaggio)) : ''}</p>
        <button type="submit" class="btn btn-primario largo">${esc(t('att_collega'))}</button>
        <p class="piccolo muto">${esc(t('att_privacy'))}</p>` : ''}
      </form>`;
}

export default {
  titolo: 'login_titolo',
  async disegna() {
    return `<div class="accesso">${lingue(lingua())}${marchio}${eDemo() ? schedaDemo() : schedaReale()}</div>`;
  },
  collega(pagina) {
    pagina.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.linguaAccesso) return impostaLingua(b.dataset.linguaAccesso);
      if (b.hasAttribute('data-entra')) { memoria.scrivi('demo_entrato', true); location.hash = '#/oggi'; }
    });
    const form = pagina.querySelector('form.accesso-scheda');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const campo = form.querySelector('[name=codice]'), bottone = form.querySelector('[type=submit]'), esito = form.querySelector('#esito-accesso');
      if (!campo.value.trim()) { campo.focus(); return; }
      bottone.disabled = true; bottone.textContent = t('att_in_corso'); esito.textContent = '';
      try {
        await attivaTelefono(campo.value);
        messaggio = ''; codiceQr = '';
        location.replace(location.pathname + location.search + '#/oggi');
        location.reload();   // si riparte con il profilo dell'atleta collegato
      } catch (err) {
        esito.textContent = t(err.codice === 'TROPPI_TENTATIVI' ? 'att_errore_tentativi' : err.codice === 'RETE' ? 'att_errore_rete' : 'att_errore_codice');
        bottone.disabled = false; bottone.textContent = t('att_collega');
        campo.select();
      }
    });
  },
};
