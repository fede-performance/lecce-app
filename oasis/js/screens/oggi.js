// OGGI: saluto, Morning, RPE, prossimo impegno, avvisi importanti, i tuoi numeri (dati sportivi e radar), accesso rapido.
import { t, tl } from '../core/i18n.js';
import { esc, oggiIso, oraAdesso, dataLunga, giornoSett, dataBreve, dataCompleta, piuGiorni, numero, differenza } from '../core/format.js';
import { stato, riquadro, avvisoDemo } from '../ui/componenti.js';
import { ICONE } from '../ui/icone.js';
import { SEZIONI } from '../ui/guscio.js';
import { etichettaTipo } from './programma.js';
import { graficoBarre } from '../ui/grafici.js';
import { garaConStemma, stemma, avversaria } from '../ui/stemmi.js';

const c = (v) => v !== null && v !== undefined && Number.isFinite(v);
const val = (v, dec, u) => (c(v) ? `${numero(v, dec)}<small>${esc(u)}</small>` : `<span class="muto">${esc(t('dato_non_disponibile'))}</span>`);
// «I tuoi numeri»: solo dati del giocatore, già calcolati dal server (nessun confronto con i compagni oltre al percentile del radar)
function iTuoiNumeri(gps, vald, radar) {
  if (!gps) return `<p class="muto">${esc(t('oggi_sport_errore'))}</p>`;
  const perData = (a, b) => (a.data + (a.sessione || '')).localeCompare(b.data + (b.sessione || ''));
  const s = [...gps.allenamenti].sort(perData).pop(), g = [...gps.gare].sort(perData).pop();
  const cmj = (vald || []).filter(x => x.test === 'CMJ' && (x.metrica || 'altezza') === 'altezza' && c(x.valore)).sort((a, b) => a.data.localeCompare(b.data));
  const u = cmj[cmj.length - 1], pr = cmj[cmj.length - 2];
  const scheda = (titolo, corpo, link) => `<a class="numero-scheda" href="${link}"><span class="ind-etichetta">${esc(titolo)}</span>${corpo}</a>`;
  const nOk = radar && !radar.portiere ? radar.dimensioni.filter(d => d.stato === 'ok').length : 0;
  const schede = [
    scheda(t('oggi_ultima_seduta'), s ? `<span class="ind-valore">${val(s.td_km, 2, t('u_km'))}</span><span class="ind-sotto">${esc(dataBreve(s.data))}${s.md ? ' · ' + esc(s.md) : ''} · ${esc(t('m_hsr_breve'))} ${c(s.hsr_m) ? numero(s.hsr_m, 0) + ' m' : '—'}</span>` : `<span class="muto">${esc(t('nessun_dato'))}</span>`, '#/id?vista=allenamento'),
    scheda(t('oggi_ultima_gara'), g ? `<span class="ind-valore">${val(g.td_km, 2, t('u_km'))}</span><span class="ind-sotto">${esc(dataBreve(g.data))} · ${g.gara ? garaConStemma(tl(g.gara), 16) : esc(t('gara_senza_nome'))}${c(g.minuti) ? ' · ' + numero(g.minuti, 0) + '′' : ''}</span>` : `<span class="muto">${esc(t('nessun_dato'))}</span>`, '#/id?vista=gare'),
    scheda(t('oggi_ultimo_cmj'), u ? `<span class="ind-valore">${val(u.valore, 1, t('u_cm'))}</span><span class="ind-sotto">${esc(dataCompleta(u.data))}${pr ? ' · ' + esc(t('oggi_cmj_diff', { d: differenza(u.valore - pr.valore, 1) })) : ''}</span>` : `<span class="muto">${esc(t('nessun_dato'))}</span>`, '#/id?vista=vald'),
    scheda(t('oggi_radar'), radar ? (radar.portiere ? `<span class="ind-sotto">${esc(t('oggi_radar_portiere'))}</span>` : `<span class="ind-valore">${nOk}<small>/ ${radar.dimensioni.length}</small></span><span class="ind-sotto">${esc(t('oggi_radar_dim', { n: nOk, tot: radar.dimensioni.length }))}</span>`) : `<span class="muto">${esc(t('dato_non_disponibile'))}</span>`, '#/id?vista=radar'),
  ].join('');
  const recenti = [...gps.allenamenti, ...gps.gare].sort(perData).slice(-8).filter(x => c(x.td_km));
  const trend = recenti.length >= 2 ? graficoBarre({ id: 'oggi-td', titolo: t('oggi_andamento_td'), unita: t('u_km'), decimali: 1,
    punti: recenti.map(x => ({ etichetta: dataBreve(x.data), dettaglio: x.tipo === 'gara' ? (x.gara ? tl(x.gara) : t('gara_senza_nome')) : (x.md || ''), valore: x.td_km })) }) : '';
  return `<div class="numeri-schede">${schede}</div>${trend}`;
}

