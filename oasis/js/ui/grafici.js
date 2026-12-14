// Grafici SVG senza librerie (regole dataviz della centrale staff):
// una sola serie per grafico → niente legenda, il titolo dice cos'è; un solo asse;
// linee da 2 px e punti da 8 px; griglia leggera; etichetta diretta solo sull'ultimo valore;
// suggerimento al passaggio (o tocco) su ogni barra/punto; tabella sempre disponibile.
import { t } from '../core/i18n.js';
import { esc, numero } from '../core/format.js';
import { ICONE } from './icone.js';

const W = 360, H = 200, SX = 40, DX = 14, SU = 24, GIU = 28;
const COLORE = 'var(--serie-1)', COLORE_PARZIALE = 'var(--serie-chiara)';

function massimoComodo(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map(k => k * p).find(m => m >= v);
}

function cornice({ id, titolo, svg, righe, intestazioni }) {
  return `<figure class="grafico" data-grafico="${esc(id)}">
    <figcaption><span>${esc(titolo)}</span>
      <button type="button" class="btn-icona piccolo" data-alterna-tabella="${esc(id)}" aria-pressed="false" aria-label="${esc(t('mostra_tabella'))}" title="${esc(t('mostra_tabella'))}">${ICONE.tabella}</button></figcaption>
    <div class="grafico-area">${svg}<div class="grafico-tip" role="tooltip" hidden></div></div>
    <div class="grafico-tabella" hidden><table><thead><tr>${intestazioni.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${righe.map(r => `<tr>${r.map((c, i) => i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>
  </figure>`;
}

const etichettaX = (n, i) => n <= 8 || i % 2 === (n - 1) % 2;   // con tante barre una sì e una no, sempre l'ultima

// punti: [{etichetta, valore, dettaglio?, parziale?}]
export function graficoBarre({ id, titolo, unita, decimali = 0, punti }) {
  if (!punti.length) return '';
  const max = massimoComodo(Math.max(...punti.map(p => p.valore)));
  const pw = W - SX - DX, ph = H - SU - GIU, banda = pw / punti.length, lb = Math.min(34, banda * 0.62);
  const Y = v => SU + ph - (v / max) * ph;
  const griglia = [0, max / 2, max].map(v => `<line class="g-griglia" x1="${SX}" x2="${W - DX}" y1="${Y(v)}" y2="${Y(v)}"/><text class="g-asse" x="${SX - 6}" y="${Y(v) + 4}" text-anchor="end">${numero(v, max < 10 && v % 1 ? 1 : 0)}</text>`).join('');
  const barre = punti.map((p, i) => {
    const x = SX + i * banda + (banda - lb) / 2, y = Y(p.valore), base = Y(0), r = Math.min(4, (base - y) / 2);
    const forma = `M${x},${base} V${y + r} Q${x},${y} ${x + r},${y} H${x + lb - r} Q${x + lb},${y} ${x + lb},${y + r} V${base} Z`;
    const tip = `${p.etichetta}${p.dettaglio ? ' · ' + p.dettaglio : ''}: ${numero(p.valore, decimali)} ${unita}${p.parziale ? ' (' + t('settimana_in_corso') + ')' : ''}`;
    const ultimo = i === punti.length - 1;
    return `<path class="g-barra" d="${forma}" fill="${p.parziale ? COLORE_PARZIALE : COLORE}"/>
      ${ultimo ? `<text class="g-valore" x="${x + lb / 2}" y="${y - 6}" text-anchor="middle">${numero(p.valore, decimali)}</text>` : ''}
      ${etichettaX(punti.length, i) ? `<text class="g-asse" x="${x + lb / 2}" y="${H - 9}" text-anchor="middle">${esc(p.etichetta)}</text>` : ''}
      <rect class="g-zona" x="${SX + i * banda}" y="${SU - 10}" width="${banda}" height="${ph + 10}" data-tip="${esc(tip)}"/>`;
  }).join('');
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('grafico_di', { titolo }))}"><line class="g-base" x1="${SX}" x2="${W - DX}" y1="${Y(0)}" y2="${Y(0)}"/>${griglia}${barre}</svg>`;
  const righe = punti.map(p => [esc(p.etichetta + (p.dettaglio ? ' · ' + p.dettaglio : '')), `${numero(p.valore, decimali)} ${esc(unita)}${p.parziale ? ' *' : ''}`]);
  return cornice({ id, titolo, svg, righe, intestazioni: [t('tab_data'), unita] });
}

export function graficoLinea({ id, titolo, unita, decimali = 1, punti }) {
  if (!punti.length) return '';
  const vs = punti.map(p => p.valore);
  let lo = Math.min(...vs), hi = Math.max(...vs);
  const margine = Math.max((hi - lo) * 0.25, Math.abs(hi) * 0.04, 0.5);
  lo = Math.floor(lo - margine); hi = Math.ceil(hi + margine);
  if ((hi - lo) % 2) hi += 1;   // così la riga di mezzo cade su un numero intero
  const pw = W - SX - DX, ph = H - SU - GIU, passo = punti.length > 1 ? pw / (punti.length - 1) : 0;
  const X = i => punti.length > 1 ? SX + i * passo : SX + pw / 2, Y = v => SU + ph - (v - lo) / (hi - lo) * ph;
  const griglia = [lo, (lo + hi) / 2, hi].map(v => `<line class="g-griglia" x1="${SX}" x2="${W - DX}" y1="${Y(v)}" y2="${Y(v)}"/><text class="g-asse" x="${SX - 6}" y="${Y(v) + 4}" text-anchor="end">${numero(v, (hi - lo) < 6 && v % 1 ? 1 : 0)}</text>`).join('');
  const linea = `<path class="g-linea" d="${punti.map((p, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(p.valore)).join(' ')}" stroke="${COLORE}"/>`;
  const ultimo = punti.length - 1;
  const segni = punti.map((p, i) => {
    const tip = `${p.etichetta}${p.dettaglio ? ' · ' + p.dettaglio : ''}: ${numero(p.valore, decimali)} ${unita}`;
    const larg = punti.length > 1 ? passo : pw;
    // zona di tocco tenuta dentro il disegno: con pochi punti la prima e l'ultima uscivano dal grafico (fase 17, prova responsive)
    const z0 = Math.max(0, X(i) - larg / 2), z1 = Math.min(W, X(i) + larg / 2);
    return `<circle class="g-punto" cx="${X(i)}" cy="${Y(p.valore)}" r="4" fill="${COLORE}"/>
      ${etichettaX(punti.length, i) ? `<text class="g-asse" x="${X(i)}" y="${H - 9}" text-anchor="${i === 0 && punti.length > 1 ? 'start' : i === ultimo && punti.length > 1 ? 'end' : 'middle'}">${esc(p.etichetta)}</text>` : ''}
      <rect class="g-zona" x="${z0}" y="${SU - 10}" width="${z1 - z0}" height="${ph + 10}" data-tip="${esc(tip)}"/>`;
  }).join('');
  const l = punti[ultimo];
  const valoreUltimo = `<text class="g-valore" x="${X(ultimo)}" y="${Y(l.valore) - 10}" text-anchor="${punti.length > 1 ? 'end' : 'middle'}">${numero(l.valore, decimali)} ${esc(unita)}</text>`;
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('grafico_di', { titolo }))}">${griglia}${linea}${segni}${valoreUltimo}</svg>`;
  const righe = punti.map(p => [esc(p.etichetta + (p.dettaglio ? ' · ' + p.dettaglio : '')), `${numero(p.valore, decimali)} ${esc(unita)}`]);
  return cornice({ id, titolo, svg, righe, intestazioni: [t('tab_data'), unita] });
}

