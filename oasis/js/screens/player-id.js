// MY PLAYER ID: anagrafica, GPS allenamento (seduta, settimana, mese, andamento), GPS gare, test VALD, radar.
// Solo dati di prestazione del giocatore: nessun dato sanitario e nessun valore dei compagni (il radar dà solo
// il percentile, calcolato dal server). Un dato mancante resta «non disponibile»: mai zero, mai stimato.
import { t, tl } from '../core/i18n.js';
import { esc, oggiIso, numero, differenza, percentuale, dataBreve, dataCompleta, dataMedia, giornoSett, lunediDi, piuGiorni,
  meseAnno, meseBreve, giorniTra } from '../core/format.js';
import { selettore, indicatore, riquadro, vuoto, avvisoDemo } from '../ui/componenti.js';
import { graficoBarre, graficoLinea, graficoRadar } from '../ui/grafici.js';
import { ICONE } from '../ui/icone.js';
import { vai } from '../core/router.js';
import { garaConStemma } from '../ui/stemmi.js';
import { fotoGiocatore, creditFoto } from '../ui/foto.js';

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
const c = (v) => v !== null && v !== undefined && Number.isFinite(v);
const media = (lista, k) => { const v = lista.map(x => x[k]).filter(c); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };

// Somme e massimi SOLO sui valori presenti. Se in una seduta manca il dato, il totale del periodo è «parziale»
// (lo si dice accanto al numero) e non si confronta con un periodo completo come se fosse uguale.
function totali(sedute) {
  const o = { n: sedute.length, parziale: {} };
  METRICHE.forEach(m => {
    const v = sedute.map(s => s[m.k]).filter(c);
    o[m.k] = v.length ? (m.massimo ? Math.max(...v) : v.reduce((a, x) => a + x, 0)) : null;
    o.parziale[m.k] = v.length > 0 && v.length < sedute.length;
  });
  return o;
}
const variazione = (ora, prima, testo) => {
  if (!c(ora)) return esc(t('dato_non_disponibile'));
  const p = c(prima) ? percentuale(ora, prima) : null;
  return p === null ? esc(t('vs_nessun_confronto')) : `<b>${differenza(p, 0)}%</b> ${esc(testo)}`;
};
const valoreO = (v, dec) => (c(v) ? numero(v, dec) : '—');
// punti dei grafici: le sedute senza quel dato si tolgono (non diventano barre a zero)
const soloConDato = (punti) => punti.filter(p => c(p.valore));
const graficoO = (punti, f) => (soloConDato(punti).length ? f(soloConDato(punti)) : vuoto(t('dato_non_disponibile_grafico')));
const scegliMetrica = (attiva) => selettore('metrica', METRICHE.map(m => [m.k, m.breve]), attiva, t('scegli_metrica'));

