// PROGRAMMA: vista mese, settimana e giorno; dettaglio di ogni impegno.
// Pronto per il calendario unico: legge solo Evento (data/contratti.js), qualunque sia la fonte.
// Nessun collegamento a WhatsApp o Fixtur.es in questa fase.
import { t, tl } from '../core/i18n.js';
import { TIPI_EVENTO } from '../data/contratti.js';
import { esc, oggiIso, valida, piuGiorni, lunediDi, primoDelMese, piuMesi, daIso, isoDi, dataLunga, dataMedia, giornoSett,
  meseAnno, inizialiGiorni, intervallo } from '../core/format.js';
import { selettore, apriFoglio, vuoto } from '../ui/componenti.js';
import { ICONE } from '../ui/icone.js';
import { vai } from '../core/router.js';
import { titoloConStemmi } from '../ui/stemmi.js';

export const etichettaTipo = (tipo) => t('tipo_' + tipo);
const FONTI = { staff: 'fonte_staff', calendario_gare: 'fonte_calendario_gare', demo: 'fonte_demo' };

function rigaEvento(e) {
  return `<li><button type="button" class="evento tipo-${e.tipo}" data-evento="${esc(e.id)}">
    <span class="evento-ora">${e.ora ? esc(e.ora) : e.stato === 'da_confermare' ? '?' : '—'}</span>
    <span class="evento-barra" aria-hidden="true"></span>
    <span class="evento-cosa"><b>${titoloConStemmi(tl(e.titolo), 18)}</b><small>${esc(etichettaTipo(e.tipo))}${tl(e.luogo) ? ' · ' + esc(tl(e.luogo)) : ''}</small>
      ${e.stato === 'da_confermare' ? `<small class="da-confermare">${esc(t('ev_ora_da_confermare'))}</small>` : ''}</span>
    ${ICONE.destra}</button></li>`;
}

export function apriDettaglioEvento(e) {
  if (!e) return;
  const riga = (k, v, icona) => v ? `<div class="kv-riga">${icona ? `<span class="kv-icona" aria-hidden="true">${ICONE[icona]}</span>` : ''}<dt>${esc(t(k))}</dt><dd>${v}</dd></div>` : '';
  const ora = e.ora ? esc(e.ora) : esc(e.stato === 'da_confermare' ? t('ev_ora_da_confermare') : t('ev_tutto_il_giorno'));
  const agg = e.aggiornato ? esc(dataMedia(e.aggiornato.slice(0, 10)) + ' ' + e.aggiornato.slice(11, 16)) : '';
  apriFoglio(`<span class="etichetta-tipo tipo-${e.tipo}">${esc(etichettaTipo(e.tipo))}</span>
    <h2 class="foglio-titolo">${titoloConStemmi(tl(e.titolo), 26)}</h2>
    <dl class="kv">
      ${riga('ev_quando', esc(dataLunga(e.data)), 'programma')}
      ${riga('ev_ora', ora, 'orologio')}
      ${riga('ev_luogo', esc(tl(e.luogo)) + (e.campo ? ` · ${esc(t(e.campo === 'casa' ? 'ev_casa' : 'ev_trasferta'))}` : ''), 'luogo')}
      ${riga('ev_note', esc(tl(e.note)), 'nota')}
      ${riga('ev_fonte', esc(t(FONTI[e.fonte] || 'fonte_staff')) + (agg ? ` · ${esc(t('ev_aggiornato'))} ${agg}` : ''), 'info')}
    </dl>
    <button type="button" class="btn btn-primario largo" data-chiudi>${esc(t('chiudi'))}</button>`);
}

function legenda() {
  return `<details class="legenda" open><summary>${esc(t('legenda'))}</summary><ul>${TIPI_EVENTO.map(k => `<li><i class="pallino tipo-${k}" aria-hidden="true"></i>${esc(etichettaTipo(k))}</li>`).join('')}</ul></details>`;
}

const perGiorno = (eventi) => eventi.reduce((m, e) => ((m[e.data] = m[e.data] || []).push(e), m), {});