// Un solo ascoltatore per tutti i grafici: suggerimenti e passaggio grafico ↔ tabella.
export function attivaGrafici(radice) {
  const mostra = (zona) => {
    const fig = zona.closest('.grafico'), tip = fig.querySelector('.grafico-tip'), area = fig.querySelector('.grafico-area');
    fig.querySelectorAll('.g-zona.attiva').forEach(z => z.classList.remove('attiva'));
    zona.classList.add('attiva');
    tip.textContent = zona.dataset.tip; tip.hidden = false;
    const a = area.getBoundingClientRect(), z = zona.getBoundingClientRect();
    const x = Math.min(Math.max(z.left - a.left + z.width / 2, tip.offsetWidth / 2), a.width - tip.offsetWidth / 2);
    tip.style.left = x + 'px'; tip.style.top = '0px';
  };
  const nascondi = (fig) => { fig.querySelector('.grafico-tip').hidden = true; fig.querySelectorAll('.g-zona.attiva').forEach(z => z.classList.remove('attiva')); };
  radice.addEventListener('pointerover', (e) => { const z = e.target.closest('.g-zona'); if (z) mostra(z); });
  radice.addEventListener('pointerout', (e) => { const z = e.target.closest('.g-zona'); if (z && !z.contains(e.relatedTarget)) nascondi(z.closest('.grafico')); });
  radice.addEventListener('click', (e) => {
    const b = e.target.closest('[data-alterna-tabella]');
    if (!b) return;
    const fig = b.closest('.grafico'), tab = fig.querySelector('.grafico-tabella'), area = fig.querySelector('.grafico-area');
    const mostraTabella = tab.hidden;
    tab.hidden = !mostraTabella; area.hidden = mostraTabella;
    b.setAttribute('aria-pressed', String(mostraTabella));
    const etich = t(mostraTabella ? 'mostra_grafico' : 'mostra_tabella');
    b.setAttribute('aria-label', etich); b.title = etich;
    b.innerHTML = mostraTabella ? ICONE.grafico : ICONE.tabella;
  });
}