// ── anagrafica
function cartaIdentita(p) {
  const v = (x, u = '') => (x === null || x === undefined || x === '' ? `<span class="da-inserire">${esc(t('da_inserire'))}</span>` : esc(x) + (u ? ' ' + u : ''));
  return `<section class="carta-id intera" aria-labelledby="nome-giocatore">
    <div class="carta-foto">${fotoGiocatore(p) ? `<img src="${esc(fotoGiocatore(p))}" alt="" title="${esc(creditFoto(p))}">` : `<span class="iniziali" aria-hidden="true">${esc(p.nome[0] + p.cognome[0])}</span><small>${esc(t('id_foto_assente'))}</small>`}</div>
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
      <select data-scegli="seduta">${ordinate.map(x => `<option value="${esc(x.id)}" ${x.id === s.id ? 'selected' : ''}>${esc(giornoSett(x.data))} ${esc(dataBreve(x.data))}${x.md ? ' · ' + esc(x.md) : ''}${x.sessione && x.sessione !== 'AM' ? ' · ' + esc(x.sessione) : ''}</option>`).join('')}</select></label>
    ${riquadro({ titolo: `${t('dettaglio_seduta')} · ${dataMedia(s.data)}${s.md ? ' · ' + s.md : ''}`, classe: 'intera', corpo: `<div class="indicatori">${METRICHE.map(mm =>
      indicatore(t(mm.nome), valoreO(s[mm.k], mm.dec), c(s[mm.k]) ? unita(mm) : '', variazione(s[mm.k], media(prima, mm.k), t('vs_stesso_md', { md: s.md || '—' })))).join('')}</div>` })}
    ${riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoO(ultime.map(x => ({ etichetta: dataBreve(x.data), dettaglio: x.md || '', valore: x[m.k] })),
      (punti) => graficoBarre({ id: 'sedute', titolo: t('per_seduta_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''), unita: unita(m), decimali: m.dec, punti }))}` })}
  </div>`;
}

// (01/01/2027) sedute INDIVIDUALI di campo: i numeri della seduta, senza confronti; non entrano in totali, medie e radar
function vistaIndividuali(sedute, par) {
  const ordinate = [...sedute].sort((a, b) => b.data.localeCompare(a.data));
  const s = ordinate.find(x => x.id === par.seduta) || ordinate[0];
  if (!s) return vuoto(t('nessun_dato'));
  const m = metrica(par.metrica);
  const ultime = ordinate.slice(0, 10).reverse();
  return `<div class="blocco-gps">
    <label class="campo-scelta"><span>${esc(t('scegli_seduta'))}</span>
      <select data-scegli="seduta">${ordinate.map(x => `<option value="${esc(x.id)}" ${x.id === s.id ? 'selected' : ''}>${esc(giornoSett(x.data))} ${esc(dataBreve(x.data))}${x.sessione && x.sessione !== 'AM' ? ' · ' + esc(x.sessione) : ''}</option>`).join('')}</select></label>
    ${riquadro({ titolo: `${t('individuale_titolo')} · ${dataMedia(s.data)}`, classe: 'intera', corpo: `<div class="indicatori">${[{ nome: 'm_durata', k: 'minuti', dec: 0, u: 'u_min' }, ...METRICHE].map(mm =>
      indicatore(t(mm.nome), valoreO(s[mm.k], mm.dec), c(s[mm.k]) ? unita(mm) : '', c(s[mm.k]) ? '' : esc(t('dato_non_disponibile')))).join('')}</div>
      <p class="piccolo muto">${esc(t('individuali_nota'))}</p>` })}
    ${riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoO(ultime.map(x => ({ etichetta: dataBreve(x.data), dettaglio: '', valore: x[m.k] })),
      (punti) => graficoBarre({ id: 'individuali', titolo: t('per_seduta_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''), unita: unita(m), decimali: m.dec, punti }))}` })}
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
      ${METRICHE.map(mm => indicatore(t(mm.nome), valoreO(tot[mm.k], mm.decTot ?? mm.dec), c(tot[mm.k]) ? unita(mm) : '',
        tot.parziale[mm.k] ? esc(t('totale_parziale')) : inCorso && c(tot[mm.k]) ? esc(t(tipo === 'settimana' ? 'confronto_fine_settimana' : 'confronto_fine_mese')) : prec && !prec.parziale[mm.k] ? variazione(tot[mm.k], prec[mm.k], testo) : c(tot[mm.k]) ? esc(t('vs_nessun_confronto')) : esc(t('dato_non_disponibile')))).join('')}</div>
      <p class="piccolo muto">${esc(t('solo_allenamenti'))}</p>` })}
    ${riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoO(ultimi.map(k => ({ etichetta: tipo === 'settimana' ? dataBreve(k) : meseBreve(k + '-01'), valore: totali(gruppi[k])[m.k], parziale: k === corrente })),
      (punti) => graficoBarre({ id: 'periodi', titolo: t(tipo === 'settimana' ? 'per_settimana_titolo' : 'per_mese_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''),
        unita: unita(m), decimali: m.decTot ?? m.dec, punti }))}` })}
  </div>`;
}

function vistaAndamento(sedute, par) {
  const m = metrica(par.metrica);
  const ultime = [...sedute].sort((a, b) => a.data.localeCompare(b.data)).slice(-20);
  if (!ultime.length) return vuoto(t('nessun_dato'));
  return riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoO(ultime.map(x => ({ etichetta: dataBreve(x.data), dettaglio: x.md || '', valore: x[m.k] })),
    (punti) => graficoLinea({ id: 'andamento', titolo: t('per_seduta_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''), unita: unita(m), decimali: m.dec, punti }))}` });
}