export default {
  titolo: 'n_programma',
  async disegna({ rotta, servizio }) {
    const oggi = oggiIso();
    const vista = ['mese', 'settimana', 'giorno'].includes(rotta.parametri.vista) ? rotta.parametri.vista : 'settimana';
    const giorno = valida(rotta.parametri.giorno) ? rotta.parametri.giorno : oggi;
    let dal, al, titolo, corpo;

    if (vista === 'mese') {
      const primo = primoDelMese(giorno), dopo = piuMesi(giorno, 1);
      dal = lunediDi(primo); al = piuGiorni(lunediDi(piuGiorni(dopo, -1)), 6);
    } else if (vista === 'settimana') {
      dal = lunediDi(giorno); al = piuGiorni(dal, 6);
    } else { dal = al = giorno; }

    const eventi = await servizio.eventi(dal, al);
    const mappa = perGiorno(eventi);

    if (vista === 'mese') {
      const mese = giorno.slice(0, 7);
      titolo = meseAnno(giorno);
      const celle = [];
      for (let d = dal; d <= al; d = piuGiorni(d, 1)) {
        const ev = mappa[d] || [];
        const n = ev.length;
        celle.push(`<button type="button" class="giorno-mese ${d.slice(0, 7) !== mese ? 'fuori' : ''} ${d === oggi ? 'oggi' : ''}" data-giorno="${d}" aria-pressed="${d === giorno}"
          aria-label="${esc(dataLunga(d))}${n ? ', ' + esc(n === 1 ? t('evento_1') : t('eventi_n', { n })) : ''}">
          <span class="num">${daIso(d).getDate()}</span><span class="segni">${ev.slice(0, 3).map(e => `<i class="tipo-${e.tipo}"></i>`).join('')}</span></button>`);
      }
      const delGiorno = mappa[giorno] || [];
      corpo = `<div class="programma-mese">
        <div class="riquadro mese"><div class="mese-testa" aria-hidden="true">${inizialiGiorni().map(g => `<span>${esc(g)}</span>`).join('')}</div>
          <div class="mese-griglia">${celle.join('')}</div></div>
        <section class="riquadro"><header class="riquadro-testa"><h2>${esc(dataMedia(giorno))}</h2>
          <a class="link" href="#/programma?vista=giorno&giorno=${giorno}">${esc(t('vista_giorno'))}</a></header>
          ${delGiorno.length ? `<ul class="lista-eventi">${delGiorno.map(rigaEvento).join('')}</ul>` : vuoto(t('nessun_evento_giorno'))}</section>
      </div>`;
    } else if (vista === 'settimana') {
      titolo = intervallo(dal, al);
      const giorni = Array.from({ length: 7 }, (_, i) => piuGiorni(dal, i));
      corpo = `<div class="settimana">${giorni.map(d => {
        const ev = mappa[d] || [];
        return `<section class="giorno-sett ${d === oggi ? 'oggi' : ''}" aria-label="${esc(dataLunga(d))}">
          <a class="giorno-sett-testa" href="#/programma?vista=giorno&giorno=${d}"><span>${esc(giornoSett(d))}</span><b>${daIso(d).getDate()}</b>${d === oggi ? `<small>${esc(t('oggi_etichetta'))}</small>` : ''}</a>
          ${ev.length ? `<ul class="lista-eventi">${ev.map(rigaEvento).join('')}</ul>` : `<p class="muto piccolo">${esc(t('nessun_evento_giorno'))}</p>`}
        </section>`;
      }).join('')}</div>`;
    } else {
      titolo = dataLunga(giorno);
      const ev = mappa[giorno] || [];
      corpo = `<section class="riquadro giorno-vista">${ev.length ? `<ol class="linea-tempo">${ev.map(e => `<li class="tipo-${e.tipo}">
        <span class="lt-ora">${esc(e.ora || '—')}</span>
        <button type="button" class="lt-scheda" data-evento="${esc(e.id)}">
          <span class="etichetta-tipo tipo-${e.tipo}">${esc(etichettaTipo(e.tipo))}</span>
          <b>${titoloConStemmi(tl(e.titolo), 20)}</b>
          ${tl(e.luogo) ? `<span class="lt-riga">${ICONE.luogo}${esc(tl(e.luogo))}</span>` : ''}
          ${tl(e.note) ? `<span class="lt-riga">${ICONE.nota}${esc(tl(e.note))}</span>` : ''}
          ${e.stato === 'da_confermare' ? `<span class="da-confermare">${esc(t('ev_ora_da_confermare'))}</span>` : ''}
        </button></li>`).join('')}</ol>` : vuoto(t('nessun_evento_giorno'))}</section>`;
    }

    const passo = { mese: 'mese', settimana: 'settimana', giorno: 'giorno' }[vista];
    return `<div class="testa-sezione"><h1>${esc(t('prog_titolo'))}</h1>
        ${selettore('vista', [['mese', t('vista_mese')], ['settimana', t('vista_settimana')], ['giorno', t('vista_giorno')]], vista, t('prog_titolo'))}</div>
      <div class="naviga-periodo" data-passo="${passo}" data-giorno="${giorno}">
        <button type="button" class="btn-icona" data-sposta="-1" aria-label="${esc(t('precedente'))}">${ICONE.sinistra}</button>
        <h2 class="periodo">${esc(titolo)}</h2>
        <button type="button" class="btn-icona" data-sposta="1" aria-label="${esc(t('successivo'))}">${ICONE.destra}</button>
        <button type="button" class="btn btn-secondario piccolo" data-sposta="0" ${giorno === oggi ? 'disabled' : ''}>${esc(t('vai_oggi'))}</button>
      </div>
      ${corpo}
      ${legenda()}`;
  },
  collega(pagina, { rotta, servizio }) {
    const vista = ['mese', 'settimana', 'giorno'].includes(rotta.parametri.vista) ? rotta.parametri.vista : 'settimana';
    const giorno = valida(rotta.parametri.giorno) ? rotta.parametri.giorno : oggiIso();
    pagina.addEventListener('click', async (e) => {
      const v = e.target.closest('[data-vista]');
      if (v) return vai('programma', [], { vista: v.dataset.vista, giorno });
      const s = e.target.closest('[data-sposta]');
      if (s) {
        const n = Number(s.dataset.sposta);
        const nuovo = n === 0 ? oggiIso() : vista === 'mese' ? (() => { const d = daIso(piuMesi(giorno, n)); return isoDi(d); })()
          : piuGiorni(giorno, n * (vista === 'settimana' ? 7 : 1));
        return vai('programma', [], { vista, giorno: nuovo });
      }
      const g = e.target.closest('[data-giorno]');
      if (g && g.classList.contains('giorno-mese')) return vai('programma', [], { vista, giorno: g.dataset.giorno });
      const ev = e.target.closest('[data-evento]');
      if (ev) {
        const lista = await servizio.eventi(lunediDi(piuGiorni(giorno, -40)), piuGiorni(giorno, 45));
        apriDettaglioEvento(lista.find(x => x.id === ev.dataset.evento));
      }
    });
  },
};
