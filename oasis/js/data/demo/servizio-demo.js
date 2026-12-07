// SERVIZIO DEMO: stessi metodi del servizio reale, dati inventati generati sul telefono.
// Non fa NESSUNA chiamata di rete. Le "risposte" ai questionari e gli avvisi letti restano
// solo in questo browser (chiavi oasis_demo_…), e si cancellano da «Il mio profilo».
import { oggiIso, oraAdesso } from '../../core/format.js';
import { memoria } from '../../core/store.js';
import { PROFILO_DEMO, creaEventi, creaGps, creaVald, creaAvvisi, creaProgrammi, AVVISI_GIA_LETTI } from './dati-demo.js';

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
  const risposta = (tipo) => {
    const r = memoria.leggi('demo_' + tipo, null);
    return r && r.data === oggiIso() ? r : null;
  };

  return {
    profilo: () => attesa(PROFILO_DEMO),

    oggi() {
      const { oggi, eventi } = base();
      const diOggi = eventi.filter(e => e.data === oggi);
      const riposo = diOggi.some(e => e.tipo === 'riposo');
      const seduta = diOggi.find(e => ['allenamento', 'recupero', 'gara'].includes(e.tipo) && e.ora);
      const m = risposta('morning'), r = risposta('rpe');
      const piu = (ora, min) => { const [h, mm] = ora.split(':').map(Number); const t = h * 60 + mm + min; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
      const durata = seduta?.tipo === 'gara' ? 120 : 90;
      return attesa({
        data: oggi,
        morning: { previsto: !riposo, scadenza: riposo ? null : SCADENZA_MORNING, compilato: !!m, ora: m?.ora ?? null, readiness: m?.readiness ?? null },
        rpe: seduta
          ? { previsto: true, apertura: piu(seduta.ora, durata), scadenza: piu(seduta.ora, durata + 120), compilato: !!r, ora: r?.ora ?? null }
          : { previsto: false, apertura: null, scadenza: null, compilato: false, ora: null },
      });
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

    // Questionari: restano su questo dispositivo fino a domani. Nessun invio.
    inviaMorning(risposte) {
      if (risposta('morning')) return Promise.reject(Object.assign(new Error('già inviato'), { codice: 'GIA_INVIATO' }));
      const voci = ['sonno', 'recupero', 'indolenzimento', 'trauma', 'motivazione'];
      const readiness = voci.reduce((s, k) => s + Number(risposte[k] || 0), 0) * 4;
      memoria.scrivi('demo_morning', { data: oggiIso(), ora: oraAdesso(), readiness });
      return attesa({ readiness });
    },
    inviaRpe(valore) {
      if (risposta('rpe')) return Promise.reject(Object.assign(new Error('già inviato'), { codice: 'GIA_INVIATO' }));
      memoria.scrivi('demo_rpe', { data: oggiIso(), ora: oraAdesso(), valore });
      return attesa(true);
    },
  };
}
