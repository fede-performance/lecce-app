// Prove automatiche di OASIS Athlete: contratti dei dati, nessun dato sanitario, traduzioni complete,
// coerenza dei numeri demo. Aprire /oasis/prove/ dal server locale: il risultato è in pagina e in window.ESITO.
import it from '../js/core/strings/it.js';
import en from '../js/core/strings/en.js';
import { verifica, verificaNessunDatoSanitario, METODI_SERVIZIO } from '../js/data/contratti.js';
import { creaServizioDemo } from '../js/data/demo/servizio-demo.js';
import { creaServizioReale } from '../js/data/real/servizio-reale.js';
import { fissaOggi, piuGiorni, lunediDi } from '../js/core/format.js';
import { memoria } from '../js/core/store.js';

const risultati = [];
const prova = (nome, ok, dettaglio = '') => risultati.push({ nome, ok: !!ok, dettaglio });

async function esegui() {
  // 1. traduzioni: stesse chiavi, nessun testo vuoto, stessi segnaposto
  const ki = Object.keys(it), ke = Object.keys(en);
  prova('IT/EN: stesse chiavi', ki.length === ke.length && ki.every(k => k in en), `it=${ki.length} en=${ke.length} mancanti in en: ${ki.filter(k => !(k in en)).join(',')} mancanti in it: ${ke.filter(k => !(k in it)).join(',')}`);
  prova('IT/EN: nessun testo vuoto', ki.every(k => String(it[k]).trim() && String(en[k] ?? 'x').trim()));
  const seg = s => (String(s).match(/\{\w+\}/g) || []).sort().join();
  const segDiversi = ki.filter(k => k in en && seg(it[k]) !== seg(en[k]));
  prova('IT/EN: stessi segnaposto {…}', !segDiversi.length, segDiversi.join(','));

  // 2. servizi: stessi metodi
  const demo = creaServizioDemo(), reale = creaServizioReale();
  prova('Servizio demo: tutti i metodi del contratto', METODI_SERVIZIO.every(m => typeof demo[m] === 'function'));
  prova('Servizio reale: tutti i metodi del contratto', METODI_SERVIZIO.every(m => typeof reale[m] === 'function'));

  // 3. lo scheletro reale non fa chiamate di rete e risponde NON_COLLEGATO
  const fetchOriginale = window.fetch; let chiamate = 0;
  window.fetch = (...a) => { chiamate++; return fetchOriginale(...a); };
  const esitiReali = await Promise.allSettled(METODI_SERVIZIO.map(m => reale[m]()));
  window.fetch = fetchOriginale;
  prova('Servizio reale: nessuna chiamata di rete', chiamate === 0, `chiamate=${chiamate}`);
  prova('Servizio reale: ogni metodo risponde NON_COLLEGATO', esitiReali.every(e => e.status === 'rejected' && e.reason.codice === 'NON_COLLEGATO'));

  // 4. dati demo su più giorni (anche cambi di mese e di anno)
  const copiaLetti = memoria.leggi('demo_letti');
  for (const giorno of ['2026-12-07', '2027-01-01', '2026-11-30', '2027-02-28']) {
    fissaOggi(giorno);
    const s = creaServizioDemo();
    const [profilo, oggi, eventi, avvisi, programmi, gps, vald] = await Promise.all([s.profilo(), s.oggi(), s.eventi(), s.avvisi(), s.programmiPalestra(), s.gps(), s.vald()]);
    const err = (lista, f) => lista.flatMap(x => f(x).map(e => `${x.id}:${e}`));
    prova(`[${giorno}] Profilo conforme`, !verifica.profilo(profilo).length, verifica.profilo(profilo).join(','));
    const ee = err(eventi, verifica.evento); prova(`[${giorno}] Eventi conformi (${eventi.length})`, !ee.length && eventi.length > 50, ee.slice(0, 5).join(','));
    const ea = err(avvisi, verifica.avviso); prova(`[${giorno}] Avvisi conformi (${avvisi.length})`, !ea.length, ea.join(','));
    const ep = err(programmi, verifica.programma); prova(`[${giorno}] Programmi palestra conformi (${programmi.length})`, !ep.length, ep.join(','));
    const eg = err([...gps.allenamenti, ...gps.gare], verifica.seduta); prova(`[${giorno}] Sedute GPS conformi (${gps.allenamenti.length} + ${gps.gare.length} gare)`, !eg.length, eg.slice(0, 5).join(','));
    const ev = err(vald, verifica.vald); prova(`[${giorno}] Test VALD conformi (${vald.length})`, !ev.length, ev.join(','));
    const sanitari = verificaNessunDatoSanitario({ profilo, oggi, eventi, avvisi, programmi, gps, vald });
    prova(`[${giorno}] Nessun campo sanitario nei dati per l'atleta`, !sanitari.length, sanitari.join(','));
    // coerenza: nessun GPS da oggi in poi, id unici, valori plausibili
    prova(`[${giorno}] GPS solo di giorni passati`, [...gps.allenamenti, ...gps.gare].every(x => x.data < giorno));
    const ids = eventi.map(e => e.id); prova(`[${giorno}] Id degli eventi unici`, new Set(ids).size === ids.length);
    prova(`[${giorno}] Valori GPS plausibili`, [...gps.allenamenti, ...gps.gare].every(x => x.td_km > 1 && x.td_km < 14 && x.vmax_kmh > 18 && x.vmax_kmh < 37 && x.sprint_m <= x.hsr_m + 400));
    prova(`[${giorno}] Un solo programma palestra attivo`, programmi.filter(p => p.dal <= giorno && p.al >= giorno).length === 1);
    prova(`[${giorno}] Una gara per settimana`, eventi.filter(e => e.tipo === 'gara' && lunediDi(e.data) === lunediDi(giorno)).length === 1);
    prova(`[${giorno}] Stato di oggi coerente`, oggi.data === giorno && (oggi.morning.previsto ? oggi.morning.scadenza === '08:45' : oggi.morning.scadenza === null));
  }

  // 5. questionari demo: readiness = somma delle 5 voci × 4, secondo invio rifiutato, niente testo libero salvato
  fissaOggi('2030-06-03');
  const q = creaServizioDemo();
  memoria.togli('demo_morning'); memoria.togli('demo_rpe');
  const r = await q.inviaMorning({ sonno: 4, recupero: 3, indolenzimento: 4, trauma: 5, motivazione: 4, fastidio: true, dove: 'prova' });
  prova('Morning demo: readiness = somma × 4 (4+3+4+5+4 = 20 → 80)', r.readiness === 80, `readiness=${r.readiness}`);
  const doppio = await q.inviaMorning({ sonno: 1 }).then(() => 'accettato', e => e.codice);
  prova('Morning demo: secondo invio dello stesso giorno rifiutato', doppio === 'GIA_INVIATO', doppio);
  prova('Morning demo: il testo libero «dove» non viene salvato', !JSON.stringify(memoria.leggi('demo_morning')).includes('prova'));
  await q.inviaRpe(6);
  prova('RPE demo: salvato solo sul dispositivo', memoria.leggi('demo_rpe').valore === 6);
  memoria.togli('demo_morning'); memoria.togli('demo_rpe');
  if (copiaLetti === null) memoria.togli('demo_letti'); else memoria.scrivi('demo_letti', copiaLetti);

  // 6. memoria: solo chiavi oasis_, mai quelle dell'app attuale
  prova('Memoria: nessuna chiave dell\'app attuale scritta (lecce_c, lecce_cache, lecce_av)', !['lecce_c', 'lecce_cache', 'lecce_av'].some(k => localStorage.getItem(k) !== null));
  fissaOggi(null);
  prova('Funzione piuGiorni attraversa il cambio d\'anno', piuGiorni('2026-12-31', 1) === '2027-01-01');
}

esegui().catch(e => prova('Esecuzione delle prove', false, e.stack)).finally(() => {
  const ko = risultati.filter(r => !r.ok);
  document.getElementById('lista').innerHTML = risultati.map(r => `<li class="${r.ok ? 'ok' : 'ko'}">${r.ok ? '✓' : '✗'} ${r.nome}${r.dettaglio && !r.ok ? ' — ' + r.dettaglio : ''}</li>`).join('');
  document.getElementById('esito').textContent = ko.length ? `${ko.length} prove NON superate su ${risultati.length}` : `Tutte le ${risultati.length} prove superate`;
  window.ESITO = { totale: risultati.length, falliti: ko };
});