// ── GPS gare
const nomeGara = (g) => (g.gara ? tl(g.gara) : t('gara_senza_nome'));
function vistaGare(gare, par) {
  const ordinate = [...gare].sort((a, b) => b.data.localeCompare(a.data));
  const g = ordinate.find(x => x.id === par.gara) || ordinate[0];
  if (!g) return vuoto(t('nessun_dato'));
  const prima = ordinate.filter(x => x.data < g.data).slice(0, 3);
  const m = metrica(par.metrica);
  const ultime = ordinate.slice(0, 8).reverse();
  return `<div class="blocco-gps">
    <label class="campo-scelta"><span>${esc(t('scegli_gara'))}</span>
      <select data-scegli="gara">${ordinate.map(x => `<option value="${esc(x.id)}" ${x.id === g.id ? 'selected' : ''}>${esc(dataBreve(x.data))} · ${esc(nomeGara(x))}</option>`).join('')}</select></label>
    ${g.gara ? `<p class="gara-stemmi">${garaConStemma(tl(g.gara), 28)}</p>` : ''}
    ${riquadro({ titolo: `${nomeGara(g)} · ${dataMedia(g.data)}`, classe: 'intera', corpo: `<div class="indicatori">
      ${indicatore(t('m_minuti'), valoreO(g.minuti, 0), c(g.minuti) ? t('u_min') : '', variazione(g.minuti, media(prima, 'minuti'), t('vs_3_gare')))}
      ${METRICHE.map(mm => indicatore(t(mm.nome), valoreO(g[mm.k], mm.dec), c(g[mm.k]) ? unita(mm) : '', variazione(g[mm.k], media(prima, mm.k), t('vs_3_gare')))).join('')}</div>
      ${g.ufficiale === false && 'ufficiale' in g ? `<p class="piccolo muto">${esc(t('gara_non_ufficiale'))}</p>` : ''}` })}
    ${riquadro({ classe: 'intera', corpo: `${scegliMetrica(m.k)}${graficoO(ultime.map(x => ({ etichetta: dataBreve(x.data), dettaglio: `${nomeGara(x)} · ${c(x.minuti) ? t('gara_minuti', { n: numero(x.minuti, 0) }) : '—'}`, valore: x[m.k] })),
      (punti) => graficoBarre({ id: 'gare', titolo: t('per_gara_titolo', { metrica: t(m.nome) }) + (unita(m) ? ` (${unita(m)})` : ''), unita: unita(m), decimali: m.dec, punti }))}` })}
  </div>`;
}

// ── VALD
const TEST = { CMJ: 'vald_cmj', SJ: 'vald_sj', SLJ: 'vald_slj' };
const METRICHE_TEST = { altezza: { nome: 'vald_altezza', u: 'u_cm', breve: 'vald_b_altezza' }, asimmetria: { nome: 'vald_asimmetria', u: 'u_perc', breve: 'vald_b_asimmetria' },
  rsi: { nome: 'vald_rsi', u: 'u_ms', breve: 'vald_b_rsi' }, forza_rel: { nome: 'vald_forza_rel', u: 'u_nkg', breve: 'vald_b_forza' } };
function vistaVald(test, par) {
  const scelto = TEST[par.test] ? par.test : 'CMJ';
  const delTest = test.filter(x => x.test === scelto && c(x.valore));
  const testata = selettore('test', Object.keys(TEST).map(k => [k, k]), scelto, t('id_tab_vald'));
  if (!delTest.length) return testata + vuoto(t('vald_mai_fatto', { test: scelto }));
  const disponibili = Object.keys(METRICHE_TEST).filter(k => delTest.some(x => (x.metrica || 'altezza') === k));
  const metricaScelta = disponibili.includes(par.misura) ? par.misura : disponibili[0];
  const serie = delTest.filter(x => (x.metrica || 'altezza') === metricaScelta).sort((a, b) => a.data.localeCompare(b.data));
  const scegliMisura = disponibili.length > 1 ? selettore('misura', disponibili.map(k => [k, t(METRICHE_TEST[k].breve)]), metricaScelta, t('scegli_metrica')) : '';
  const asim = metricaScelta === 'asimmetria';
  const dec = metricaScelta === 'rsi' ? 2 : 1;
  const u = t(METRICHE_TEST[metricaScelta].u);
  const ultimo = serie[serie.length - 1], primaDi = serie[serie.length - 2];
  const migliore = serie.reduce((b, x) => (asim ? Math.abs(x.valore) < Math.abs(b.valore) : x.valore > b.valore) ? x : b);
  return `${testata}
    ${scegliMisura}
    ${riquadro({ titolo: t(TEST[scelto]), classe: 'intera', corpo: `<p class="muto">${esc(t(METRICHE_TEST[metricaScelta].nome))}</p>
      <div class="indicatori">
        ${indicatore(t('vald_ultimo'), numero(ultimo.valore, dec), u, esc(dataCompleta(ultimo.data)) + (primaDi ? ` · <b>${differenza(ultimo.valore - primaDi.valore, dec)} ${esc(u)}</b> ${esc(t('vs_test_prima'))}` : ''))}
        ${indicatore(t('vald_migliore'), numero(migliore.valore, dec), u, esc(dataCompleta(migliore.data)))}
        ${indicatore(t('vald_n_test'), String(serie.length), '', giorniTra(ultimo.data, oggiIso()) > 60 ? `<b>${esc(t('vald_datato'))}</b>` : '')}
      </div>${asim ? `<p class="piccolo muto">${esc(t('vald_asimmetria_nota'))}</p>` : ''}
      <p class="piccolo muto">${esc(t('vald_variazione_nota'))}</p>` })}
    ${riquadro({ classe: 'intera', corpo: graficoLinea({ id: 'vald', titolo: `${t('vald_storico')} · ${scelto} (${u})`, unita: u, decimali: dec,
      punti: serie.map(x => ({ etichetta: dataBreve(x.data), valore: x.valore })) }) })}`;
}

