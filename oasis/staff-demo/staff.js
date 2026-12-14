// GESTIONALE QUESTIONARI · pagina staff DIMOSTRATIVA.
// Filtri (giocatore, periodo, tipo, fonte), riepilogo per giocatore, anteprima delle tabelle,
// Body Map con il numero di segnalazioni, sblocco degli RPE in ritardo, esportazione Excel e CSV.
// Permessi per ruolo: js/questionari/accesso.js (datiPerRuolo). La pagina legge SOLO da lì: un ruolo senza
// Body Map non riceve le zone, quindi non può mostrarle né esportarle. Ruolo simulato da un menu.
import { store } from '../js/core/store.js';
import { esc, oggiIso, oraAdesso, piuGiorni, fissaOggi, fissaOra, dataCompleta, numero } from '../js/core/format.js';
import { GIOCATORI_DEMO, giocatore, seduteDelGiorno, statoSedute, sbloccaRpe, GIORNI_OASIS, GIORNI_STORICO } from '../js/questionari/archivio-demo.js';
import { datiPerRuolo, permessiEffettivi } from '../js/questionari/accesso.js';
import { creaEventi } from '../js/data/demo/dati-demo.js';
import { PERMESSI, puoEsportare, puoVedere, preparaTabelle, tabelleVista, foglioInfo, xlsx, csv, scarica } from '../js/questionari/esporta.js';
import { creaBodyMap } from '../js/questionari/bodymap.js';
import { tabellaCorrispondenza, zona, nomeAnatomico, REGIONI, ESEMPI_CALCIO, NOTE_NOMI, DISTRETTI } from '../js/questionari/bodymap-dati.js';

// 14/12/2026: pagina DIMOSTRATIVA solo sul PC. Sul sito pubblicato non disegna nulla (nessuna demo in produzione).
if (!['127.0.0.1', 'localhost'].includes(location.hostname)) {
  document.getElementById('staff').textContent = 'Pagina dimostrativa disponibile solo sul PC di sviluppo.';
  throw new Error('demo staff: solo in locale');
}
// la pagina staff è in italiano; non si cambia la lingua salvata dell'atleta (stesso browser)
store.set({ lingua: 'it' });
const qs = new URLSearchParams(location.search);
fissaOggi(qs.get('oggi')); fissaOra(qs.get('ora'));

const radice = document.getElementById('staff');
// permessi.morning: autorizzazione al Morning del ruolo Tecnico (scelta dell'Admin; matrice approvata il 08/12/2026)
const f = { ruolo: 'admin', permessi: { morning: true }, dal: piuGiorni(oggiIso(), -13), al: oggiIso(), giocatori: [], tipo: 'tutti', fonte: 'oasis', revisioni: 'valide' };
const scelti = () => (f.ruolo === 'tecnico' ? f.permessi : null);
let foglioAttivo = null;

