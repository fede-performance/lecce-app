// MY PLAYER ID: anagrafica, GPS allenamento (seduta, settimana, mese, andamento), GPS gare, test VALD.
// Solo dati di prestazione del giocatore: nessun dato sanitario e nessun confronto con i compagni.
import { t, tl } from '../core/i18n.js';
import { esc, oggiIso, numero, differenza, percentuale, dataBreve, dataCompleta, dataMedia, giornoSett, lunediDi, piuGiorni,
  meseAnno, meseBreve } from '../core/format.js';
import { selettore, indicatore, riquadro, vuoto, avvisoDemo } from '../ui/componenti.js';
import { graficoBarre, graficoLinea } from '../ui/grafici.js';
import { ICONE } from '../ui/icone.js';
import { vai } from '../core/router.js';

const METRICHE = [
  { k: 'td_km', nome: 'm_td', breve: 'TD', u: 'u_km', dec: 2, decTot: 1 },
  { k: 'hsr_m', nome: 'm_hsr', breve: 'HSR', u: 'u_m', dec: 0 },
  { k: 'sprint_m', nome: 'm_sprint', breve: 'Sprint', u: 'u_m', dec: 0 },
  { k: 'acc_n', nome: 'm_acc', breve: 'Acc', u: '', dec: 0 },
  { k: 'dec_n', nome: 'm_dec', breve: 'Dec', u: '', dec: 0 },
  { k: 'vmax_kmh', nome: 'm_vmax', breve: 'Vmax', u: 'u_kmh', dec: 1, massimo: true },
  { k: 'player_load', nome: 'm_pl', breve: 'PL', u: '', dec: 0 },
];
const metrica = (k) => METRICHE.find(m => m.k === k) || METRICHE[0];
const unita = (m) => (m.u ? t(m.u) : '');
const media = (lista, k) => (lista.length ? lista.reduce((s, x) => s + x[k], 0) / lista.length : null);

function totali(sedute) {
  const o = { n: sedute.length };
  METRICHE.forEach(m => { o[m.k] = sedute.length ? (m.massimo ? Math.max(...sedute.map(s => s[m.k])) : sedute.reduce((a, s) => a + s[m.k], 0)) : null; });
  return o;
}
const variazione = (ora, prima, testo) => {
  const p = percentuale(ora, prima);
  return p === null ? esc(t('vs_nessun_confronto')) : `<b>${differenza(p, 0)}%</b> ${esc(testo)}`;
};
const scegliMetrica = (attiva) => selettore('metrica', METRICHE.map(m => [m.k, m.breve]), attiva, t('scegli_metrica'));

// ── anagrafica
function cartaIdentita(p) {
  const v = (x, u = '') => (x === null || x === undefined || x === '' ? `<span class="da-inserire">${esc(t('da_inserire'))}</span>` : esc(x) + (u ? ' ' + u : ''));
  return `<section class="carta-id intera" aria-labelledby="nome-giocatore">
    <div class="carta-foto">${p.foto_url ? `<img src="${esc(p.foto_url)}" alt="">` : `<span class="iniziali" aria-hidden="true">${esc(p.nome[0] + p.cognome[0])}</span><small>${esc(t('id_foto_assente'))}</small>`}</div>
    <div class="carta-nome">
      <span class="carta-numero" aria-label="${esc(t('id_numero'))}">${p.numero ?? '—'}</span>
      <h1 id="nome-giocatore">${esc(p.nome)} <b>${esc(p.cognome)}</b></h1>
      <p>${p.ruolo ? esc(t('ruolo_' + p.ruolo)) + ` (${esc(p.ruolo)})` : v(null)}</p>
    </div>
    <dl class="carta-dati">
      <div><dt>${esc(t('id_nato'))}</dt><dd>${p.nascita ? esc(dataCompleta(p.nascita)) : v(null)}</dd></div>
      <div><dt>${esc(t('id_altezza'))}</dt><dd>${v(p.altezza_cm, 'cm')}</dd></div>
      <div><dt>${esc(t('id_peso'))}</dt><dd>${v(p.peso_kg, 'kg')}</dd></div>
      <div><dt>${esc(t('id_piede'))}</dt><dd>${p.piede ? esc(t('piede_' + p.piede)) : v(null)}</dd></div>
      <div><dt>${esc(t('id_numero'))}</dt><dd>${v(p.numero)}</dd></div>
      <div><dt>${esc(t('id_ruolo'))}</dt><dd>${v(p.ruolo)}</dd></div>
    </dl>
  </section>`;
}

