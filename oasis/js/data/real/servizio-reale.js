// SERVIZIO DEI DATI REALI · SOLO SCHELETRO (Fase A – fondazione frontend).
// In questa fase NON fa nessuna chiamata di rete, non legge il codice personale dell'app attuale
// (localStorage lecce_c) e non contiene indirizzi o chiavi. Ogni metodo risponde "non collegato".
//
// Collegamenti previsti nelle fasi successive (da autorizzare uno per uno):
//   profilo, oggi, eventi, avvisi  → nuovo endpoint di lettura con accesso personale (non i codici attuali)
//   programmiPalestra              → due adattatori separati: forza.json e foglio «Schede palestra»
//   gps, vald                      → esportazione solo dei dati del singolo giocatore, già filtrati
//   inviaMorning, inviaRpe          → modulo in parallelo per 2 settimane; RPE ufficiale resta nel Database
export class NonCollegato extends Error {
  constructor(metodo) { super('Dati reali non collegati: ' + metodo); this.codice = 'NON_COLLEGATO'; }
}

export function creaServizioReale() {
  const non = (metodo) => () => Promise.reject(new NonCollegato(metodo));
  return {
    profilo: non('profilo'),
    oggi: non('oggi'),
    eventi: non('eventi'),
    avvisi: non('avvisi'),
    segnaAvviso: non('segnaAvviso'),
    segnaTuttiLetti: non('segnaTuttiLetti'),
    programmiPalestra: non('programmiPalestra'),
    gps: non('gps'),
    vald: non('vald'),
    inviaMorning: non('inviaMorning'),
    inviaRpe: non('inviaRpe'),
  };
}