function statoMorning(m, ora) {
  if (!m.previsto) return 'no';
  if (m.compilato) return 'fatto';
  return ora > m.scadenza ? 'ritardo' : 'da_fare';
}
function statoRpe(r, ora) {
  if (!r.previsto) return 'no';
  if (r.compilato) return 'fatto';
  if (ora < r.apertura) return 'dopo';
  return ora > r.scadenza ? 'ritardo' : 'da_fare';
}

export default {
  titolo: 'n_oggi',
  async disegna({ servizio, profilo }) {
    const oggi = oggiIso(), ora = oraAdesso();
    // i dati sportivi non devono bloccare la pagina: se non rispondono, il riquadro lo dice e il resto funziona
    const [st, eventi, avvisi, gps, vald, radar] = await Promise.all([servizio.oggi(), servizio.eventi(oggi, piuGiorni(oggi, 21)), servizio.avvisi().catch(() => []),
      servizio.gps().catch(() => null), servizio.vald().catch(() => null), servizio.radar().catch(() => null)]);
    const diOggi = eventi.filter(e => e.data === oggi);
    const md = diOggi.find(e => e.md)?.md;
    const prossimo = eventi.find(e => e.tipo !== 'riposo' && (e.data > oggi || (e.data === oggi && (e.ora || '99:99') >= ora)));
    // (01/01/2027) prossima gara entro 7 giorni, con lo stemma dell'avversaria nella scheda in alto
    const gara = eventi.find(e => e.tipo === 'gara' && e.data >= oggi && e.data <= piuGiorni(oggi, 7));
    const avvGara = gara ? avversaria(tl(gara.titolo), gara.campo) : null;
    const fasciaGara = gara ? `<button type="button" class="giornata-gara" data-evento="${esc(gara.id)}">
        ${avvGara ? `<span class="gg-stemma">${stemma(avvGara, 40)}</span>` : ''}
        <span class="gg-testo"><small>${esc(t('prossima_gara'))}</small><b>${esc(avvGara || tl(gara.titolo))}</b>
          <span>${esc([gara.data === oggi ? t('oggi_etichetta') : giornoSett(gara.data) + ' ' + dataBreve(gara.data),
            gara.ora || t('ev_ora_da_confermare'), gara.campo ? t(gara.campo === 'casa' ? 'ev_casa' : 'ev_trasferta') : ''].filter(Boolean).join(' · '))}</span></span>
      </button>` : '';
    const importanti = avvisi.filter(a => !a.letto && a.priorita === 'alta' && !(a.scadenza && a.scadenza < oggi));

    const sm = statoMorning(st.morning, ora), sr = statoRpe(st.rpe, ora);
    const morningRiga = {
      no: t('morning_non_previsto'), fatto: t('morning_inviato', { ora: st.morning.ora }),
      da_fare: t('morning_entro', { ora: st.morning.scadenza }), ritardo: t('morning_ritardo', { ora: st.morning.scadenza }),
    }[sm];
    const rpeRiga = {
      no: t('rpe_non_previsto'), fatto: t('rpe_inviato', { ora: st.rpe.ora }), dopo: t('rpe_dopo', { ora: st.rpe.apertura }),
      da_fare: t('rpe_aperto', { ora: st.rpe.scadenza }), ritardo: t('rpe_aperto', { ora: st.rpe.scadenza }),
    }[sr];

    const giornata = `<section class="giornata intera" aria-labelledby="saluto">
      <div class="giornata-testo">
        <h1 id="saluto">${esc(t('ciao', { nome: profilo ? profilo.nome : '' }))}</h1>
        <p class="giornata-data">${esc(dataLunga(oggi))}</p>
      </div>
      ${md ? `<div class="giornata-md" aria-label="MD"><span>${esc(md)}</span></div>` : ''}
      ${diOggi.length ? `<ul class="giornata-eventi">${diOggi.map(e => `<li><i class="pallino tipo-${e.tipo}" aria-hidden="true"></i><b>${esc(e.ora || '—')}</b> ${esc(tl(e.titolo))}</li>`).join('')}</ul>` : ''}
      ${fasciaGara}
    </section>`;

    const compito = (icona, titolo, riga, s, extra) => `<div class="compito">
      <span class="compito-icona" aria-hidden="true">${ICONE[icona]}</span>
      <div class="compito-testo"><h2>${esc(titolo)}</h2><p>${esc(riga)}</p></div>${stato(s)}</div>${extra}`;

    const morning = riquadro({ classe: 'riquadro-compito', corpo: compito('sole', t('morning_titolo'), morningRiga, sm,
      st.morning.compilato
        ? `<div class="readiness"><span class="readiness-etichetta">${esc(t('readiness'))}</span><span class="readiness-valore">${st.morning.readiness}<small>/100</small></span></div><p class="piccolo">${esc(t('readiness_nota'))}</p>`
        : st.morning.previsto ? `<a class="btn btn-primario largo" href="#/morning">${esc(t('morning_compila'))}</a>` : '') });

    const rpe = riquadro({ classe: 'riquadro-compito', corpo: compito('fulmine', t('rpe_titolo'), rpeRiga, sr,
      st.rpe.previsto && !st.rpe.compilato ? `<a class="btn ${sr === 'dopo' ? 'btn-secondario' : 'btn-primario'} largo" href="#/rpe">${esc(t('rpe_compila'))}</a>` : '') });

    const imp = prossimo ? `<button type="button" class="prossimo" data-evento="${esc(prossimo.id)}">
        <span class="prossimo-quando"><b>${esc(prossimo.ora || '—')}</b><small>${esc(prossimo.data === oggi ? t('oggi_etichetta') : giornoSett(prossimo.data) + ' ' + dataBreve(prossimo.data))}</small></span>
        <span class="prossimo-cosa"><span class="etichetta-tipo tipo-${prossimo.tipo}">${esc(etichettaTipo(prossimo.tipo))}</span>
          <b>${esc(tl(prossimo.titolo))}</b><small>${esc(tl(prossimo.luogo))}</small>${tl(prossimo.note) ? `<small class="nota-evento">${esc(tl(prossimo.note))}</small>` : ''}</span>
      </button>` : `<p class="muto">${esc(t('nessun_impegno'))}</p>`;

    const avv = importanti.length
      ? `<ul class="lista-avvisi compatta">${importanti.map(a => `<li><a class="avviso alta non-letto" href="#/avvisi/${esc(a.id)}"><span class="avviso-meta"><span class="etichetta-priorita">! ${esc(t('avv_priorita_alta'))}</span></span><b>${esc(tl(a.titolo))}</b><span class="avviso-anteprima">${esc(tl(a.testo))}</span></a></li>`).join('')}</ul>`
      : `<p class="muto">${esc(t('nessun_avviso_importante'))}</p>`;

    const rapido = `<nav class="rapido" aria-label="${esc(t('accesso_rapido'))}">${SEZIONI.filter(s => s.id !== 'oggi').map(s =>
      `<a href="#/${s.id}">${ICONE[s.icona]}<span>${esc(t(s.testo))}</span></a>`).join('')}</nav>`;

    return `<div class="griglia">
      ${giornata}
      ${morning}
      ${rpe}
      ${riquadro({ titolo: t('prossimo_impegno'), corpo: imp, azione: `<a class="link" href="#/programma">${esc(t('vedi_programma'))}</a>` })}
      ${riquadro({ titolo: t('avvisi_importanti'), corpo: avv, azione: `<a class="link" href="#/avvisi">${esc(t('vedi_avvisi'))}</a>` })}
      ${riquadro({ titolo: t('oggi_numeri_titolo'), classe: 'intera', corpo: iTuoiNumeri(gps, vald, radar), azione: `<a class="link" href="#/id">${esc(t('oggi_vedi_id'))}</a>` })}
      ${riquadro({ titolo: t('accesso_rapido'), classe: 'intera', corpo: rapido })}
      <div class="intera">${avvisoDemo(t('oggi_demo_nota'))}</div>
    </div>`;
  },
  collega(pagina, ctx) {
    pagina.querySelectorAll('[data-evento]').forEach(b => b.addEventListener('click', async (e) => {
      const id = e.currentTarget.dataset.evento;
      const { apriDettaglioEvento } = await import('./programma.js');
      const lista = await ctx.servizio.eventi(oggiIso(), piuGiorni(oggiIso(), 21));
      apriDettaglioEvento(lista.find(x => x.id === id));
    }));
  },
};