// ── GPS allenamento
function vistaSeduta(sedute, par) {
  const ordinate = [...sedute].sort((a, b) => b.data.localeCompare(a.data));
  const s = ordinate.find(x => x.id === par.seduta) || ordinate[0];
  if (!s) return vuoto(t('nessun_dato'));
  const prima = ordinate.filter(x => x.md === s.md && x.data < s.data).slice(0, 4);
  const m = metrica(par.metrica);
  const ultime = ordinate.slice(0, 10).reverse();
  return `<div class="blocco-gps">
    <label class="campo-scelta"><span>${esc(t('scegli_seduta'))}</span>
      <select data-scegli="seduta">${ordinate.map(x => `<option value="${esc(x.id)}" ${x.id === s.id ? 'selected' : ''}>${esc(giornoSett(x.data))} ${esc(dataBreve(x.data))} · ${esc(x.md)}</option>`).join('')}</select></label>
    ${riquadro({ titolo: `${t('dettaglio_seduta')} · ${dataMedia(s.data)} · ${s.md}`, classe: 'intera', corpo: `<div class="indicatori">${METRICHE.map(mm =>
      indicatore(t(mm.nome), numero(s[mm.k], mm.dec), unita(mm), variazione(s[mm.k], media(prima, mm.k), t('vs_stesso_md', { md: s.md })))).join('')}</div>` })}
    ${riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoBarre({ id: 'sedute', titolo: t('per_seduta_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''), unita: unita(m), decimali: m.dec,
      punti: ultime.map(x => ({ etichetta: dataBreve(x.data), dettaglio: x.md, valore: x[m.k] })) })}` })}
  </div>`;
}

function vistaPeriodo(sedute, par, tipo) {
  const oggi = oggiIso();
  const chiave = tipo === 'settimana' ? (s) => lunediDi(s.data) : (s) => s.data.slice(0, 7);
  const gruppi = {};
  sedute.forEach(s => (gruppi[chiave(s)] = gruppi[chiave(s)] || []).push(s));
  const corrente = tipo === 'settimana' ? lunediDi(oggi) : oggi.slice(0, 7);
  const chiavi = Object.keys(gruppi).sort();
  if (!chiavi.length) return vuoto(t('nessun_dato'));
  const scelta = chiavi.includes(par.periodo_id) ? par.periodo_id : chiavi[chiavi.length - 1];
  const i = chiavi.indexOf(scelta);
  const tot = totali(gruppi[scelta]), prec = i > 0 ? totali(gruppi[chiavi[i - 1]]) : null;
  const inCorso = scelta === corrente;
  const nome = (k) => tipo === 'settimana' ? t('settimana_dal', { dal: dataBreve(k), al: dataBreve(piuGiorni(k, 6)) }) : meseAnno(k + '-01');
  const m = metrica(par.metrica);
  const ultimi = chiavi.slice(-8);
  const testo = tipo === 'settimana' ? t('vs_settimana_prima') : t('vs_mese_prima');
  return `<div class="blocco-gps">
    <div class="naviga-periodo">
      <button type="button" class="btn-icona" data-periodo-id="${esc(chiavi[i - 1] || '')}" ${i > 0 ? '' : 'disabled'} aria-label="${esc(t('precedente'))}">${ICONE.sinistra}</button>
      <h2 class="periodo">${esc(nome(scelta))}${inCorso ? ` <small>(${esc(tipo === 'settimana' ? t('settimana_in_corso') : t('mese_in_corso'))})</small>` : ''}</h2>
      <button type="button" class="btn-icona" data-periodo-id="${esc(chiavi[i + 1] || '')}" ${i < chiavi.length - 1 ? '' : 'disabled'} aria-label="${esc(t('successivo'))}">${ICONE.destra}</button>
    </div>
    ${riquadro({ classe: 'intera', corpo: `<div class="indicatori">
      ${indicatore(t('sedute_titolo'), String(tot.n), '', esc(t('solo_allenamenti_breve')))}
      ${METRICHE.map(mm => indicatore(t(mm.nome), numero(tot[mm.k], mm.decTot ?? mm.dec), unita(mm), prec ? variazione(tot[mm.k], prec[mm.k], testo) : esc(t('vs_nessun_confronto')))).join('')}</div>
      <p class="piccolo muto">${esc(t('solo_allenamenti'))}</p>` })}
    ${riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoBarre({ id: 'periodi', titolo: t(tipo === 'settimana' ? 'per_settimana_titolo' : 'per_mese_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''),
      unita: unita(m), decimali: m.decTot ?? m.dec,
      punti: ultimi.map(k => ({ etichetta: tipo === 'settimana' ? dataBreve(k) : meseBreve(k + '-01'), valore: totali(gruppi[k])[m.k], parziale: k === corrente })) })}` })}
  </div>`;
}

