// ACCESSO.
// DEMO: non è un sistema di autenticazione: i campi sono disattivati, nessuna credenziale viene letta,
// controllata o salvata, nessun account viene creato, e i codici personali attuali non si usano.
// Il pulsante «Entra nella demo» ricorda solo che la demo è stata aperta (oasis_demo_entrato).
// REALE (?dati=reale, provato solo in locale): il telefono si collega con il codice MONOUSO dato dallo staff;
// il server restituisce un token del dispositivo (unica cosa salvata). Il vecchio ?c= non vale come accesso.
// (fase 23) PASSKEY: la prima volta il codice registra anche una passkey sul telefono; le volte dopo si entra con
// «Entra con passkey» (impronta, volto o PIN verificati dal telefono). Se il browser non supporta le passkey, o
// l'atleta annulla, resta il collegamento con il solo codice, salvo che l'Admin l'abbia chiuso («solo passkey»).
import { t, lingua, impostaLingua, LINGUE_DISPONIBILI, bandiera } from '../core/i18n.js';
import { esc } from '../core/format.js';
import { memoria } from '../core/store.js';
import { ICONE } from '../ui/icone.js';
import { eDemo } from '../data/servizio.js';
import { attivaTelefono, collegaConPasskey, entraConPasskey, indirizzoApi, eProvaLocale } from '../data/real/servizio-reale.js';
import { passkeyDisponibili } from '../core/webauthn.js';

const lingue = (l) => `<div class="accesso-lingue" role="group" aria-label="${esc(t('cambia_lingua'))}">${LINGUE_DISPONIBILI.map(x => `<button type="button" data-lingua-accesso="${x}" aria-pressed="${x === l}" lang="${x}" title="${esc(t('lingua_' + x))}" aria-label="${esc(t('lingua_' + x))}">${bandiera(x)}</button>`).join('')}</div>`;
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

// testi degli errori (codici del server e del browser)
const ERRORI = { TROPPI_TENTATIVI: 'att_errore_tentativi', RETE: 'att_errore_rete', PK_ANNULLATA: 'pk_annullata', PK_GIA_PRESENTE: 'pk_gia_presente',
  PK_NON_SUPPORTATA: 'pk_non_supportata', PK_ERRORE: 'pk_errore', PASSKEY_REVOCATA: 'pk_revocata', PASSKEY_NON_VALIDA: 'pk_non_valida',
  SFIDA_NON_VALIDA: 'pk_tempo', SOLO_PASSKEY: 'pk_solo_passkey', PASSKEY_GIA_REGISTRATA: 'pk_gia_presente', TROPPE_RICHIESTE: 'att_errore_tentativi' };
const testoErrore = (codice, difetto = 'att_errore_codice') => t(ERRORI[codice] || difetto);

function schedaReale() {
  const configurata = !!indirizzoApi(), pk = passkeyDisponibili();
  return `<form class="accesso-scheda" aria-labelledby="titolo-accesso" novalidate>
        ${eProvaLocale() ? `<span class="demo-bollino">${esc(t('reale_bollino'))}</span>` : ''}
        <h1 id="titolo-accesso">${esc(t(pk && configurata ? 'pk_titolo' : 'att_titolo'))}</h1>
        ${configurata && pk ? `
        <p>${esc(t('pk_entra_testo'))}</p>
        <button type="button" class="btn btn-primario largo" data-entra-passkey>${ICONE.impronta}${esc(t('pk_entra'))}</button>
        <h2 class="accesso-sottotitolo">${esc(t('pk_prima_volta'))}</h2>` : ''}
        <p>${esc(t(configurata ? (pk ? 'pk_codice_testo' : 'att_testo') : 'att_non_configurato'))}</p>
        ${configurata && !pk ? `<p class="avviso-accesso" role="note">${ICONE.info}${esc(t('pk_non_supportata'))}</p>` : ''}
        ${configurata ? `
        <label class="campo"><span>${esc(t('att_codice'))}</span>
          <input type="text" name="codice" inputmode="text" autocapitalize="characters" autocomplete="one-time-code" spellcheck="false"
            maxlength="16" placeholder="XXXXX-XXXXX" required aria-describedby="esito-accesso" value="${esc(codiceQr)}"></label>
        ${codiceQr ? `<p class="piccolo muto">${esc(t('att_codice_qr'))}</p>` : ''}
        <p id="esito-accesso" class="piccolo esito-modulo" data-tipo="errore" role="alert">${messaggio ? esc(t(messaggio)) : ''}</p>
        <button type="submit" class="btn ${pk ? 'btn-secondario' : 'btn-primario'} largo" data-testo="${esc(t(pk ? 'pk_collega' : 'att_collega'))}">${esc(t(pk ? 'pk_collega' : 'att_collega'))}</button>
        ${pk ? `<button type="button" class="btn btn-testo largo" data-solo-codice hidden>${esc(t('pk_solo_codice'))}</button>
        <p class="piccolo muto">${esc(t('pk_privacy'))}</p>` : ''}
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
    if (!form) return;
    const campo = form.querySelector('[name=codice]'), bottone = form.querySelector('[type=submit]'), esito = form.querySelector('#esito-accesso');
    const soloCodice = form.querySelector('[data-solo-codice]'), entra = form.querySelector('[data-entra-passkey]');
    const fatto = () => {
      messaggio = ''; codiceQr = '';
      location.replace(location.pathname + location.search + '#/oggi');
      location.reload();   // si riparte con il profilo dell'atleta collegato
    };
    const occupato = (b, si, testo) => { if (!b) return; b.disabled = si; if (testo) b.textContent = testo; };
    // entrata con una passkey già registrata (nessun codice)
    entra?.addEventListener('click', async () => {
      const testo = entra.innerHTML;
      occupato(entra, true); esito.textContent = '';
      try { await entraConPasskey(); fatto(); }
      catch (err) { esito.textContent = testoErrore(err.codice, 'pk_non_valida'); entra.disabled = false; entra.innerHTML = testo; }
    });
    // collegamento con il codice: con la passkey se il browser la supporta, altrimenti (o su richiesta) solo con il codice
    const collega = async (conPasskey) => {
      if (!campo.value.trim()) { campo.focus(); return; }
      const b = conPasskey ? bottone : soloCodice;
      occupato(bottone, true); occupato(soloCodice, true); b.textContent = t('att_in_corso'); esito.textContent = '';
      try { await (conPasskey ? collegaConPasskey(campo.value) : attivaTelefono(campo.value)); fatto(); }
      catch (err) {
        esito.textContent = testoErrore(err.codice);
        // passkey annullata o non possibile su questo telefono: si può collegare con il solo codice (se l'Admin lo consente)
        if (soloCodice && conPasskey && ['PK_ANNULLATA', 'PK_NON_SUPPORTATA', 'PK_ERRORE'].includes(err.codice)) soloCodice.hidden = false;
        if (soloCodice && err.codice === 'SOLO_PASSKEY') soloCodice.hidden = true;
        occupato(bottone, false, bottone.dataset.testo); occupato(soloCodice, false, t('pk_solo_codice'));
        if (!String(err.codice).startsWith('PK_')) campo.select();
      }
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); collega(passkeyDisponibili()); });
    soloCodice?.addEventListener('click', () => collega(false));
  },
};