// ── RADAR (calcolato dal server: qui solo disegno e spiegazioni)
const DIM_RADAR = ['esplosivita', 'reattivita', 'forza_relativa', 'simmetria', 'velocita_massima', 'alta_intensita_gara', 'sprint_gara'];
const statoRadarTesto = (d) => t('radar_stato_' + d.stato);
export function vistaRadar(r) {
  if (!r) return vuoto(t('dato_non_disponibile'));
  const provv = `<p class="radar-provvisorio" role="note">${ICONE.lucchetto}<b>${esc(t('radar_provvisorio'))}</b></p>`;
  if (r.portiere) return `${provv}${riquadro({ classe: 'intera', corpo: `<p>${esc(t('radar_portiere'))}</p>` })}`;
  const dims = DIM_RADAR.map(k => r.dimensioni.find(d => d.chiave === k)).filter(Boolean)
    .map(d => ({ ...d, nome: t('radar_' + d.chiave), breve: t('radar_b_' + d.chiave), statoTesto: statoRadarTesto(d), percentile: d.stato === 'ok' ? d.percentile : null }));
  const nOk = dims.filter(d => d.stato === 'ok').length;
  const voce = (d) => {
    const dettagli = [];
    if (c(d.valore)) dettagli.push(`${esc(t('radar_tuo_valore'))}: <b>${numero(d.valore, d.unita === 'm/s' ? 2 : 1)} ${esc(d.unita)}</b>${d.data ? ` (${esc(dataCompleta(d.data))})` : ''}`);
    if (d.stato === 'ok') dettagli.push(esc(t(d.riferimento === 'ruolo' ? 'radar_confronto_ruolo' : 'radar_confronto_squadra', { p: numero(d.percentile, 0), n: d.n_riferimento })));
    else dettagli.push(esc(d.stato === 'campione_insufficiente' && c(d.n_riferimento) ? t('radar_pochi', { n: d.n_riferimento }) : t('radar_motivo_' + d.stato)));
    if (d.precedente && c(d.precedente.valore)) dettagli.push(esc(t('radar_precedente', { v: numero(d.precedente.valore, d.unita === 'm/s' ? 2 : 1), u: d.unita, data: dataBreve(d.precedente.data) })));
    return `<li class="radar-voce stato-radar-${esc(d.stato)}"><div><b>${esc(d.nome)}</b> <span class="etichetta-radar">${esc(d.statoTesto)}</span></div>
      <p>${dettagli.join(' · ')}</p><p class="piccolo muto">${esc(t('radar_spiega_' + d.chiave))}</p></li>`;
  };
  return `${provv}
    ${riquadro({ classe: 'intera', corpo: `${graficoRadar({ id: 'radar', titolo: t('radar_titolo'), dimensioni: dims })}
      <p class="piccolo muto">${esc(t('radar_lettura', { n: nOk, tot: dims.length }))}</p>` })}
    ${riquadro({ titolo: t('radar_dimensioni_titolo'), classe: 'intera', corpo: `<ul class="radar-lista">${dims.map(voce).join('')}</ul>` })}
    ${riquadro({ titolo: t('radar_limiti_titolo'), classe: 'intera', corpo: `<ul class="radar-limiti">
      <li>${esc(t('radar_limite_percentile'))}</li><li>${esc(t('radar_limite_campione'))}</li><li>${esc(t('radar_limite_aerobico'))}</li>
      <li>${esc(t('radar_limite_errore'))}</li><li>${esc(t('radar_calcolato_il', { data: dataCompleta(r.data_calcolo) }))}</li></ul>` })}`;
}