function vistaAndamento(sedute, par) {
  const m = metrica(par.metrica);
  const ultime = [...sedute].sort((a, b) => a.data.localeCompare(b.data)).slice(-20);
  if (!ultime.length) return vuoto(t('nessun_dato'));
  return riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoLinea({ id: 'andamento', titolo: t('per_seduta_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''),
    unita: unita(m), decimali: m.dec, punti: ultime.map(x => ({ etichetta: dataBreve(x.data), dettaglio: x.md, valore: x[m.k] })) })}` });
}

// ── GPS gare
function vistaGare(gare, par) {
  const ordinate = [...gare].sort((a, b) => b.data.localeCompare(a.data));
  const g = ordinate.find(x => x.id === par.gara) || ordinate[0];
  if (!g) return vuoto(t('nessun_dato'));
  const prima = ordinate.filter(x => x.data < g.data).slice(0, 3);
  const m = metrica(par.metrica);
  const ultime = ordinate.slice(0, 8).reverse();
  return `<div class="blocco-gps">
    <label class="campo-scelta"><span>${esc(t('scegli_gara'))}</span>
      <select data-scegli="gara">${ordinate.map(x => `<option value="${esc(x.id)}" ${x.id === g.id ? 'selected' : ''}>${esc(dataBreve(x.data))} · ${esc(tl(x.gara))}</option>`).join('')}</select></label>
    ${riquadro({ titolo: `${tl(g.gara)} · ${dataMedia(g.data)}`, classe: 'intera', corpo: `<div class="indicatori">
      ${indicatore(t('m_minuti'), String(g.minuti), t('u_min'), variazione(g.minuti, media(prima, 'minuti'), t('vs_3_gare')))}
      ${METRICHE.map(mm => indicatore(t(mm.nome), numero(g[mm.k], mm.dec), unita(mm), variazione(g[mm.k], media(prima, mm.k), t('vs_3_gare')))).join('')}</div>` })}
    ${riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoBarre({ id: 'gare', titolo: t('per_gara_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''),
      unita: unita(m), decimali: m.dec, punti: ultime.map(x => ({ etichetta: dataBreve(x.data), dettaglio: `${tl(x.gara)} · ${t('gara_minuti', { n: x.minuti })}`, valore: x[m.k] })) })}` })}
  </div>`;
}

// ── VALD
const TEST = { CMJ: 'vald_cmj', SJ: 'vald_sj', SLJ: 'vald_slj' };
function vistaVald(test, par) {
  const scelto = TEST[par.test] ? par.test : 'CMJ';
  const serie = test.filter(x => x.test === scelto).sort((a, b) => a.data.localeCompare(b.data));
  const testata = selettore('test', Object.keys(TEST).map(k => [k, k]), scelto, t('id_tab_vald'));
  if (!serie.length) return testata + vuoto(t('nessun_dato'));
  const asim = serie[0].metrica === 'asimmetria';
  const u = asim ? t('u_perc') : t('u_cm');
  const ultimo = serie[serie.length - 1], primaDi = serie[serie.length - 2];
  const migliore = serie.reduce((b, x) => (asim ? x.valore < b.valore : x.valore > b.valore) ? x : b);
  return `${testata}
    ${riquadro({ titolo: t(TEST[scelto]), classe: 'intera', corpo: `<p class="muto">${esc(t(asim ? 'vald_asimmetria' : 'vald_altezza'))}</p>
      <div class="indicatori">
        ${indicatore(t('vald_ultimo'), numero(ultimo.valore, 1), u, esc(dataCompleta(ultimo.data)) + (primaDi ? ` · <b>${differenza(ultimo.valore - primaDi.valore, 1)} ${esc(u)}</b> ${esc(t('vs_test_prima'))}` : ''))}
        ${indicatore(t('vald_migliore'), numero(migliore.valore, 1), u, esc(dataCompleta(migliore.data)))}
      </div>${asim ? `<p class="piccolo muto">${esc(t('vald_asimmetria_nota'))}</p>` : ''}` })}
    ${riquadro({ classe: 'intera', corpo: graficoLinea({ id: 'vald', titolo: `${t('vald_storico')} · ${scelto} (${u})`, unita: u, decimali: 1,
      punti: serie.map(x => ({ etichetta: dataBreve(x.data), valore: x.valore })) }) })}`;
}

export default {
  titolo: 'n_id',
  async disegna({ rotta, servizio, profilo }) {
    const par = rotta.parametri;
    const vista = ['allenamento', 'gare', 'vald'].includes(par.vista) ? par.vista : 'allenamento';
    const periodo = ['seduta', 'settimana', 'mese', 'andamento'].includes(par.periodo) ? par.periodo : 'seduta';
    const [p, gps, vald] = await Promise.all([profilo ? Promise.resolve(profilo) : servizio.profilo(), servizio.gps(), servizio.vald()]);
    let corpo;
    if (vista === 'allenamento') {
      const sotto = { seduta: () => vistaSeduta(gps.allenamenti, par), settimana: () => vistaPeriodo(gps.allenamenti, par, 'settimana'),
        mese: () => vistaPeriodo(gps.allenamenti, par, 'mese'), andamento: () => vistaAndamento(gps.allenamenti, par) }[periodo]();
      corpo = `${selettore('periodo', [['seduta', t('per_seduta')], ['settimana', t('per_settimana')], ['mese', t('per_mese')], ['andamento', t('per_andamento')]], periodo, t('id_tab_allenamento'))}${sotto}`;
    } else if (vista === 'gare') corpo = vistaGare(gps.gare, par);
    else corpo = vistaVald(vald, par);

    return `<div class="griglia player-id">
      ${cartaIdentita(p)}
      <p class="intera nota-privacy">${ICONE.lucchetto}${esc(t('id_nota'))}</p>
      <div class="intera">${selettore('vista', [['allenamento', t('id_tab_allenamento')], ['gare', t('id_tab_gare')], ['vald', t('id_tab_vald')]], vista, t('id_titolo'))}</div>
      <div class="intera contenuto-id">${corpo}</div>
      ${vista !== 'vald' ? `<p class="intera piccolo muto">${esc(t('gps_spiegazione'))}</p>` : ''}
      <div class="intera">${avvisoDemo(t('demo_striscia'))}</div>
    </div>`;
  },
  collega(pagina, { rotta }) {
    const par = { ...rotta.parametri };
    const aggiorna = (nuovi) => vai('id', [], { ...par, ...nuovi }, { sostituisci: true });
    pagina.addEventListener('click', (e) => {
      const b = e.target.closest('[data-vista],[data-periodo],[data-metrica],[data-test],[data-periodo-id]');
      if (!b) return;
      if (b.dataset.vista) return aggiorna({ vista: b.dataset.vista, metrica: '', seduta: '', gara: '', periodo_id: '' });
      if (b.dataset.periodo) return aggiorna({ periodo: b.dataset.periodo, periodo_id: '' });
      if (b.dataset.metrica) return aggiorna({ metrica: b.dataset.metrica });
      if (b.dataset.test) return aggiorna({ test: b.dataset.test });
      if (b.dataset.periodoId) return aggiorna({ periodo_id: b.dataset.periodoId });
    });
    pagina.addEventListener('change', (e) => {
      const s = e.target.closest('[data-scegli]');
      if (s) aggiorna({ [s.dataset.scegli]: s.value });
    });
  },
};
