// Navigazione con l'indirizzo dopo il "#": #/oggi, #/programma?vista=mese&giorno=2026-12-07 …
// Funziona senza server particolare e non tocca il percorso pubblico dell'app attuale.
const ascoltatori = new Set();

export function rottaAttuale() {
  const h = location.hash.replace(/^#\/?/, '');
  const [percorso, query = ''] = h.split('?');
  const parti = percorso.split('/').filter(Boolean).map(decodeURIComponent);
  const parametri = Object.fromEntries(new URLSearchParams(query));
  return { sezione: parti[0] || 'oggi', parti: parti.slice(1), parametri };
}

export function indirizzo(sezione, parti = [], parametri = {}) {
  const p = [sezione, ...parti].map(encodeURIComponent).join('/');
  const q = new URLSearchParams(Object.entries(parametri).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
  return '#/' + p + (q ? '?' + q : '');
}

export function vai(sezione, parti, parametri, { sostituisci = false } = {}) {
  const nuovo = indirizzo(sezione, parti, parametri);
  if (nuovo === location.hash) return ascoltatori.forEach(f => f(rottaAttuale()));
  if (sostituisci) { history.replaceState(null, '', nuovo); ascoltatori.forEach(f => f(rottaAttuale())); }
  else location.hash = nuovo;
}

export function avviaRouter(f) {
  ascoltatori.add(f);
  window.addEventListener('hashchange', () => f(rottaAttuale()));
}
