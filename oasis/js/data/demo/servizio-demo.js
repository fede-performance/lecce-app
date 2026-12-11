// SERVIZIO DEMO: stessi metodi del servizio reale, dati inventati generati sul telefono.
// Non fa NESSUNA chiamata di rete. Le "risposte" ai questionari e gli avvisi letti restano
// solo in questo browser (chiavi oasis_demo_…), e si cancellano da «Il mio profilo».
import { oggiIso, oraAdesso } from '../../core/format.js';
import { memoria } from '../../core/store.js';
import { PROFILO_DEMO, creaEventi, creaGps, creaVald, creaAvvisi, creaProgrammi, creaRadar, AVVISI_GIA_LETTI } from './dati-demo.js';
import { registraMorning, registraRpe, statoAtleta, morningDaCorreggere } from '../../questionari/archivio-demo.js';

const attesa = (v) => new Promise(r => setTimeout(() => r(structuredClone(v)), 60));
const SCADENZA_MORNING = '08:45';

export function creaServizioDemo() {
  const cache = {};
  const base = () => {
    const oggi = oggiIso();
    if (cache.oggi !== oggi) {
      const eventi = creaEventi(oggi);
      Object.assign(cache, { oggi, eventi, gps: creaGps(oggi, eventi), vald: creaVald(oggi), avvisi: creaAvvisi(oggi), programmi: creaProgrammi(oggi) });
    }
    return cache;
  };
  const letti = () => memoria.leggi('demo_letti', null) ?? [...AVVISI_GIA_LETTI];

  return {
    profilo: () => attesa(PROFILO_DEMO),

    oggi() {
      const { oggi, eventi } = base();
      const riposo = eventi.some(e => e.data === oggi && e.tipo === 'riposo');
      const st = statoAtleta(PROFILO_DEMO.id);
      // per «Oggi» basta la prima seduta ancora da compilare (o l'ultima, se sono tutte compilate)
      const voce = st.sedute.find(x => x.stato !== 'compilata') || st.sedute[st.sedute.length - 1];
      return attesa({
        data: oggi,
        morning: { previsto: !riposo, scadenza: riposo ? null : SCADENZA_MORNING, ...st.morning },
        rpe: voce
          ? { previsto: true, apertura: voce.seduta.apertura, scadenza: voce.seduta.scadenza, compilato: voce.stato === 'compilata', ora: voce.ora_invio }
          : { previsto: false, apertura: null, scadenza: null, compilato: false, ora: null },
      });
    },

    // Sedute di oggi con lo stato dell'RPE: il giocatore non sceglie la seduta, la decide l'orario (o lo sblocco dello staff).
    rpeContesto() {
      const st = statoAtleta(PROFILO_DEMO.id);
      return attesa({ data: oggiIso(), ora: oraAdesso(), sedute: st.sedute });
    },

    eventi(dal, al) {
      const { eventi } = base();
      return attesa(eventi.filter(e => (!dal || e.data >= dal) && (!al || e.data <= al)));
    },

    avvisi() {
      const l = new Set(letti());
      return attesa(base().avvisi.map(a => ({ ...a, letto: l.has(a.id) })));
    },
    segnaAvviso(id, letto) {
      const l = new Set(letti());
      letto ? l.add(id) : l.delete(id);
      memoria.scrivi('demo_letti', [...l]);
      return attesa(true);
    },
    segnaTuttiLetti() {
      memoria.scrivi('demo_letti', base().avvisi.map(a => a.id));
      return attesa(true);
    },

    programmiPalestra: () => attesa(base().programmi),
    gps: () => attesa(base().gps),
    vald: () => attesa(base().vald),
    radar: () => { const b = base(); return attesa(creaRadar(b.oggi, b.gps, b.vald)); },

    // Questionari: archivio demo su questo browser (oasis_demo_archivio). Nessun invio.
    // All'atleta tornano SOLO esito e readiness: niente zone, niente storico dei sintomi.
    // correzione = nuova versione del Morning di oggi (la precedente resta salvata, non si cancella).
    inviaMorning(risposte, zone = [], { correzione = false } = {}) {
      try { const r = registraMorning(PROFILO_DEMO.id, risposte, zone, { correzione }); return attesa({ readiness: r.readiness, invio: r.questionario.revisione }); }
      catch (e) { return Promise.reject(e); }
    },
    // Solo per correggere: le risposte dell'ultimo invio di OGGI dell'atleta stesso (mai i giorni passati).
    morningDaCorreggere: () => attesa(morningDaCorreggere(PROFILO_DEMO.id)),
    inviaRpe({ seduta_id, valore }) {
      try { const r = registraRpe(PROFILO_DEMO.id, seduta_id, valore); return attesa({ valore: r.valore }); }
      catch (e) { return Promise.reject(e); }
    },
  };
}