// RADAR (percentili 0–100, calcolati dal server). Una sola serie → niente legenda.
// Ogni dimensione è una «lancetta» dal centro al percentile: le dimensioni senza dato restano vuote (n.d.),
// MAI unite in un poligono che farebbe sembrare completo un profilo che non lo è. Anello di 50 = metà del gruppo.
// dimensioni: [{chiave, nome, percentile|null, valore, unita, stato, statoTesto}]
export function graficoRadar({ id, titolo, dimensioni }) {
  if (!dimensioni.length) return '';
  const L = 360, A = 300, CX = L / 2, CY = A / 2 + 4, R = 98, n = dimensioni.length;
  const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const P = (i, v) => [CX + Math.cos(ang(i)) * R * v / 100, CY + Math.sin(ang(i)) * R * v / 100];
  const anelli = [25, 50, 75, 100].map(v => `<circle class="${v === 50 ? 'g-griglia g-meta' : 'g-griglia'}" cx="${CX}" cy="${CY}" r="${R * v / 100}" fill="none"/>`).join('')
    + `<text class="g-asse" x="${CX + 4}" y="${CY - R * 0.5 + 12}">50</text><text class="g-asse" x="${CX + 4}" y="${CY - R + 12}">100</text>`;
  const assi = dimensioni.map((d, i) => { const [x, y] = P(i, 100); return `<line class="g-griglia" x1="${CX}" y1="${CY}" x2="${x}" y2="${y}"/>`; }).join('');
  const segni = dimensioni.map((d, i) => {
    const [lx, ly] = P(i, 118);
    const ancora = Math.abs(lx - CX) < 8 ? 'middle' : lx > CX ? 'start' : 'end';
    const ok = d.percentile !== null && d.percentile !== undefined;
    const valore = ok ? `${numero(d.percentile, 0)}°` : 'n.d.';
    const tip = `${d.nome}: ${ok ? t('radar_percentile_tip', { p: numero(d.percentile, 0) }) : d.statoTesto}${d.valore !== null && d.valore !== undefined ? ` · ${numero(d.valore, 1)} ${d.unita}` : ''}`;
    const [px, py] = ok ? P(i, Math.max(d.percentile, 2)) : [CX, CY];
    const [zx, zy] = P(i, 60);
    return `${ok ? `<line class="g-linea" x1="${CX}" y1="${CY}" x2="${px}" y2="${py}" stroke="var(--serie-1)"/><circle class="g-punto" cx="${px}" cy="${py}" r="5" fill="var(--serie-1)"/>` : ''}
      <text class="g-asse g-radar-nome${ok ? '' : ' g-nd'}" x="${lx}" y="${ly}" text-anchor="${ancora}">${esc(d.breve || d.nome)}</text>
      <text class="g-valore${ok ? '' : ' g-nd'}" x="${lx}" y="${ly + 14}" text-anchor="${ancora}">${esc(valore)}</text>
      <circle class="g-zona" cx="${zx}" cy="${zy}" r="34" data-tip="${esc(tip)}"/>`;
  }).join('');
  const svg = `<svg viewBox="0 0 ${L} ${A + 16}" role="img" aria-label="${esc(t('grafico_di', { titolo }))}">${anelli}${assi}${segni}</svg>`;
  const righe = dimensioni.map(d => [esc(d.nome), d.percentile !== null && d.percentile !== undefined ? `${numero(d.percentile, 0)}°` : esc(d.statoTesto),
    d.valore !== null && d.valore !== undefined ? `${numero(d.valore, 1)} ${esc(d.unita)}` : '—']);
  return cornice({ id, titolo, svg, righe, intestazioni: [t('radar_dimensione'), t('radar_percentile'), t('radar_valore')] });
}