// Fonte e aggiornamento dei dati (solo con i dati reali: la demo ha la sua striscia)
function rigaFonte(gps) {
  const a = gps && gps.aggiornamento;
  if (!a) return '';
  const pezzo = (chiave, x) => !x || x.stato === 'nessun_dato' ? esc(t('fonte_nessun_dato', { cosa: t(chiave) }))
    : `${esc(t('fonte_aggiornato', { cosa: t(chiave), data: dataCompleta(x.ultima_importazione) }))}${x.stato === 'non_aggiornato' ? ` <b class="dato-vecchio">${esc(t('fonte_non_aggiornato', { n: a.giorni_soglia }))}</b>` : ''}`;
  return `<p class="intera piccolo muto riga-fonte">${pezzo('fonte_gps', a.gps)}<br>${pezzo('fonte_test', a.salti)}<br>${esc(t('fonte_origine'))}</p>`;
}

export default {
  titolo: 'n_id',
  async disegna({ rotta, servizio, profilo }) {
    const par = rotta.parametri;
    const vista = ['allenamento', 'gare', 'vald', 'radar'].includes(par.vista) ? par.vista : 'allenamento';
    const periodi = ['seduta', 'settimana', 'mese', 'andamento', 'individuali'];
    let periodo = periodi.includes(par.periodo) ? par.periodo : 'seduta';
    const [p, gps, vald, radar] = await Promise.all([profilo ? Promise.resolve(profilo) : servizio.profilo(), servizio.gps(), servizio.vald(),
      vista === 'radar' ? servizio.radar() : Promise.resolve(null)]);
    let corpo;
    if (vista === 'allenamento') {
      const individuali = (gps && gps.individuali) || [];   // la scheda compare solo a chi ha sedute individuali
      if (periodo === 'individuali' && !individuali.length) periodo = 'seduta';
      const sotto = { seduta: () => vistaSeduta(gps.allenamenti, par), settimana: () => vistaPeriodo(gps.allenamenti, par, 'settimana'),
        mese: () => vistaPeriodo(gps.allenamenti, par, 'mese'), andamento: () => vistaAndamento(gps.allenamenti, par),
        individuali: () => vistaIndividuali(individuali, par) }[periodo]();
      const scelte = [['seduta', t('per_seduta')], ['settimana', t('per_settimana')], ['mese', t('per_mese')], ['andamento', t('per_andamento')],
        ...(individuali.length ? [['individuali', t('per_individuali')]] : [])];
      corpo = `${selettore('periodo', scelte, periodo, t('id_tab_allenamento'))}${sotto}`;
    } else if (vista === 'gare') corpo = vistaGare(gps.gare, par);
    else if (vista === 'radar') corpo = vistaRadar(radar);
    else corpo = vistaVald(vald, par);

    return `<div class="griglia player-id">
      ${cartaIdentita(p)}
      <p class="intera nota-privacy">${ICONE.lucchetto}${esc(t('id_nota'))}</p>
      <div class="intera">${selettore('vista', [['allenamento', t('id_tab_allenamento')], ['gare', t('id_tab_gare')], ['vald', t('id_tab_vald')], ['radar', t('id_tab_radar')]], vista, t('id_titolo'))}</div>
      <div class="intera contenuto-id">${corpo}</div>
      ${vista === 'allenamento' || vista === 'gare' ? `<p class="intera piccolo muto">${esc(t('gps_spiegazione'))}</p>` : ''}
      ${rigaFonte(gps)}
      <div class="intera">${avvisoDemo(t('demo_striscia'))}</div>
    </div>`;
  },
  collega(pagina, { rotta }) {
    const par = { ...rotta.parametri };
    const aggiorna = (nuovi) => vai('id', [], { ...par, ...nuovi }, { sostituisci: true });
    pagina.addEventListener('click', (e) => {
      const b = e.target.closest('[data-vista],[data-periodo],[data-metrica],[data-test],[data-misura],[data-periodo-id]');
      if (!b) return;
      if (b.dataset.vista) return aggiorna({ vista: b.dataset.vista, metrica: '', seduta: '', gara: '', periodo_id: '', misura: '' });
      if (b.dataset.periodo) return aggiorna({ periodo: b.dataset.periodo, periodo_id: '' });
      if (b.dataset.metrica) return aggiorna({ metrica: b.dataset.metrica });
      if (b.dataset.test) return aggiorna({ test: b.dataset.test, misura: '' });
      if (b.dataset.misura) return aggiorna({ misura: b.dataset.misura });
      if (b.dataset.periodoId) return aggiorna({ periodo_id: b.dataset.periodoId });
    });
    pagina.addEventListener('change', (e) => {
      const s = e.target.closest('[data-scegli]');
      if (s) aggiorna({ [s.dataset.scegli]: s.value });
    });
  },
};