const formatoCella = (v, tipo) => {
  if (v === null || v === undefined || v === '') return '<span class="muto">—</span>';
  if (tipo === 'data') return esc(dataCompleta(String(v).slice(0, 10)));
  if (tipo === 'dataora') return esc(dataCompleta(String(v).slice(0, 10)) + ' ' + String(v).slice(11, 16));
  if (tipo === 'numero' && typeof v === 'number') return esc(numero(v, Number.isInteger(v) ? 0 : 1));
  return esc(v);
};
function tabella(foglio, max = 40) {
  const righe = foglio.righe.slice(-max).reverse();
  return `<div class="s-tabella-box"><table class="s-tabella"><thead><tr>${foglio.colonne.map(c => `<th scope="col">${esc(c.titolo)}</th>`).join('')}</tr></thead>
    <tbody>${righe.map(r => `<tr>${foglio.colonne.map(c => `<td class="${c.tipo === 'numero' ? 'num' : ''}">${formatoCella(r[c.k], c.tipo)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${foglio.colonne.length}" class="muto">Nessuna riga con questi filtri.</td></tr>`}</tbody></table></div>
    ${foglio.righe.length > max ? `<p class="s-nota">Anteprima delle ultime ${max} righe su ${foglio.righe.length}${puoEsportare(f.ruolo, scelti()) ? ": l'esportazione le contiene tutte" : ''}.</p>` : ''}`;
}

function sezioneSblocchi() {
  const oggi = oggiIso();
  const sedute = seduteDelGiorno(creaEventi(oggi), oggi);
  if (!sedute.length) return '<p class="muto">Oggi non ci sono sedute con RPE.</p>';
  const tab = datiPerRuolo(f.ruolo, { dal: oggi, al: oggi }, scelti()).oasis;
  const sblocco = permessiEffettivi(f.ruolo, scelti()).sblocco;
  const righe = GIOCATORI_DEMO.flatMap(g => {
    const compilate = new Set(tab.questionari.filter(q => q.tipo === 'rpe' && q.giocatore_id === g.id).map(q => q.seduta_id));
    const sbloccate = new Set(tab.sblocchi_rpe.filter(s => s.giocatore_id === g.id).map(s => s.seduta_id));
    return statoSedute(sedute, oraAdesso(), compilate, sbloccate).map(x => ({ g, ...x }));
  });
  const testo = { compilata: 'Compilato', aperta: 'Aperto', non_aperta: 'Non ancora aperto', chiusa: 'Scaduto', sbloccata: 'Sbloccato' };
  return `<p class="s-nota">Ora della demo: ${esc(oraAdesso())}. Le sedute di oggi chiudono l'RPE 2 ore dopo la fine; dopo serve lo sblocco (solo Admin).</p>
    <div class="s-tabella-box"><table class="s-tabella"><thead><tr><th>Giocatore</th><th>Seduta</th><th>Finestra RPE</th><th>Stato</th><th></th></tr></thead><tbody>
    ${righe.map(r => `<tr><td>${esc(r.g.cognome)}</td><td>${esc(r.seduta.ora)} ${esc(r.seduta.titolo.it)}</td><td>${esc(r.seduta.apertura)}–${esc(r.seduta.scadenza)}</td>
      <td><span class="s-stato s-${r.stato}">${testo[r.stato]}</span></td>
      <td>${r.stato === 'chiusa' && sblocco ? `<button type="button" class="btn btn-secondario s-piccolo" data-sblocca="${esc(r.g.id)}|${esc(r.seduta.id)}">Sblocca</button>` : ''}</td></tr>`).join('')}
    </tbody></table></div>`;
}

const conta = (righe, chiave) => { const c = {}; righe.forEach(r => { const k = chiave(r); if (k) c[k] = (c[k] || 0) + 1; }); return Object.entries(c).sort((a, b) => b[1] - a[1]); };
const tabellina = (v, vuoto) => (v.length ? `<table class="s-tabella"><tbody>${v.map(([k, n]) => `<tr><td>${esc(k)}</td><td class="num">${n}</td></tr>`).join('')}</tbody></table>` : `<p class="muto">${vuoto}</p>`);

function sezioneMappa(tab) {
  const zone = tab.zone_bodymap;
  const nonCerte = zone.filter(z => !z.valore_storico).length;
  return `<section class="riquadro s-mappa"><h2>Body Map · segnalazioni nel periodo</h2>
    <p class="s-nota">${zone.length} zone in ${new Set(zone.map(z => z.questionario_id)).size} questionari (solo versioni valide). Colore più scuro = più segnalazioni. Tocca una parte del corpo per vedere le zone nel dettaglio.</p>
    <div class="s-mappa-griglia"><div data-mappa-staff></div>
    <div class="s-mappa-tabelle">
      <h3>Zone anatomiche più segnalate</h3>${tabellina(conta(zone, z => `${nomeAnatomico(zona(z.codice))} · ${z.lato}`).slice(0, 12), 'Nessuna zona nel periodo.')}
      <h3>Per regione anatomica</h3>${tabellina(conta(zone, z => REGIONI[zona(z.codice).regione].it), 'Nessuna zona nel periodo.')}
      <h3>Per categoria storica equivalente (certe e operative)</h3>${tabellina(conta(zone, z => z.valore_storico), 'Nessuna zona con categoria storica.')}
      ${nonCerte ? `<p class="s-nota">${nonCerte} zone senza categoria storica: restano con il loro codice anatomico (vedi la tabella di corrispondenza).</p>` : ''}
    </div></div></section>`;
}

function sezioneCorrispondenza() {
  const righe = tabellaCorrispondenza();
  const stati = conta(righe, r => r.stato);
  return `<details class="riquadro s-corrispondenza"><summary>Tabella di corrispondenza: ${righe.length} zone con lato → 12 categorie storiche</summary>
    <p class="s-nota">${stati.map(([k, n]) => `${esc(k)}: ${n}`).join(' · ')}. Il valore storico si scrive per le corrispondenze certe e per le mappature operative approvate il 08/12/2026 (convenzioni di lavoro, non classificazioni cliniche); negli altri casi resta il codice anatomico e, se c'è, la proposta da decidere.</p>
    <div class="s-tabella-box"><table class="s-tabella"><thead><tr><th>Codice</th><th>Regione</th><th>Nome anatomico</th><th>Nome per l'atleta</th><th>Vista</th><th>Lato</th><th>Corrispondenza</th><th>Valore storico</th><th>Proposta</th></tr></thead><tbody>
    ${righe.map(r => `<tr><td><code>${esc(r.codice)}</code></td><td>${esc(r.regione)}</td><td>${esc(r.sottoregione)}</td><td>${esc(r.atleta)}</td><td>${esc(r.viste)}</td><td>${esc(r.lato)}</td>
      <td><span class="s-corr s-corr-${esc(r.stato_k)}">${esc(r.stato)}</span></td><td>${esc(r.valore_storico)}</td><td>${esc(r.proposta)}</td></tr>`).join('')}
    </tbody></table></div>
    <h3>Esempi calcistici del brief</h3>
    <div class="s-tabella-box"><table class="s-tabella"><thead><tr><th>Nome</th><th>Codice</th><th>Categoria storica attesa</th></tr></thead><tbody>
    ${ESEMPI_CALCIO.map(([n, c, d]) => `<tr><td>${esc(n)}</td><td><code>${esc(c)}</code></td><td>${d ? esc(DISTRETTI.find(x => x.codice === d)?.nome.it || d) + ' (DX e SX)' : '<span class="muto">nessuna</span>'}</td></tr>`).join('')}
    </tbody></table></div>
    <h3>Note sui nomi</h3><ul class="s-note">${Object.entries(NOTE_NOMI).map(([k, v]) => `<li><b>${esc(k)}</b>: ${esc(v)}</li>`).join('')}</ul>
  </details>`;
}

function disegna() {
  const p = permessiEffettivi(f.ruolo, scelti());
  // consultazione e esportazione sono due permessi distinti (accesso.js): lo Staff consulta il Morning ma non esporta
  const ammesso = puoVedere(f.ruolo, scelti());
  const esporta = puoEsportare(f.ruolo, scelti());
  let fogli = [], errore = null;
  try { fogli = ammesso ? tabelleVista(f) : []; } catch (e) { errore = e; }
  if (!fogli.find(x => x.nome === foglioAttivo)) foglioAttivo = fogli[0]?.nome || null;
  const attivo = fogli.find(x => x.nome === foglioAttivo);
  // Body Map del periodo: solo versioni valide; per i ruoli senza «zone» l'accesso non restituisce righe
  const tabOasis = ammesso && f.fonte === 'oasis' && p.zone ? datiPerRuolo(f.ruolo, { dal: f.dal, al: f.al, giocatori: f.giocatori.length ? f.giocatori : null, soloValide: true }, scelti()).oasis : null;

  radice.innerHTML = `<header class="s-testa">
      <img src="../assets/oep-simbolo.png" alt="" width="34" height="32">
      <div><b>OASIS · Gestionale questionari</b><small>Morning Wellness, Body Map, RPE</small></div>
      <span class="demo-bollino">DEMO</span>
      <label class="s-ruolo">Ruolo simulato
        <select data-f="ruolo">${Object.entries(PERMESSI).map(([k, v]) => `<option value="${k}" ${f.ruolo === k ? 'selected' : ''}>${esc(v.nome)}</option>`).join('')}</select></label>
    </header>
    <main class="s-corpo">
      <p class="nota-demo"><span class="bollino-mini">DEMO</span>Dati inventati (8 giocatori fittizi). OASIS «in uso» da ${GIORNI_OASIS} giorni, prima ${GIORNI_STORICO} giorni di storico precedente nel formato del foglio attuale. Le compilazioni fatte nell'app atleta di questo browser compaiono qui (Rinaldi). <a href="../#/oggi">Apri l'app atleta</a></p>
      ${f.ruolo === 'tecnico' ? `<fieldset class="riquadro s-scelti"><legend>Ruolo Tecnico: autorizzazione scelta dall'Admin</legend>
        <label class="s-chip"><input type="checkbox" data-permesso="morning" ${f.permessi.morning ? 'checked' : ''}><span>Morning Wellness autorizzato</span></label>
        <p class="muto">Il Tecnico vede sonno, recupero, indolenzimento e motivazione; mai il dettaglio anatomico, il dolore sì/no, il Dolore traumatico né la readiness individuale. Esporta senza i dati sanitari.</p></fieldset>` : ''}
      ${!ammesso ? `<section class="riquadro s-negato" role="alert"><h2>Accesso negato</h2><p>Questionari ed esportazione sono riservati allo staff autorizzato. L'atleta vede solo l'esito del suo invio e la readiness.</p></section>` : `
      <section class="riquadro s-filtri" aria-label="Filtri">
        <label>Dal <input type="date" data-f="dal" value="${esc(f.dal)}"></label>
        <label>Al <input type="date" data-f="al" value="${esc(f.al)}"></label>
        <label>Tipo <select data-f="tipo">${[['tutti', 'Tutti'], ['morning', 'Morning Wellness'], ['rpe', 'RPE']].map(([k, v]) => `<option value="${k}" ${f.tipo === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Invii corretti <select data-f="revisioni">${[['valide', 'Solo la versione valida'], ['tutte', 'Tutti gli invii (anche quelli corretti)']].map(([k, v]) => `<option value="${k}" ${f.revisioni === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Fonte <select data-f="fonte">${[['oasis', 'Nuove compilazioni OASIS'], ['storico', 'Storico precedente'], ['unificata', 'Vista unificata (sola lettura)']].map(([k, v]) => `<option value="${k}" ${f.fonte === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <fieldset class="s-giocatori"><legend>Giocatori ${f.giocatori.length ? `(${f.giocatori.length})` : '(tutti)'}</legend>
          ${GIOCATORI_DEMO.map(g => `<label class="s-chip"><input type="checkbox" data-giocatore="${g.id}" ${f.giocatori.includes(g.id) ? 'checked' : ''}><span>${esc(g.cognome)} <small>${esc(g.ruolo)}</small></span></label>`).join('')}
        </fieldset>
        <p class="s-permessi"><b>${esc(p.nome)}</b> vede: ${[p.morning && 'Morning', p.zone && 'Body Map', p.rpe && 'RPE', p.storico && 'storico', p.sblocco && 'sblocco RPE'].filter(Boolean).join(' · ')}${!p.zone ? ' — <i>niente zone del dolore</i>' : ''}${!p.rpe ? ' — <i>niente RPE</i>' : ''}${!p.sanitari ? ' — <i>niente dolore sì/no, Dolore traumatico né readiness individuale</i>' : ''}. Esportazione: <b>${{ tutto: 'completa', non_sanitari: 'senza dati sanitari', no: 'non consentita' }[p.esporta] || 'non consentita'}</b>. <span class="muto">Il filtro è applicato ai dati (accesso.js), non solo alla pagina.</span></p>
      </section>

      <section class="riquadro s-esporta">
        <h2>Esportazione</h2>
        ${errore ? `<p class="s-errore">${esc(errore.message)}</p>` : ''}
        ${!esporta ? `<p class="s-negato-breve" role="note">Esportazione non consentita al ruolo ${esc(p.nome)}: i dati si consultano solo in questa pagina.</p>` : `
        ${p.esporta === 'non_sanitari' ? '<p class="s-nota">Il file esclude i dati sanitari (dolore, zone, natura del fastidio, Dolore traumatico, readiness individuale, storico delle segnalazioni).</p>' : ''}
        <div class="s-azioni">
          <button type="button" class="btn btn-primario" data-xlsx ${fogli.length ? '' : 'disabled'}>Scarica Excel (.xlsx)</button>
          ${fogli.map(x => `<button type="button" class="btn btn-secondario" data-csv="${esc(x.nome)}">CSV · ${esc(x.nome)} (${x.righe.length})</button>`).join('')}
        </div>
        <p class="s-nota">Excel: i fogli elencati qui sotto (per chi vede la Body Map anche «BodyMap», una riga per zona) e, secondo la fonte, storico e vista unificata; in più «Info» con filtri, ruolo e regole. CSV per Excel italiano (separatore «;», decimali con la virgola, UTF-8).</p>`}
      </section>

      <section class="riquadro">
        <div class="s-schede" role="tablist">${fogli.map(x => `<button type="button" role="tab" data-foglio="${esc(x.nome)}" aria-selected="${x.nome === foglioAttivo}">${esc(x.nome)} <small>${x.righe.length}</small></button>`).join('')}</div>
        ${attivo ? tabella(attivo) : '<p class="muto">Nessuna tabella per questa combinazione.</p>'}
      </section>

      ${tabOasis ? sezioneMappa(tabOasis) : ''}

      ${p.rpe ? `<section class="riquadro"><h2>RPE di oggi · sblocco delle compilazioni in ritardo</h2>${sezioneSblocchi()}</section>` : ''}

      ${p.zone ? sezioneCorrispondenza() : ''}`}
    </main>`;

  if (tabOasis) {
    const conteggi = {}; tabOasis.zone_bodymap.forEach(z => { conteggi[z.codice_completo] = (conteggi[z.codice_completo] || 0) + 1; });
    creaBodyMap(radice.querySelector('[data-mappa-staff]'), { staff: { conteggi } });
  }
  window.OASIS_STAFF = { fogli };   // per le prove automatiche
}

radice.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.f) f[el.dataset.f] = el.value;
  if (el.dataset.permesso) f.permessi[el.dataset.permesso] = el.checked;
  if (el.dataset.giocatore) f.giocatori = [...radice.querySelectorAll('[data-giocatore]:checked')].map(x => x.dataset.giocatore);
  disegna();
});
radice.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.foglio) { foglioAttivo = b.dataset.foglio; return disegna(); }
  if (b.dataset.sblocca) { if (!permessiEffettivi(f.ruolo, scelti()).sblocco) return; const [g, s] = b.dataset.sblocca.split('|'); sbloccaRpe(g, s, PERMESSI[f.ruolo].nome + ' (demo)'); return disegna(); }
  const quando = `${oggiIso()} ${oraAdesso()}`;
  const nomeBase = `${oggiIso()}_OASIS_Questionari_DEMO`;
  if (!puoEsportare(f.ruolo, scelti())) return;   // doppio controllo: anche preparaTabelle rifiuta
  if (b.hasAttribute('data-xlsx')) {
    const fogli = preparaTabelle(f);
    if (fogli.length) scarica(xlsx([foglioInfo(f, fogli, quando), ...fogli]), `${nomeBase}.xlsx`);
  }
  if (b.dataset.csv) {
    const foglio = preparaTabelle(f).find(x => x.nome === b.dataset.csv);
    scarica(new Blob([csv(foglio)], { type: 'text/csv;charset=utf-8' }), `${nomeBase}_${foglio.nome}.csv`);
  }
});

disegna();
export { giocatore };
