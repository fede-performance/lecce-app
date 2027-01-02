// Prove automatiche di OASIS Athlete: contratti dei dati, nessun dato sanitario, traduzioni complete,
// coerenza dei numeri demo. Aprire /oasis/prove/ dal server locale: il risultato è in pagina e in window.ESITO.
import it from '../js/core/strings/it.js';
import en from '../js/core/strings/en.js';
import es from '../js/core/strings/es.js';
import de from '../js/core/strings/de.js';
import fr from '../js/core/strings/fr.js';
import pt from '../js/core/strings/pt.js';
import { verifica, verificaNessunDatoSanitario, METODI_SERVIZIO } from '../js/data/contratti.js';
import { creaServizioDemo } from '../js/data/demo/servizio-demo.js';
import { creaServizioReale, daSportASedute, daSaltiAVald } from '../js/data/real/servizio-reale.js';
import playerId, { vistaRadar } from '../js/screens/player-id.js';
import { fissaOggi, fissaOra, piuGiorni, lunediDi } from '../js/core/format.js';
import { MORNING, readiness, morningCompleto, SCALA_RPE, valoreRpeAmmesso, RPE_ETICHETTE } from '../js/questionari/definizioni.js';
import { ZONE, FORME, REGIONI, CATEGORIE, SEGMENTI, LIVELLI, DISTRETTI, SAGOMA_PATH, VERSIONE_BODYMAP, VALORE_NESSUNA_ZONA, ALIAS_STORICI, SEPARATORE_STORICO, NOMI_BRIEF, ESEMPI_CALCIO,
  zona, vistePer, valoreStorico, sceltaZona, boxSegmento, tabellaCorrispondenza, scriveStorico } from '../js/questionari/bodymap-dati.js';
import { registraMorning, registraRpe, sbloccaRpe, statoAtleta, morningDaCorreggere, statoSedute, leggiArchivio, generaStoricoPrecedente, vistaUnificataMorning, tabelleOasis, RPE_ANOMALO_DEMO, limiteCorrezione, IMPOSTAZIONI_MORNING } from '../js/questionari/archivio-demo.js';
import { datiPerRuolo, permessiEffettivi, puoEsportare, puoVedere, CAMPI_SANITARI, CAMPI_SANITARI_INDIVIDUALI } from '../js/questionari/accesso.js';
import { preparaTabelle, tabelleVista, foglioInfo, xlsx, csv } from '../js/questionari/esporta.js';
import { creaBodyMap } from '../js/questionari/bodymap.js';
import { memoria } from '../js/core/store.js';
import profilo from '../js/screens/profilo.js';
import { scegliModalita, modalitaAttiva } from '../js/data/servizio.js';
import { CONFIG } from '../js/config.js';
import { fileSquadra, stemma, titoloConStemmi, garaConStemma, avversaria } from '../js/ui/stemmi.js';
import { fotoGiocatore, chiaveNome, creditFoto } from '../js/ui/foto.js';
import { FOTO, FONTI } from '../js/ui/foto-elenco.js';
import { ambiente, statoDiBase, daB64u as daB64uNotifiche } from '../js/core/notifiche.js';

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
  // (01/01/2027) spagnolo e tedesco: stesse regole dell'inglese
  for (const [nome, L] of [['ES', es], ['DE', de], ['FR', fr], ['PT', pt]]) {
    const kl = Object.keys(L);
    prova(`IT/${nome}: stesse chiavi`, ki.length === kl.length && ki.every(k => k in L), `mancanti: ${ki.filter(k => !(k in L)).join(',')} in più: ${kl.filter(k => !(k in it)).join(',')}`);
    prova(`IT/${nome}: nessun testo vuoto`, kl.every(k => String(L[k]).trim()));
    const d = ki.filter(k => k in L && seg(it[k]) !== seg(L[k]));
    prova(`IT/${nome}: stessi segnaposto {…}`, !d.length, d.join(','));
  }

  // 2. servizi: stessi metodi
  const demo = creaServizioDemo(), reale = creaServizioReale();
  prova('Servizio demo: tutti i metodi del contratto', METODI_SERVIZIO.every(m => typeof demo[m] === 'function'));
  prova('Servizio reale: tutti i metodi del contratto', METODI_SERVIZIO.every(m => typeof reale[m] === 'function'));

  // 3. senza indirizzo dell'API lo scheletro reale non fa chiamate di rete e risponde NON_COLLEGATO
  const fetchOriginale = window.fetch; let chiamate = 0;
  window.fetch = (...a) => { chiamate++; return fetchOriginale(...a); };
  const apiConfigurata = CONFIG.api;
  CONFIG.api = null;
  const esitiReali = await Promise.allSettled(METODI_SERVIZIO.map(m => reale[m]()));
  CONFIG.api = apiConfigurata;
  // 3b. (14/12/2026, rilascio) con l'indirizzo di produzione ma senza telefono collegato: nessuna chiamata di rete
  const tokenPrima = memoria.leggi('token_dispositivo', null);   // nel browser delle prove non c'è mai un telefono collegato
  const esitiSenzaToken = tokenPrima ? [] : await Promise.allSettled(METODI_SERVIZIO.map(m => reale[m]()));
  window.fetch = fetchOriginale;
  prova('Servizio reale: nessuna chiamata di rete', chiamate === 0, `chiamate=${chiamate}`);
  prova('Servizio reale: ogni metodo risponde NON_COLLEGATO', esitiReali.every(e => e.status === 'rejected' && e.reason.codice === 'NON_COLLEGATO'));
  // (31/12/2026) anche gli avvisi ora vengono dal server: senza telefono collegato ogni metodo è rifiutato
  prova('Servizio reale con l\'API ma senza telefono collegato: ogni metodo rifiutato, nessuna chiamata', !tokenPrima
    && esitiSenzaToken.length === METODI_SERVIZIO.length && esitiSenzaToken.every(e => e.status === 'rejected'));
  prova('Rilascio: API di produzione in https, modalità reale fuori dal PC', /^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(CONFIG.api || '') && CONFIG.modalita === 'reale');
  const csp = (await (await fetchOriginale('../index.html', { cache: 'no-store' })).text()).match(/connect-src ([^;]+);/);
  prova('Rilascio: la CSP ammette solo questo sito e l\'API di produzione (niente localhost)', !!csp && csp[1].trim() === `'self' ${CONFIG.api}`, csp && csp[1]);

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

  if (copiaLetti === null) memoria.togli('demo_letti'); else memoria.scrivi('demo_letti', copiaLetti);

  // 7. QUESTIONARI (dal 08/12/2026; Body Map 2.0, scala RPE definitiva, correzioni) -----------------------
  // 7a. definizioni e scala RPE
  prova('Morning: 5 voci nelle colonne E, F, G, H, K del foglio', MORNING.voci.map(v => v.colonna).join() === 'E,F,G,H,K');
  prova('Morning: domande ed estremi presenti in IT e in EN', MORNING.voci.every(v => ['domanda', 'min', 'max'].every(k => v[k].it && v[k].en)));
  prova('Morning e RPE: domande, estremi, dolore, natura ed etichette anche in ES, DE, FR e PT', ['es', 'de', 'fr', 'pt'].every(l => MORNING.voci.every(v => ['domanda', 'min', 'max'].every(k => v[k][l]))
    && [MORNING.dolore.domanda, MORNING.dolore.dove, MORNING.dolore.dove_aiuto, MORNING.natura.domanda, MORNING.natura.aiuto].every(x => x[l])
    && MORNING.natura.opzioni.every(o => o.nome[l]) && Object.values(RPE_ETICHETTE).every(e => e[l])));
  prova('Body Map: nomi per il giocatore, parti, regioni e categorie anche in ES, DE, FR e PT', ['es', 'de', 'fr', 'pt'].every(l => ZONE.every(z => z.atleta[l])
    && Object.values(SEGMENTI).every(s => s.nome[l]) && Object.values(REGIONI).every(r => r[l]) && CATEGORIE.every(c => c.nome[l]) && DISTRETTI.every(d => d.nome[l])));
  prova('Readiness: tutte 4 → 80, tutte 1 → 20, tutte 5 → 100', readiness({ sonno: 4, recupero: 4, indolenzimento: 4, traumatico: 4, motivazione: 4 }) === 80
    && readiness({ sonno: 1, recupero: 1, indolenzimento: 1, traumatico: 1, motivazione: 1 }) === 20 && readiness({ sonno: 5, recupero: 5, indolenzimento: 5, traumatico: 5, motivazione: 5 }) === 100);
  prova('Readiness: con una voce mancante non si calcola', readiness({ sonno: 4, recupero: 4, indolenzimento: 4, traumatico: 4 }) === null);
  const tutte4 = { sonno: 4, recupero: 4, indolenzimento: 4, traumatico: 4, motivazione: 4 };
  prova('Morning completo: serve il Sì/No; con «Sì» serve almeno una zona; la natura NON è obbligatoria', !morningCompleto(tutte4, []) && morningCompleto({ ...tutte4, dolore: false }, [])
    && !morningCompleto({ ...tutte4, dolore: true }, []) && morningCompleto({ ...tutte4, dolore: true }, [{}]) && morningCompleto({ ...tutte4, dolore: true, natura: null }, [{}]));
  prova('Domanda facoltativa: 4 risposte (muscolo, tendine, osso/articolazione, non saprei) in IT e EN', MORNING.natura.opzioni.map(o => o.k).join() === 'muscolo,tendine,osso_articolazione,non_so'
    && MORNING.natura.opzioni.every(o => o.nome.it && o.nome.en) && MORNING.natura.domanda.it.includes('dove senti principalmente il fastidio'));
  const attesi = Array.from({ length: 20 }, (_, i) => (i + 1) / 2);
  prova('Scala RPE definitiva: 0,5–10 a passi di 0,5 (20 valori), uguale in IT e EN', SCALA_RPE.valori.join() === attesi.join() && SCALA_RPE.versione === 'rpe-1.0');
  prova('Scala RPE: 0, 3,4, 6,25, 10,5 e testo rifiutati; 0,5, 3,5 e 10 accettati', [0, 3.4, 6.25, 10.5, '7', NaN].every(v => !valoreRpeAmmesso(v)) && [0.5, 3.5, 10].every(valoreRpeAmmesso));
  prova('Scala RPE: etichette di riferimento (1, 2, 3, 4, 5, 7, 10) in IT e EN, tutte su valori della scala', Object.keys(RPE_ETICHETTE).map(Number).join() === '1,2,3,4,5,7,10'
    && Object.entries(RPE_ETICHETTE).every(([n, e]) => valoreRpeAmmesso(Number(n)) && e.it && e.en));

  // 7b. dizionario anatomico
  const codici = ZONE.map(z => z.codice);
  prova(`Body Map: codici delle zone unici (${ZONE.length} zone, ${FORME.length} forme)`, new Set(codici).size === codici.length);
  prova('Body Map: ogni zona ha regione, categoria, segmento, nome anatomico e nome per l\'atleta in IT e EN', ZONE.every(z => REGIONI[z.regione] && CATEGORIE.some(c => c.id === z.cat) && SEGMENTI[z.seg]
    && z.anat.it && z.anat.en && z.atleta.it && z.atleta.en && (!z.livello || LIVELLI[z.livello])));
  prova('Body Map: il codice inizia con la sigla della regione', ZONE.every(z => z.codice.startsWith(z.regione + '.')));
  prova('Body Map: 9 categorie dell\'elenco, ognuna con almeno una zona', CATEGORIE.length === 9 && CATEGORIE.every(c => ZONE.some(z => z.cat === c.id)));
  prova('Body Map: ogni zona compare sulla figura (in almeno una vista)', ZONE.every(z => vistePer(z.codice).length >= 1), ZONE.filter(z => !vistePer(z.codice).length).map(z => z.codice).join(','));
  prova('Body Map: id delle forme unici', new Set(FORME.map(f => f.id)).size === FORME.length);
  prova('Body Map: zone centrali solo «C», zone laterali sempre DX e SX', FORME.every(f => (zona(f.codice).centrale ? f.lato === 'C' : ['DX', 'SX'].includes(f.lato)))
    && ZONE.filter(z => !z.centrale).every(z => vistePer(z.codice).every(v => ['DX', 'SX'].every(l => FORME.some(f => f.codice === z.codice && f.vista === v && f.lato === l)))));
  const scoperti = Object.entries(NOMI_BRIEF).filter(([, cc]) => !cc.length || !cc.every(c => zona(c)));
  prova(`Body Map: tutti i ${Object.keys(NOMI_BRIEF).length} nomi anatomici del brief portano a zone esistenti`, !scoperti.length, scoperti.map(x => x[0]).join(','));

  // 7c. corrispondenza con i 12 distretti storici
  const valoriDb = ['Testa - Head', 'Collo - Neck', 'Spalla Sx - L Shoulder', 'Spalla Dx - R Shoulder', 'Schiena alta -Upper Back', 'Schiena bassa - lower back', 'Anca Sx - L Hip', 'Anca Dx - R Hip',
    'Quad Sx', 'Quad Dx', 'Hamstring Sx', 'Hamstring Dx', 'Ginocchio Sx - L Knee', 'Ginocchio Dx - R Knee', 'Polpaccio Sx - L Calf', 'Polpaccio Dx - R Calf', 'Caviglia Sx - L Ankle', 'Caviglia Dx - R Ankle', 'Piede Sx - L Foot', 'Piede Dx - R Foot'];
  prova('Storico: i 12 distretti producono esattamente i 20 testi originali del foglio', DISTRETTI.length === 12 && DISTRETTI.flatMap(d => Object.values(d.storico)).sort().join('|') === valoriDb.slice().sort().join('|'));
  const tc = tabellaCorrispondenza();
  // una zona laterale può andare in un distretto storico senza lato (es. tempia DX → «Testa - Head»): il lato resta nel codice anatomico
  prova('Corrispondenza «certa» o «operativa» → sempre uno dei 20 testi originali; lato giusto quando il distretto storico ha il lato', tc.filter(r => scriveStorico(r.stato_k)).every(r => valoriDb.includes(r.valore_storico)
    && (!/ (Dx|Sx)/.test(r.valore_storico) || r.valore_storico.includes(r.lato === 'DX' ? 'Dx' : 'Sx'))));
  prova('Corrispondenza: restano solo tre stati (certa, operativa, nessuna); «nessuna» → nessun valore storico né proposta', tc.every(r => ['certa', 'operativa', 'nessuna'].includes(r.stato_k))
    && tc.filter(r => r.stato_k === 'nessuna').every(r => !r.valore_storico && !r.proposta), [...new Set(tc.map(r => r.stato_k))].join());
  // mappature operative approvate il 08/12/2026 (non classificazioni cliniche): codice → distretto storico atteso, entrambi i lati
  const OPERATIVE = { 'SP.CLAVICOLARE': 'SPALLA', 'SP.SCAPOLARE': 'SCHIENA_ALTA', 'TP.DORSALE_MEDIA': 'SCHIENA_ALTA', 'TP.PARAV_DORSALE': 'SCHIENA_ALTA', 'TP.SACROILIACA': 'SCHIENA_BASSA',
    'TA.INGUINALE': 'ANCA', 'BA.GLUTEO_MEDIO': 'ANCA', 'BA.GLUTEO_MASSIMO': 'ANCA', 'CM.ADD_LUNGO': 'ANCA', 'TP.TRAPEZIO_SUP': 'SPALLA', 'CM.GRANDE_ADD': 'HAMSTRING' };
  const opKo = [];
  for (const [cod, d] of Object.entries(OPERATIVE)) for (const lato of (zona(cod).centrale ? ['C'] : ['DX', 'SX'])) {
    const s = sceltaZona(cod, lato, 'mappa');
    if (s.corrispondenza !== 'operativa' || s.valore_storico !== valoreStorico(d, lato) || s.codice_completo !== `${cod}.${lato}`) opKo.push(`${cod}.${lato}=${s.corrispondenza}/${s.valore_storico}`);
  }
  prova(`Mappature operative approvate (${Object.keys(OPERATIVE).length} zone, entrambi i lati): stato «operativa» e categoria storica attesa`, !opKo.length, opKo.join(','));
  prova('Mappature operative: sono le sole zone «operativa»', [...new Set(tc.filter(r => r.stato_k === 'operativa').map(r => r.codice.replace(/\.(DX|SX|C)$/, '')))].sort().join() === Object.keys(OPERATIVE).sort().join(),
    [...new Set(tc.filter(r => r.stato_k === 'operativa').map(r => r.codice.replace(/\.(DX|SX|C)$/, '')))].join());
  const SENZA = ['BR.ANTERIORE', 'BR.POSTERIORE', 'GA.GOMITO_ANT', 'GA.GOMITO_POST', 'GA.AVAMBR_ANT', 'GA.AVAMBR_POST', 'PM.POLSO', 'PM.PALMO', 'PM.POLLICE', 'PM.DORSO', 'PM.DITA',
    'TA.STERNALE', 'TA.PETTORALE', 'TA.COSTALE', 'TA.ADD_SUP', 'TA.ADD_INF', 'TA.ADD_LAT', 'CM.MEDIALE_DIST', 'GN.TIBIALE', 'GN.TIB_ANT', 'GN.ESTENSORI', 'GN.PERONEALE'];
  const senzaVere = [...new Set(tc.filter(r => r.stato_k === 'nessuna').map(r => r.codice.replace(/\.(DX|SX|C)$/, '')))].sort();
  prova(`Zone senza categoria storica: esattamente le ${SENZA.length} attese (braccio, avambraccio, mano, torace, addome, gamba anteriore, adduttori distali), tutte selezionabili`,
    senzaVere.join() === SENZA.slice().sort().join() && SENZA.every(c => FORME.some(f => f.codice === c)), senzaVere.join());
  const dallaMappa = new Set(tc.map(r => r.valore_storico).filter(Boolean));
  prova('Storico: tutti i 20 testi si ottengono da almeno una zona «certa» o «operativa»', valoriDb.every(v => dallaMappa.has(v)), valoriDb.filter(v => !dallaMappa.has(v)).join(','));
  prova('Storico: «Nulla - Nothing» e l\'alias «Piede  Dx» riconosciuti', VALORE_NESSUNA_ZONA === 'Nulla - Nothing' && ALIAS_STORICI['Piede  Dx - R Foot'] === 'Piede Dx - R Foot');
  const esempiKo = [];
  for (const [nome, cod, d] of ESEMPI_CALCIO) for (const lato of (zona(cod).centrale ? ['C'] : ['DX', 'SX'])) {
    const s = sceltaZona(cod, lato, 'mappa');
    const ok = d ? scriveStorico(s.corrispondenza) && s.valore_storico === valoreStorico(d, lato) : !scriveStorico(s.corrispondenza) && !s.valore_storico;
    if (!ok || s.codice_completo !== `${cod}.${lato}`) esempiKo.push(`${nome} ${lato}`);
  }
  prova(`Esempi calcistici (${ESEMPI_CALCIO.length}, entrambi i lati): codice e categoria storica attesi`, !esempiKo.length, esempiKo.join(','));
  prova('Esempi: retto femorale, vasti → Quad; bicipite femorale, semitendinoso → Hamstring; gastrocnemio, soleo → Polpaccio; Achille → Caviglia',
    sceltaZona('CA.RF.P', 'DX').valore_storico === 'Quad Dx' && sceltaZona('CA.VM', 'SX').valore_storico === 'Quad Sx' && sceltaZona('CA.VL.M', 'DX').valore_storico === 'Quad Dx'
    && sceltaZona('CP.BF.M', 'SX').valore_storico === 'Hamstring Sx' && sceltaZona('CP.ST.P', 'DX').valore_storico === 'Hamstring Dx'
    && sceltaZona('GP.GASTRO_MED', 'DX').valore_storico === 'Polpaccio Dx - R Calf' && sceltaZona('GP.SOLEO', 'SX').valore_storico === 'Polpaccio Sx - L Calf'
    && sceltaZona('CV.ACHILLE', 'DX').valore_storico === 'Caviglia Dx - R Ankle');
  prova('Zona scelta: conserva il dettaglio anatomico anche quando ha la categoria generica', (() => { const s = sceltaZona('CP.BF.M', 'DX', 'elenco');
    return s.codice === 'CP.BF.M' && s.regione === 'CP' && s.sottoregione && s.livello === 'M' && s.fonte_selezione === 'elenco' && s.versione_bodymap === VERSIONE_BODYMAP && s.valore_storico === 'Hamstring Dx'; })());

  // 7d. geometria: ogni punto dentro la sagoma sta in UNA sola zona; lati giusti; misure al dito
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 200 480'); svg.style.cssText = 'position:absolute;left:-9999px;width:200px;height:480px';
  document.body.appendChild(svg);
  const mk = (d) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.appendChild(p); return p; };
  const sagoma = mk(SAGOMA_PATH);
  for (const vista of ['anteriore', 'posteriore']) {
    const forme = FORME.filter(a => a.vista === vista).map(a => ({ a, p: mk(a.path) }));
    let dentro = 0; const doppi = [], buchi = [];
    for (let y = 0.5; y < 480; y += 1.5) for (let x = 0.5; x < 200; x += 1.5) {
      const pt = new DOMPoint(x + 0.13, y + 0.29);
      if (!sagoma.isPointInFill(pt)) continue;
      dentro++;
      const n = forme.filter(f => f.p.isPointInFill(pt));
      if (n.length > 1) doppi.push(`${x},${y}:${n.map(f => f.a.id).join('+')}`);
      if (n.length === 0) buchi.push(`${x},${y}`);
    }
    prova(`Body Map ${vista}: nessuna zona si sovrappone a un'altra (${dentro} punti controllati)`, !doppi.length, doppi.slice(0, 4).join(' | '));
    prova(`Body Map ${vista}: nessun buco dentro la sagoma`, !buchi.length, buchi.slice(0, 6).join(' | '));
    forme.forEach(f => f.p.remove());
  }
  const xs = (f) => [...f.path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(m => Number(m[1]));
  const metà = (f) => (xs(f).every(x => x >= 99.95) ? 'destra' : xs(f).every(x => x <= 100.05) ? 'sinistra' : 'entrambe');
  const latiKo = FORME.filter(f => (f.lato === 'C' ? metà(f) !== 'entrambe' : metà(f) !== (((f.vista === 'anteriore') === (f.lato === 'SX')) ? 'destra' : 'sinistra')));
  prova('Body Map: lati giusti (davanti: SX a destra dello schermo; dietro: DX a destra; centrali su entrambe le metà)', !latiKo.length, latiKo.slice(0, 5).map(f => f.id).join(','));
  // misura al dito: con la parte ingrandita su una tela larga 300 px (telefono), ogni zona deve offrire
  // un tratto pieno di almeno 34 px sia in orizzontale sia in verticale (≈ 9 mm)
  const LARGH = 300, SOGLIA = 34, piccole = [], misure = [];
  for (const f of FORME) {
    const zz = zona(f.codice), box = boxSegmento(zz.seg, f.lato === 'C' ? 'DX' : f.lato, f.vista);
    const scala = Math.min(LARGH / box[2], LARGH * 1.5 / box[3]);
    const p = mk(f.path), bb = p.getBBox(), passo = 0.25;
    const pieno = (x, y) => { const pt = new DOMPoint(x, y); return p.isPointInFill(pt) && sagoma.isPointInFill(pt); };
    let maxO = 0, maxV = 0;
    for (let y = bb.y + passo / 2; y < bb.y + bb.height; y += passo * 2) { let run = 0; for (let x = bb.x; x <= bb.x + bb.width; x += passo) { run = pieno(x, y) ? run + passo : 0; maxO = Math.max(maxO, run); } }
    for (let x = bb.x + passo / 2; x < bb.x + bb.width; x += passo * 2) { let run = 0; for (let y = bb.y; y <= bb.y + bb.height; y += passo) { run = pieno(x, y) ? run + passo : 0; maxV = Math.max(maxV, run); } }
    p.remove();
    const o = Math.round(maxO * scala), v = Math.round(maxV * scala);
    misure.push({ id: f.id, o, v });
    if (o < SOGLIA || v < SOGLIA) piccole.push(`${f.id} ${o}×${v}px`);
  }
  window.MISURE_BODYMAP = misure;
  const minimo = misure.reduce((m, x) => Math.min(m, x.o, x.v), Infinity);
  prova(`Body Map: ogni zona ingrandita misura almeno ${SOGLIA}×${SOGLIA} px sul telefono (minimo trovato ${minimo} px)`, !piccole.length, piccole.join(' | '));
  svg.remove();

  // 7e. componente: ogni zona si seleziona dalla figura (dopo l'ingrandimento) e dall'elenco con lo stesso codice
  const tela = document.createElement('div'); tela.style.cssText = 'position:absolute;left:-9999px;width:320px'; document.body.appendChild(tela);
  let ultime = [];
  const bm = creaBodyMap(tela, { alCambio: (z) => { ultime = z; } });
  const clic = (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  const nonSelezionabili = [], codiceErrato = [];
  prova('Componente: sulla figura intera le zone non sono caselle (il tocco ingrandisce)', !tela.querySelector('[role="checkbox"]') && bm.stato().zoom === null);
  clic(tela.querySelector('[data-forma="anteriore:CA.RF.P:DX"]'));
  prova('Componente: un tocco sulla coscia destra ingrandisce la coscia destra, senza selezionare', bm.stato().zoom?.seg === 'coscia' && bm.stato().zoom?.lato === 'DX' && !ultime.length);
  for (const f of FORME) {
    bm.vista(f.vista); bm.ingrandisci(zona(f.codice).seg, f.lato === 'C' ? 'DX' : f.lato);
    const el = tela.querySelector(`[data-forma="${CSS.escape(f.id)}"][role="checkbox"]`);
    if (!el) { nonSelezionabili.push(f.id); continue; }
    clic(el);
    const z = ultime.find(x => x.codice_completo === f.chiave);
    if (!z || z.lato !== f.lato || z.vista !== f.vista || z.fonte_selezione !== 'mappa') codiceErrato.push(f.id);
    clic(tela.querySelector(`[data-forma="${CSS.escape(f.id)}"]`));
    if (ultime.some(x => x.codice_completo === f.chiave)) codiceErrato.push(f.id + ' (non si toglie)');
  }
  prova(`Componente: tutte le ${FORME.length} forme selezionabili dopo l'ingrandimento`, !nonSelezionabili.length, nonSelezionabili.slice(0, 6).join(','));
  prova('Componente: ogni tocco registra codice, lato e vista giusti; un secondo tocco toglie la zona', !codiceErrato.length, codiceErrato.slice(0, 6).join(','));
  bm.intero(); bm.vista('anteriore'); bm.ingrandisci('coscia', 'DX');
  ['anteriore:CA.RF.P:DX', 'anteriore:CA.VM:DX', 'anteriore:CA.VL.M:DX'].forEach(id => clic(tela.querySelector(`[data-forma="${id}"]`)));
  bm.vista('posteriore');
  prova('Componente: cambiando vista resta ingrandita la stessa parte e lo stesso lato', bm.stato().zoom.seg === 'coscia' && bm.stato().zoom.lato === 'DX');
  clic(tela.querySelector('[data-forma="posteriore:CP.BF.M:DX"]'));
  prova('Componente: scelta multipla su due viste (3 zone davanti + 1 dietro)', ultime.map(z => z.codice_completo).join() === 'CA.RF.P.DX,CA.VM.DX,CA.VL.M.DX,CP.BF.M.DX', ultime.map(z => z.codice_completo).join());
  prova('Componente: conferma «Zona selezionata: …» dopo il tocco', /Zona selezionata|Area selected/.test(tela.querySelector('.bm-lente')?.textContent || ''));
  clic(tela.querySelector('[data-togli="CA.VM.DX"]'));
  prova('Componente: × toglie la zona dall\'elenco delle scelte', ultime.length === 3 && !ultime.some(z => z.codice_completo === 'CA.VM.DX'));
  clic(tela.querySelector('[data-intero]'));
  await new Promise(r => setTimeout(r, 420));
  prova('Componente: «Corpo intero» torna alla figura intera e tiene le scelte', bm.stato().zoom === null && ultime.length === 3 && tela.querySelectorAll('.bm-area.sel').length >= 1);
  clic(tela.querySelector('[data-cancella]'));
  prova('Componente: «Cancella tutte» svuota le scelte', ultime.length === 0);
  bm.modo('elenco');
  const elencoKo = [];
  for (const c of CATEGORIE) {
    bm.categoria(c.id);
    for (const zz of ZONE.filter(z => z.cat === c.id)) for (const l of (zz.centrale ? ['C'] : ['DX', 'SX'])) {
      const b = tela.querySelector(`[data-elenco="${CSS.escape(zz.codice)}"][data-lato="${l}"]`);
      if (!b) { elencoKo.push(`${zz.codice}.${l} manca`); continue; }
      clic(b);
      const z = ultime.find(x => x.codice_completo === `${zz.codice}.${l}`);
      const m = sceltaZona(zz.codice, l, 'mappa');
      if (!z || z.fonte_selezione !== 'elenco' || z.valore_storico !== m.valore_storico || z.corrispondenza !== m.corrispondenza) elencoKo.push(`${zz.codice}.${l}`);
      clic(tela.querySelector(`[data-elenco="${CSS.escape(zz.codice)}"][data-lato="${l}"]`));
    }
  }
  prova('Elenco ↔ figura: ogni zona e lato dell\'elenco registra lo stesso codice e la stessa categoria storica della figura', !elencoKo.length && !ultime.length, elencoKo.slice(0, 6).join(','));
  tela.remove();

  // 7f. archivio: Morning, natura facoltativa, correzioni nella stessa giornata
  const copiaArchivio = localStorage.getItem('oasis_demo_archivio');
  localStorage.removeItem('oasis_demo_archivio');
  fissaOggi('2026-12-09'); fissaOra('08:10');                // mercoledì: allenamento 10:30–12:00 (MD-4)
  const errCodice = (f) => { try { f(); return 'accettato'; } catch (e) { return e.codice; } };
  prova('Archivio: Morning incompleto rifiutato («Sì» senza zone)', errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: true }, [])) === 'INCOMPLETO');
  prova('Archivio: zona inesistente rifiutata; zona centrale con lato DX rifiutata', errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: true }, [{ codice: 'XX.NIENTE', lato: 'DX' }])) === 'ZONA_SCONOSCIUTA'
    && errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: true }, [{ codice: 'TA.STERNALE', lato: 'DX' }])) === 'ZONA_SCONOSCIUTA');
  prova('Archivio: stessa zona due volte rifiutata', errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: true }, [{ codice: 'CA.VM', lato: 'DX' }, { codice: 'CA.VM', lato: 'DX' }])) === 'ZONA_DOPPIA');
  prova('Archivio: natura non prevista rifiutata', errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: true, natura: 'frattura' }, [{ codice: 'CA.VM', lato: 'DX' }])) === 'VALORE_NON_AMMESSO');
  prova('Archivio: correzione senza un invio di oggi rifiutata', errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: false }, [], { correzione: true })) === 'NIENTE_DA_CORREGGERE');
  prova('Archivio: dopo i rifiuti l\'archivio è ancora vuoto', leggiArchivio().questionari.length === 0);
  const zone2 = [sceltaZona('CA.RF.P', 'SX', 'mappa', 'anteriore'), sceltaZona('GI.MEDIALE', 'DX', 'elenco')];
  const m1 = registraMorning('demo-08', { ...tutte4, dolore: true }, zone2);            // senza natura: si invia lo stesso
  let ar = leggiArchivio();
  prova('Archivio: 1 questionario + 1 riga risposte + 2 righe zone collegate allo stesso id; natura vuota ammessa', ar.questionari.length === 1 && ar.risposte_morning.length === 1 && ar.zone_bodymap.length === 2
    && ar.zone_bodymap.every(z => z.questionario_id === m1.questionario.id) && ar.risposte_morning[0].readiness === 80 && ar.risposte_morning[0].natura_fastidio === null);
  const q1 = ar.questionari[0];
  prova('Archivio: il questionario ha id, giocatore, data e ora, tipo, versione, revisione 1', ['id', 'giocatore_id', 'creato_server', 'tipo', 'versione', 'stato', 'data_riferimento'].every(k => q1[k])
    && q1.versione === MORNING.versione && q1.seduta_id === null && q1.revisione === 1 && q1.gruppo_id === q1.id && q1.sostituisce_id === null);
  const descr = ar.zone_bodymap.map(z => `${z.codice_completo}|${z.regione}|${z.lato}|${z.vista}|${z.fonte_selezione}|${z.valore_storico}`).join(' ');
  prova('Archivio: ogni zona salvata con codice, regione, lato, vista, fonte e categoria storica', descr === 'CA.RF.P.SX|CA|SX|anteriore|mappa|Quad Sx GI.MEDIALE.DX|GI|DX|anteriore|elenco|Ginocchio Dx - R Knee', descr);
  prova('Archivio: secondo Morning dello stesso giorno senza «correzione» rifiutato (niente duplicati)', errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: false }, [])) === 'GIA_INVIATO');
  fissaOra('08:31');
  const m2 = registraMorning('demo-08', { ...tutte4, sonno: 2, dolore: true, natura: 'muscolo' }, [sceltaZona('CP.BF.M', 'DX', 'mappa', 'posteriore')], { correzione: true });
  fissaOra('09:02');
  const m3 = registraMorning('demo-08', { ...tutte4, sonno: 3, dolore: false }, [], { correzione: true });
  ar = leggiArchivio();
  const gruppo = ar.questionari.filter(q => q.giocatore_id === 'demo-08' && q.tipo === 'morning');
  prova('Correzioni: tre invii conservati (nessuno cancellato), stesso gruppo, revisioni 1-2-3 a catena', gruppo.length === 3 && new Set(gruppo.map(q => q.gruppo_id)).size === 1
    && gruppo.map(q => q.revisione).join() === '1,2,3' && m2.questionario.sostituisce_id === q1.id && m3.questionario.sostituisce_id === m2.questionario.id);
  prova('Correzioni: la prima risposta resta identica (zone comprese)', ar.risposte_morning.find(r => r.questionario_id === q1.id).sonno === 4 && ar.zone_bodymap.filter(z => z.questionario_id === q1.id).length === 2);
  prova('Correzioni: ogni invio ha la sua data e ora', gruppo.map(q => q.creato_server.slice(11, 16)).join() === '08:10,08:31,09:02', gruppo.map(q => q.creato_server).join());
  const tabV = tabelleOasis({ dal: '2026-12-09', al: '2026-12-09', giocatori: ['demo-08'] }), tabS = tabelleOasis({ dal: '2026-12-09', al: '2026-12-09', giocatori: ['demo-08'], soloValide: true });
  prova('Correzioni: valida solo l\'ultima; con «solo valide» resta una riga e nessuna zona delle versioni superate', tabV.questionari.filter(q => q.valido).map(q => q.id).join() === m3.questionario.id
    && tabS.questionari.length === 1 && tabS.zone_bodymap.length === 0 && tabV.zone_bodymap.length === 3);
  const sa = statoAtleta('demo-08');
  prova('Atleta: dopo l\'invio vede solo esito, ora, n. invii e readiness (nessuna zona, nessuna natura)', sa.morning.readiness === 76 && sa.morning.invii === 3 && sa.morning.prima_ora === '08:10'
    && !/zone|codice|natura|Quad|valore_storico/.test(JSON.stringify(sa)), JSON.stringify(sa.morning));
  const dc = morningDaCorreggere('demo-08');
  prova('Atleta: per correggere riceve solo il SUO ultimo invio di OGGI', dc.ora === '09:02' && dc.risposte.sonno === 3 && dc.zone.length === 0 && morningDaCorreggere('demo-07') === null);
  prova('Limite correzione: un solo valore configurabile, 12:00 per decisione del 08/12/2026', limiteCorrezione() === '12:00' && IMPOSTAZIONI_MORNING.limite_correzione === '12:00');
  fissaOra('11:59');
  prova('Limite correzione: alle 11:59 si può ancora correggere', statoAtleta('demo-08').morning.correggibile === true && morningDaCorreggere('demo-08') !== null);
  fissaOra('12:00');
  const m4 = errCodice(() => registraMorning('demo-08', { ...tutte4, sonno: 5, dolore: false }, [], { correzione: true }));
  prova('Limite correzione: alle 12:00 la correzione è ancora accettata (limite compreso)', m4 === 'accettato', m4);
  fissaOra('12:01');
  const saChiuso = statoAtleta('demo-08');
  prova('Limite correzione: alle 12:01 rifiutata (CORREZIONE_SCADUTA), pulsante non più offerto, risposte non riaperte',
    errCodice(() => registraMorning('demo-08', { ...tutte4, sonno: 1, dolore: false }, [], { correzione: true })) === 'CORREZIONE_SCADUTA'
    && saChiuso.morning.correggibile === false && saChiuso.morning.limite_correzione === '12:00' && morningDaCorreggere('demo-08') === null);
  const gruppo4 = leggiArchivio().questionari.filter(q => q.tipo === 'morning' && q.giocatore_id === 'demo-08' && q.data_riferimento === '2026-12-09');
  const tab4 = tabelleOasis({ dal: '2026-12-09', al: '2026-12-09', giocatori: ['demo-08'], soloValide: true });
  const valida4 = leggiArchivio().risposte_morning.find(r => r.questionario_id === tab4.questionari[0]?.id);
  prova('Limite correzione: tutti e 4 gli invii conservati; per conteggio e readiness vale l\'ultimo valido (quello delle 12:00)', gruppo4.length === 4 && tab4.questionari.length === 1
    && tab4.questionari[0].revisione === 4 && valida4?.sonno === 5 && saChiuso.morning.readiness === valida4.readiness && saChiuso.morning.invii === 4, `${gruppo4.length} invii, readiness ${saChiuso.morning.readiness}`);
  fissaOra('08:10');
  fissaOggi('2026-12-10');
  prova('Atleta: il giorno dopo non c\'è più niente da correggere', morningDaCorreggere('demo-08') === null && errCodice(() => registraMorning('demo-08', { ...tutte4, dolore: false }, [], { correzione: true })) === 'NIENTE_DA_CORREGGERE');
  fissaOggi('2026-12-09');

  // 7g. RPE: legato alla seduta di oggi, finestra di 2 ore, sblocco, scala unica
  const seduta = sa.sedute[0].seduta;
  prova('RPE: prima della fine della seduta non si compila', errCodice(() => registraRpe('demo-08', seduta.id, 6)) === 'SEDUTA_NON_APERTA');
  fissaOra('12:30');
  prova('RPE: seduta di un altro giorno rifiutata', errCodice(() => registraRpe('demo-08', 'S-ev-2026-12-10-0', 6)) === 'SEDUTA_SCONOSCIUTA');
  prova('RPE: valori fuori scala rifiutati (0, 3,4, 6,25)', [0, 3.4, 6.25].every(v => errCodice(() => registraRpe('demo-08', seduta.id, v)) === 'VALORE_NON_AMMESSO'));
  registraRpe('demo-08', seduta.id, 6.5);
  prova('RPE: salvato con seduta e versione della scala', leggiArchivio().risposte_rpe[0].seduta_id === seduta.id && leggiArchivio().risposte_rpe[0].valore === 6.5
    && leggiArchivio().questionari.find(q => q.tipo === 'rpe').versione === 'rpe-1.0');
  prova('RPE: secondo invio per la stessa seduta rifiutato', errCodice(() => registraRpe('demo-08', seduta.id, 5)) === 'GIA_INVIATO');
  fissaOra('14:01');
  prova('RPE: dopo 2 ore dalla fine la finestra è chiusa', errCodice(() => registraRpe('demo-07', seduta.id, 5)) === 'SEDUTA_NON_APERTA');
  sbloccaRpe('demo-07', seduta.id, 'prova');
  prova('RPE: con lo sblocco dello staff si compila (segnato «in ritardo»)', errCodice(() => registraRpe('demo-07', seduta.id, 5)) === 'accettato' && leggiArchivio().risposte_rpe.some(r => r.in_ritardo));
  const due = [{ id: 's1', apertura: '12:00', scadenza: '14:00' }, { id: 's2', apertura: '17:00', scadenza: '19:00' }];
  prova('RPE: con due sedute nello stesso giorno è aperta solo quella giusta', statoSedute(due, '13:00').map(x => x.stato).join() === 'aperta,non_aperta'
    && statoSedute(due, '17:30', new Set(['s1'])).map(x => x.stato).join() === 'compilata,aperta' && statoSedute(due, '20:00', new Set(), new Set(['s2'])).map(x => x.stato).join() === 'chiusa,sbloccata');

  // 7h. permessi applicati AI DATI (accesso.js), non solo alla pagina
  const filtri = { dal: '2026-11-20', al: '2026-12-09' };
  const campiVietati = /zone_bodymap|natura_fastidio|J_dove|codice_completo|valore_storico|"dove"/;
  const conZone = (d) => d.oasis.zone_bodymap.length > 0;
  const dAdmin = datiPerRuolo('admin', filtri), dSan = datiPerRuolo('sanitario', filtri), dTec = datiPerRuolo('tecnico', filtri), dStaff = datiPerRuolo('staff', filtri);
  const senzaZone = (d) => !d.oasis.zone_bodymap.length && !d.oasis.risposte_morning.some(r => 'natura_fastidio' in r) && !(d.storico?.morning || []).some(r => 'J_dove' in r)
    && !(d.unificata || []).some(r => 'dove' in r) && !/natura_fastidio|J_dove|codice_completo|valore_storico|"dove"/.test(JSON.stringify(d));   // zone_bodymap c'è, ma vuoto
  prova('Accesso Admin: Morning, Body Map, RPE, storico e sblocco', conZone(dAdmin) && dAdmin.oasis.risposte_rpe.length && dAdmin.storico && dAdmin.permessi.sblocco);
  prova('Accesso Sanitario: Morning, Body Map e RPE; niente sblocco', conZone(dSan) && dSan.oasis.risposte_rpe.length && !dSan.permessi.sblocco);
  prova('Accesso Tecnico: Morning e RPE, NESSUN dettaglio anatomico nei dati (zone, natura, «dove» dello storico)', senzaZone(dTec) && dTec.oasis.risposte_rpe.length && dTec.oasis.risposte_morning.length);
  prova('Accesso Staff: solo Morning, senza zone né RPE né storico', senzaZone(dStaff) && !dStaff.oasis.risposte_rpe.length && !dStaff.oasis.questionari.some(q => q.tipo === 'rpe') && dStaff.storico === null);
  const pStaffForz = permessiEffettivi('staff', { morning: true, zone: true, rpe: true, storico: true, sblocco: true });
  prova('Accesso Staff: la configurazione non può aggiungere Body Map, RPE o sblocco (matrice del 08/12/2026)', !pStaffForz.zone && !pStaffForz.rpe && !pStaffForz.sblocco
    && senzaZone(datiPerRuolo('staff', filtri, { zone: true, rpe: true })));
  const pTecForz = permessiEffettivi('tecnico', { morning: true, zone: true, sblocco: true });
  prova('Accesso Tecnico: Body Map e sblocco mai concessi, nemmeno forzando la configurazione', !pTecForz.zone && !pTecForz.sblocco && senzaZone(datiPerRuolo('tecnico', filtri, { morning: true, zone: true })));
  const dTecNoM = datiPerRuolo('tecnico', filtri, { morning: false });
  prova('Accesso Tecnico senza Morning autorizzato: solo RPE (nessuna risposta Morning nei dati)', !dTecNoM.oasis.risposte_morning.length && !dTecNoM.oasis.questionari.some(q => q.tipo === 'morning')
    && dTecNoM.oasis.risposte_rpe.length > 0 && !(dTecNoM.storico?.morning || []).length);
  prova('Accesso: lo sblocco degli RPE è solo dell\'Admin', ['sanitario', 'tecnico', 'staff'].every(r => !permessiEffettivi(r).sblocco) && permessiEffettivi('admin').sblocco);
  prova('Accesso Sanitario: tutto in consultazione (Morning, Body Map, RPE, storico)', ['morning', 'zone', 'rpe', 'storico'].every(k => permessiEffettivi('sanitario')[k]));
  prova('Accesso Atleta e ruolo sconosciuto: rifiutati', errCodice(() => datiPerRuolo('atleta', filtri)) === 'NON_AUTORIZZATO' && errCodice(() => datiPerRuolo('ospite', filtri)) === 'NON_AUTORIZZATO');

  // 7i. esportazione
  const admin = preparaTabelle({ ruolo: 'admin', ...filtri });
  const nomi = (f) => f.map(x => x.nome).join();
  prova('Export Admin: fogli Morning, BodyMap, RPE, Riepilogo', nomi(admin) === 'Morning,BodyMap,RPE,Riepilogo', nomi(admin));
  const tec = preparaTabelle({ ruolo: 'tecnico', ...filtri });
  prova('Export Tecnico: niente foglio BodyMap né colonne anatomiche, niente natura', nomi(tec) === 'Morning,RPE,Riepilogo' && !campiVietati.test(JSON.stringify(tec))
    && !/natura|codic|zona|categoria/i.test(JSON.stringify(tec.map(x => x.colonne))), nomi(tec));
  const chiaviTec = new Set(tec.flatMap(x => [...x.colonne.map(c => c.k), ...x.righe.flatMap(r => Object.keys(r))]));
  prova('Export Tecnico: nessun campo sanitario (dolore, zone, natura, storico delle segnalazioni)', CAMPI_SANITARI.every(k => !chiaviTec.has(k)), CAMPI_SANITARI.filter(k => chiaviTec.has(k)).join());
  const vistaTec = tabelleVista({ ruolo: 'tecnico', ...filtri });
  prova('Consultazione Tecnico: il Morning (senza dati sanitari) resta visibile a schermo, mai le zone', vistaTec.some(x => x.nome === 'Morning') && !vistaTec.some(x => x.nome === 'BodyMap'));
  prova('Export Staff: rifiutato lato dati (NON_AUTORIZZATO), ma il Morning si consulta a schermo', !puoEsportare('staff') && puoVedere('staff')
    && errCodice(() => preparaTabelle({ ruolo: 'staff', ...filtri })) === 'NON_AUTORIZZATO' && nomi(tabelleVista({ ruolo: 'staff', ...filtri })) === 'Morning,Riepilogo');
  // Sanitario: consulta tutto, NON esporta (decisione del 08/12/2026), nemmeno chiamando le funzioni direttamente
  const vistaSan = tabelleVista({ ruolo: 'sanitario', ...filtri });
  prova('Sanitario: consultazione completa a schermo (Morning, BodyMap, RPE, Riepilogo, con Dolore traumatico e readiness)', nomi(vistaSan) === 'Morning,BodyMap,RPE,Riepilogo'
    && vistaSan.find(x => x.nome === 'Morning').colonne.some(c => c.k === 'traumatico') && vistaSan.find(x => x.nome === 'Morning').righe.every(r => Number.isInteger(r.traumatico) && Number.isInteger(r.readiness)), nomi(vistaSan));
  prova('Export Sanitario: rifiutato lato dati (NON_AUTORIZZATO) per ogni fonte, tipo e revisione', !puoEsportare('sanitario')
    && ['oasis', 'storico', 'unificata'].every(fonte => ['tutti', 'morning', 'rpe'].every(tipo => errCodice(() => preparaTabelle({ ruolo: 'sanitario', ...filtri, fonte, tipo, revisioni: 'tutte' })) === 'NON_AUTORIZZATO')));
  prova('Export Sanitario e Staff: il divieto non si aggira passando permessi forzati', ['sanitario', 'staff'].every(r =>
    !puoEsportare(r, { esporta: 'tutto', morning: true, zone: true, rpe: true }) && errCodice(() => preparaTabelle({ ruolo: r, ...filtri, permessi: { esporta: 'tutto', morning: true, zone: true, rpe: true, sanitari: true } })) === 'NON_AUTORIZZATO'));
  prova('Export: solo l\'Admin esporta tutto; Tecnico senza dati sanitari; Sanitario, Staff e Atleta no',
    ['admin', 'sanitario', 'tecnico', 'staff', 'atleta'].map(r => permessiEffettivi(r).esporta + ':' + puoEsportare(r)).join() === 'tutto:true,no:false,non_sanitari:true,no:false,no:false');

  // Dolore traumatico e dolore sì/no = dati SANITARI (08/12/2026). La readiness individuale (somma x 4) farebbe ricavare il primo: mai ai ruoli non sanitari.
  const chiaviVietate = new RegExp('"(' + CAMPI_SANITARI_INDIVIDUALI.join('|') + ')"');
  const fonti = ['oasis', 'storico', 'unificata'];
  const datiTec = datiPerRuolo('tecnico', filtri), datiStf = datiPerRuolo('staff', filtri), datiTecSceltiForzati = datiPerRuolo('tecnico', filtri, { morning: true, sanitari: true });
  prova('Dolore traumatico, dolore sì/no e readiness: il Tecnico non li riceve dai dati (OASIS, storico, vista unificata), nemmeno forzando i permessi', !chiaviVietate.test(JSON.stringify(datiTec)) && !chiaviVietate.test(JSON.stringify(datiTecSceltiForzati))
    && datiTec.oasis.risposte_morning.length > 0 && datiTec.storico.morning.length > 0 && datiTec.unificata.length > 0);
  prova('Dolore traumatico, dolore sì/no e readiness: lo Staff non li riceve dai dati', !chiaviVietate.test(JSON.stringify(datiStf)) && datiStf.oasis.risposte_morning.length > 0);
  const vistaTecTutte = fonti.flatMap(fonte => tabelleVista({ ruolo: 'tecnico', ...filtri, fonte })), espTecTutte = fonti.flatMap(fonte => preparaTabelle({ ruolo: 'tecnico', ...filtri, fonte }));
  const senzaTraumatico = (fogli) => fogli.every(x => x.colonne.every(c => !CAMPI_SANITARI_INDIVIDUALI.includes(c.k) && !/traumatic|readiness|dolore/i.test(c.titolo)) && !chiaviVietate.test(JSON.stringify(x.righe)));
  prova('Dati sanitari individuali: nessuna colonna né valore nelle tabelle a schermo del Tecnico (tutte le fonti)', senzaTraumatico(vistaTecTutte) && vistaTecTutte.length >= 4, vistaTecTutte.map(x => x.nome).join());
  prova('Dati sanitari individuali: nessuna colonna né valore nelle esportazioni del Tecnico (tutte le fonti, anche «tutti gli invii»)', senzaTraumatico(espTecTutte)
    && senzaTraumatico(preparaTabelle({ ruolo: 'tecnico', ...filtri, revisioni: 'tutte' })) && espTecTutte.length >= 4);
  prova('Dati sanitari individuali: nemmeno lo Staff li vede a schermo (tutte le fonti)', senzaTraumatico(fonti.flatMap(fonte => tabelleVista({ ruolo: 'staff', ...filtri, fonte }))));
  const vistaTecM = vistaTecTutte.find(x => x.nome === 'Morning');
  prova('Tecnico autorizzato: restano consultabili sonno, recupero, indolenzimento e motivazione (non il dolore sì/no)',
    ['sonno', 'recupero', 'indolenzimento', 'motivazione'].every(k => vistaTecM.colonne.some(c => c.k === k)) && !vistaTecM.colonne.some(c => c.k === 'dolore')
    && vistaTecM.righe.every(r => ['sonno', 'recupero', 'indolenzimento', 'motivazione'].every(k => Number.isInteger(r[k])) && !('dolore' in r)));
  const dStoTec = datiPerRuolo('tecnico', { dal: null, al: null });
  prova('Storico e vista unificata del Tecnico: niente colonna I (dolore sì/no) né H e L, le altre voci sì', dStoTec.storico.morning.length > 0
    && dStoTec.storico.morning.every(r => !('I_dolore' in r) && !('H_traumatico' in r) && !('L_readiness' in r) && Number.isInteger(r.E_sonno))
    && dStoTec.unificata.every(r => !('dolore' in r) && Number.isInteger(r.sonno)));
  const vistaAdm = fonti.flatMap(fonte => tabelleVista({ ruolo: 'admin', ...filtri, fonte })), espAdm = fonti.flatMap(fonte => preparaTabelle({ ruolo: 'admin', ...filtri, fonte }));
  const conTraumatico = (fogli) => ['Morning', 'Storico_Morning', 'Morning_unificato'].every(n => { const x = fogli.find(y => y.nome === n); return x && x.colonne.some(c => /traumatic/i.test(c.titolo)) && x.colonne.some(c => /readiness/i.test(c.titolo)) && x.colonne.some(c => /dolore o fastidio/i.test(c.titolo)); });
  prova('Sanitario: dolore sì/no, Dolore traumatico e readiness presenti a schermo (OASIS, storico, unificata)', conTraumatico(fonti.flatMap(fonte => tabelleVista({ ruolo: 'sanitario', ...filtri, fonte }))));
  prova('Admin: dolore sì/no, Dolore traumatico e readiness presenti a schermo e in esportazione (OASIS, storico, unificata)', conTraumatico(vistaAdm) && conTraumatico(espAdm));
  prova('Foglio Info del Tecnico: spiega che la readiness non è inclusa', /Non inclusa/.test(foglioInfo({ ruolo: 'tecnico', ...filtri }, [], 'x').righe.find(r => r.voce === 'Readiness').valore));
  prova('Export Tecnico senza Morning autorizzato: solo RPE', nomi(preparaTabelle({ ruolo: 'tecnico', ...filtri, permessi: { morning: false } })) === 'RPE,Riepilogo', nomi(preparaTabelle({ ruolo: 'tecnico', ...filtri, permessi: { morning: false } })));
  prova('Export Atleta: rifiutato', errCodice(() => preparaTabelle({ ruolo: 'atleta', ...filtri })) === 'NON_AUTORIZZATO');
  const morn = admin.find(x => x.nome === 'Morning'), zon = admin.find(x => x.nome === 'BodyMap'), rpeF = admin.find(x => x.nome === 'RPE');
  const colZ = zon.colonne.map(c => c.titolo).join('|');
  prova('Export BodyMap: colonne richieste (giocatore, data, regione, sottoregione, nome anatomico, lateralità, codice, categoria storica, natura)',
    ['Cognome', 'Data', 'Regione', 'Sottoregione', 'Nome anatomico', 'Lateralità', 'Codice anatomico', 'Categoria storica equivalente', 'Natura'].every(t => colZ.includes(t)), colZ);
  prova('Export BodyMap: una riga per zona, ognuna collegata a un Morning esportato', zon.righe.length > 0 && zon.righe.every(z => morn.righe.some(m => m.id === z.questionario_id))
    && morn.righe.every(m => m.n_zone === zon.righe.filter(z => z.questionario_id === m.id).length));
  prova('Export BodyMap: categoria storica solo per corrispondenze certe od operative; le altre restano vuote, sempre con codice anatomico e lateralità',
    zon.righe.every(z => z.codice && z.lato && (z.valore_storico ? /^(certa|operativa)/.test(z.corrispondenza) : z.corrispondenza === 'nessuna categoria storica')));
  prova('Export: di default solo versioni valide; «tutti gli invii» aggiunge quelle corrette', morn.righe.every(r => r.valido === 'sì')
    && (() => { const t = preparaTabelle({ ruolo: 'admin', ...filtri, revisioni: 'tutte' }).find(x => x.nome === 'Morning'); return t.righe.length > morn.righe.length && t.righe.some(r => r.valido !== 'sì'); })());
  prova('Export RPE: ogni riga con seduta (tipo e orario), valori tutti nella scala', rpeF.righe.every(r => r.seduta_id && r.seduta_tipo && r.seduta_inizio && valoreRpeAmmesso(r.valore)));
  prova('Export: filtro per giocatore', preparaTabelle({ ruolo: 'admin', ...filtri, giocatori: ['demo-02'] }).find(x => x.nome === 'Morning').righe.every(r => r.giocatore_id === 'demo-02'));
  prova('Export: filtro per tipo (solo RPE)', nomi(preparaTabelle({ ruolo: 'admin', ...filtri, tipo: 'rpe' })) === 'RPE,Riepilogo');
  const stR = preparaTabelle({ ruolo: 'admin', fonte: 'storico' }).find(x => x.nome === 'Storico_RPE');
  const anomalo = stR.righe.filter(r => r.rpe === RPE_ANOMALO_DEMO);
  prova('Storico RPE: il valore anomalo 3,4 resta 3,4 (non arrotondato) ed è segnalato; nessun altro valore segnalato', anomalo.length === 1 && /Fuori scala/.test(anomalo[0].controllo)
    && stR.righe.filter(r => r.controllo).length === 1);
  const c = csv(morn);
  prova('CSV: BOM UTF-8, separatore «;», intestazione in italiano', c.charCodeAt(0) === 0xFEFF && c.split('\r\n')[0].includes(';Readiness (somma x 4);'));
  const blob = xlsx(admin), byte = new Uint8Array(await blob.arrayBuffer());
  const testo = new TextDecoder().decode(byte);
  prova('Excel: file ZIP con workbook, stili e un foglio per tabella', byte[0] === 0x50 && byte[1] === 0x4B && ['xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet4.xml', '[Content_Types].xml'].every(n => testo.includes(n)), blob.size + ' byte');

  // 7j. storico precedente: separato, mai modificato; vista unificata solo in lettura
  const prima = JSON.stringify(generaStoricoPrecedente('2026-12-09'));
  const uni = vistaUnificataMorning({});
  preparaTabelle({ ruolo: 'admin', fonte: 'storico' }); preparaTabelle({ ruolo: 'admin', fonte: 'unificata' });
  prova('Storico precedente: invariato dopo vista unificata ed esportazioni', JSON.stringify(generaStoricoPrecedente('2026-12-09')) === prima);
  prova('Vista unificata: contiene le due fonti, ognuna con il riferimento all\'originale', uni.some(r => r.fonte === 'OASIS') && uni.some(r => r.fonte === 'Storico precedente') && uni.every(r => r.riferimento));
  prova('Storico precedente: «Nulla - Nothing» quando la risposta è No', generaStoricoPrecedente('2026-12-09').morning.filter(r => r.I_dolore === 'No').every(r => r.J_dove === 'Nulla - Nothing'));
  prova('Storico precedente: «dove» composto solo dai 20 testi originali', generaStoricoPrecedente('2026-12-09').morning.filter(r => r.I_dolore !== 'No').every(r => r.J_dove.split(SEPARATORE_STORICO).every(v => valoriDb.includes(v))));
  prova('Nuove compilazioni: nessuna riga nello storico precedente', !generaStoricoPrecedente('2026-12-09').morning.some(r => r.C_data >= '2026-11-18'));
  prova('Archivio OASIS: id dei questionari unici', (() => { const ids = tabelleOasis({}).questionari.map(q => q.id); return new Set(ids).size === ids.length; })());

  if (copiaArchivio === null) localStorage.removeItem('oasis_demo_archivio'); else localStorage.setItem('oasis_demo_archivio', copiaArchivio);
  fissaOra(null); fissaOggi(null);

  // 8. DATI SPORTIVI E RADAR (fase 11, 11/12/2026) -------------------------------------------------------
  // 8a. contratto: null = «dato non disponibile» (accettato), mai valori negativi o testo
  const sedBase = { id: 'x', data: '2026-12-01', tipo: 'allenamento', td_km: 5, hsr_m: 300, sprint_m: 80, acc_n: 40, dec_n: 38, vmax_kmh: 30, player_load: 500 };
  prova('Contratto seduta: null accettato come «non disponibile»', !verifica.seduta({ ...sedBase, player_load: null, hsr_m: null }).length);
  prova('Contratto seduta: negativo, testo o campo assente rifiutati', verifica.seduta({ ...sedBase, acc_n: -1 }).length && verifica.seduta({ ...sedBase, td_km: '5' }).length
    && verifica.seduta((({ player_load, ...r }) => r)(sedBase)).length);
  // 8b. adattatore reale: dalla risposta del server (forma di GET /v1/atleta/sport) alle schermate, senza calcoli né zeri inventati
  const rispostaServer = { dal: '2026-11-01', al: '2026-12-10', aggiornamento: { gps: { ultima_importazione: '2026-12-10', stato: 'aggiornato' }, salti: { ultima_importazione: null, stato: 'nessun_dato' }, giorni_soglia: 7 },
    metriche: { gps: [], gps_assenti: [], salti: [] },
    gps: [
      { data: '2026-12-08', sessione: 'AM', tipo: 'allenamento', ufficiale: false, minuti: 75, distanza_m: 5612, d20_m: 420, d25_m: 90, d2025_m: 330, acc: 40, dec: 38, vmax_kmh: 30.5, player_load: null, md: 'MD-3', gara: null },
      { data: '2026-12-07', sessione: 'G', tipo: 'gara', ufficiale: true, minuti: 92, distanza_m: 10450, d20_m: 800, d25_m: 210, d2025_m: 590, acc: 70, dec: 66, vmax_kmh: 33.1, player_load: 990, md: 'MD', gara: 'Squadra Demo B (casa)' },
    ],
    salti: [
      { data: '2026-12-02', test: 'CMJ', metrica: 'altezza_cm', valore: 38.4 }, { data: '2026-12-02', test: 'CMJ', metrica: 'rsi_mod', valore: 0.46 },
      { data: '2026-12-02', test: 'SLJ', metrica: 'asimmetria_entita_pct', valore: 6.2, tentativo: 1, lato: 'L', stato_lato: 'side_unverified' },
      { data: '2026-12-02', test: 'CMJ', metrica: 'sconosciuta', valore: 1 },
      { data: '2026-12-02', test: 'SLJ', metrica: 'asimmetria_pct', valore: -6.2 },   // con segno: non più usata
    ] };
  const rispostaTentativi = { salti: [
    { data: '2026-12-04', test: 'CMJ', metrica: 'altezza_cm', valore: 41.2, tentativo: 1 }, { data: '2026-12-04', test: 'CMJ', metrica: 'altezza_cm', valore: 43.0, tentativo: 2 },
    { data: '2026-12-04', test: 'CMJ', metrica: 'altezza_cm', valore: 42.1, tentativo: 3 }, { data: '2026-12-05', test: 'CMJ', metrica: 'altezza_cm', valore: 40.0, tentativo: 1 },
    { data: '2026-12-04', test: 'SLJ', metrica: 'asimmetria_entita_pct', valore: 8.0, tentativo: 1 }, { data: '2026-12-04', test: 'SLJ', metrica: 'asimmetria_entita_pct', valore: 3.5, tentativo: 2 },
    { data: '2026-12-04', test: 'CMJ', metrica: 'rsi_mod', valore: null, tentativo: 1 },
  ] };
  const sedR = daSportASedute(rispostaServer), valdR = daSaltiAVald(rispostaServer);
  const tutteR = [...sedR.allenamenti, ...sedR.gare];
  prova('Adattatore GPS: allenamenti e gare separati, conformi al contratto', sedR.allenamenti.length === 1 && sedR.gare.length === 1 && tutteR.every(x => !verifica.seduta(x).length), tutteR.flatMap(verifica.seduta).join());
  prova('Adattatore GPS: km = metri / 1000; HSR = 20–25 km/h; Sprint = oltre 25 km/h', sedR.allenamenti[0].td_km === 5.61 && sedR.allenamenti[0].hsr_m === 330 && sedR.allenamenti[0].sprint_m === 90 && sedR.allenamenti[0].d20_m === 420);
  prova('Adattatore GPS: Player Load mancante resta null (mai zero)', sedR.allenamenti[0].player_load === null && sedR.gare[0].player_load === 990);
  prova('Adattatore GPS: stato di aggiornamento e fonte passati alla schermata', sedR.aggiornamento.gps.stato === 'aggiornato' && sedR.fonte === 'oasis');
  prova('Adattatore salti: metriche note con la loro unità, sconosciute scartate', valdR.length === 3 && valdR.every(v => !verifica.vald(v).length)
    && valdR.find(v => v.metrica === 'rsi').unita === 'm/s' && valdR.find(v => v.metrica === 'asimmetria').unita === '%', JSON.stringify(valdR));
  const tentR = daSaltiAVald(rispostaTentativi), trova = (d, t, m) => tentR.filter(v => v.data === d && v.test === t && v.metrica === m);
  prova('Adattatore salti: più tentativi nello stesso giorno → il migliore (altezza = il più alto) e il numero di tentativi',
    trova('2026-12-04', 'CMJ', 'altezza').length === 1 && trova('2026-12-04', 'CMJ', 'altezza')[0].valore === 43 && trova('2026-12-04', 'CMJ', 'altezza')[0].tentativi === 3
    && trova('2026-12-05', 'CMJ', 'altezza')[0].valore === 40, JSON.stringify(tentR));
  prova('Adattatore salti: asimmetria = la più bassa del giorno, senza segno; valore mancante scartato (mai 0)',
    trova('2026-12-04', 'SLJ', 'asimmetria')[0].valore === 3.5 && !trova('2026-12-04', 'CMJ', 'rsi').length);
  // (01/01/2027) Oggi: la pagina si disegna e mostra la prossima gara entro 7 giorni con lo stemma dell'avversaria
  const oggiScr = (await import('../js/screens/oggi.js')).default, F = await import('../js/core/format.js');
  const d0 = F.oggiIso(), base = creaServizioDemo();
  const garaProva = { id: 'g-prova', data: F.piuGiorni(d0, 3), ora: '15:00', tipo: 'gara', titolo: 'Lecce - Parma', luogo: '', note: '', campo: 'casa', stato: 'confermato', fonte: 'staff' };
  const servOggi = (ev) => ({ oggi: () => base.oggi(), avvisi: () => base.avvisi(), gps: () => base.gps(), vald: () => base.vald(), radar: () => base.radar(), eventi: async () => ev });
  const hG = await oggiScr.disegna({ servizio: servOggi([garaProva]), profilo: { nome: 'Demo' } });
  const hLontana = await oggiScr.disegna({ servizio: servOggi([{ ...garaProva, data: F.piuGiorni(d0, 9) }]), profilo: { nome: 'Demo' } });
  const fascia = hG.slice(hG.indexOf('giornata-gara'), hG.indexOf('</button>', hG.indexOf('giornata-gara')));
  prova('Oggi: fascia «Prossima gara» con lo stemma dell\'avversaria entro 7 giorni, assente oltre', fascia.includes('parma.png') && fascia.includes('<b>Parma</b>')
    && !fascia.includes('lecce.png') && fascia.includes('15:00') && !hLontana.includes('giornata-gara'), fascia.slice(0, 300));
  // (01/01/2027) sedute INDIVIDUALI di campo: separate, mai nei totali, nelle medie o nei confronti
  const rispInd = { ...rispostaServer, gps: [...rispostaServer.gps,
    { data: '2026-12-08', sessione: 'AM', tipo: 'individuale', ufficiale: false, minuti: 38, distanza_m: 3100, d20_m: 150, d25_m: 20, d2025_m: 130, acc: 12, dec: 10, vmax_kmh: 29.5, player_load: null, md: null, gara: null }] };
  const sedI = daSportASedute(rispInd);
  prova('Individuali: separate da allenamenti e gare, conformi al contratto', sedI.individuali.length === 1 && sedI.allenamenti.length === 1 && sedI.gare.length === 1
    && !verifica.seduta(sedI.individuali[0]).length, JSON.stringify(verifica.seduta(sedI.individuali[0])));
  prova('Individuali: identificativo diverso dalla seduta di squadra nella stessa sessione', new Set([...sedI.allenamenti, ...sedI.individuali].map(x => x.id)).size === 2);
  const servInd = { profilo: async () => ({ nome: 'Demo', cognome: 'Atleta' }), gps: async () => sedI, vald: async () => [], radar: async () => null };
  const htmlInd = await playerId.disegna({ rotta: { parametri: { periodo: 'individuali' } }, servizio: servInd, profilo: null });
  prova('Individuali: scheda propria con i dati e la nota «non entra nelle medie», senza confronti', htmlInd.includes(it.per_individuali) && htmlInd.includes(it.individuali_nota)
    && htmlInd.includes(it.individuale_titolo) && !htmlInd.includes('rispetto alla'), htmlInd.slice(0, 400));
  const htmlSett = await playerId.disegna({ rotta: { parametri: { periodo: 'settimana' } }, servizio: servInd, profilo: null });
  prova('Individuali: i totali della settimana contano 1 seduta (solo squadra)', htmlSett.includes('>1<'), '');
  const servSenza = { ...servInd, gps: async () => daSportASedute(rispostaServer) };
  const htmlSenza = await playerId.disegna({ rotta: { parametri: {} }, servizio: servSenza, profilo: null });
  prova('Individuali: senza sedute individuali la scheda non compare', !htmlSenza.includes(it.per_individuali));
  prova('Adattatore salti: identificativi unici anche con più tentativi', new Set(tentR.map(v => v.id)).size === tentR.length && tentR.every(v => !verifica.vald(v).length));
  prova('Adattatori: nessun identificativo di atleta nei dati della schermata', !JSON.stringify({ sedR, valdR }).includes('atleta_id'));
  // 8c. radar demo: stessa forma del server, tutti gli stati, nessun dato dei compagni né sanitario
  for (const giorno of ['2026-12-10', '2027-01-01']) {
    fissaOggi(giorno);
    const r = await creaServizioDemo().radar();
    prova(`[${giorno}] Radar demo conforme al contratto`, !verifica.radar(r).length, verifica.radar(r).join());
    prova(`[${giorno}] Radar demo: nessun campo sanitario`, !verificaNessunDatoSanitario(r).length);
    prova(`[${giorno}] Radar demo: 7 dimensioni, nessuna aerobica`, r.dimensioni.length === 7 && !JSON.stringify(r).match(/aerob|yo-?yo|vo2/i));
  }
  prova('Contratto radar: valori dei compagni vietati', verifica.radar({ portiere: false, data_calcolo: '2026-12-10', dimensioni: [{ chiave: 'x', stato: 'ok', percentile: 50, valore: 1, valori_squadra: [1, 2] }] }).length > 0);
  prova('Contratto radar: percentile fuori 0–100 rifiutato', verifica.radar({ portiere: false, data_calcolo: '2026-12-10', dimensioni: [{ chiave: 'x', stato: 'ok', percentile: 140, valore: 1 }] }).length > 0);
  // 8d. disegno: il radar non ricalcola nulla, dice «provvisorio», mostra n.d. per gli stati non ok, portiere a parte
  const dimProva = (chiave, stato, percentile, valore) => ({ chiave, etichetta: chiave, unita: 'cm', direzione: 'alto_meglio', riferimento: 'squadra', valore, data: '2026-12-01', percentile, n_riferimento: stato === 'ok' ? 12 : null,
    stato, motivo: null, migliore_personale: null, precedente: null });
  const htmlR = vistaRadar({ portiere: false, data_calcolo: '2026-12-10', dimensioni: [dimProva('esplosivita', 'ok', 37, 38.4), dimProva('reattivita', 'datato', null, 0.4), dimProva('velocita_massima', 'campione_insufficiente', null, 31)] });
  prova('Radar: etichetta «Radar provvisorio – in attesa di validazione dello Staff»', htmlR.includes('Radar provvisorio – in attesa di validazione dello Staff'));
  prova('Radar: il percentile mostrato è quello del server (37°), nessun ricalcolo', htmlR.includes('37°') && htmlR.includes('tra 12 compagni'));
  prova('Radar: le dimensioni senza confronto restano «n.d.», con il motivo', (htmlR.match(/n\.d\./g) || []).length >= 2 && htmlR.includes('più di 60 giorni'));
  prova('Radar: spiegati i limiti (campione minimo, nessuna dimensione aerobica)', htmlR.includes('almeno 8 giocatori') && htmlR.includes('aerobic'));
  prova('Radar del portiere: messaggio, nessun grafico', (() => { const h = vistaRadar({ portiere: true, data_calcolo: '2026-12-10', dimensioni: [] }); return h.includes('portieri') && !h.includes('data-grafico="radar"'); })());
  // 8e. schermata con dati mancanti: «—», mai «0»
  fissaOggi('2026-12-10');
  const servizioNull = { profilo: async () => ({ id: 'P', nome: 'Demo', cognome: 'Prova', numero: null, ruolo: 'CC', nascita: null, altezza_cm: null, peso_kg: null, lingua: 'it' }),
    gps: async () => ({ ...sedR, allenamenti: [{ ...sedR.allenamenti[0], acc_n: null, dec_n: null, vmax_kmh: null }] }), vald: async () => valdR, radar: async () => null };
  const htmlId = await playerId.disegna({ rotta: { parametri: {} }, servizio: servizioNull, profilo: null });
  const indic = [...htmlId.matchAll(/<span class="ind-etichetta">([^<]*)<\/span><span class="ind-valore">([^<]*)</g)].map(m => [m[1], m[2]]);
  const pl = indic.find(([e]) => e === 'Player Load'), acc = indic.find(([e]) => e === 'Accelerazioni');
  prova('Player ID: Player Load e accelerazioni mancanti mostrati come «—», non 0', pl && pl[1] === '—' && acc && acc[1] === '—', JSON.stringify(indic));
  prova('Player ID: «Dato non disponibile» accanto ai valori mancanti', htmlId.includes('Dato non disponibile'));
  prova('Player ID: fonte e aggiornamento indicati (dati reali)', htmlId.includes('ultimo caricamento il 10/12/2026') && htmlId.includes('Test di salto: nessun dato caricato'));
  const htmlVald = await playerId.disegna({ rotta: { parametri: { vista: 'vald', test: 'SJ' } }, servizio: servizioNull, profilo: null });
  prova('Player ID: un test mai fatto dice «Nessun test SJ registrato», nessun valore inventato', htmlVald.includes('Nessun test SJ registrato'));

  // 8f. (11/12/2026, RC1) regole di sicurezza del browser e uscita dal telefono in modalità reale
  for (const pagina of ['../index.html', '../staff-demo/index.html']) {
    const html = await (await fetch(pagina, { cache: 'no-store' })).text();
    const csp = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
    prova(`CSP presente e rigorosa in ${pagina.replace('../', '')}: script solo dal sito, niente eval, niente oggetti`,
      /script-src 'self'(;|$)/.test(csp) && !/unsafe-eval/.test(csp) && /object-src 'none'/.test(csp) && /base-uri 'none'/.test(csp) && /default-src 'self'/.test(csp), csp);
  }
  const modalitaPrima = modalitaAttiva();
  scegliModalita('reale');
  const htmlReale = await profilo.disegna({ profilo: null });
  scegliModalita('demo');
  const htmlDemo = await profilo.disegna({ profilo: { nome: 'Demo', cognome: 'Prova' } });
  scegliModalita(modalitaPrima);
  prova('Profilo, modalità reale: c\'è «Scollega questo telefono», non i pulsanti della demo',
    htmlReale.includes('data-scollega') && !htmlReale.includes('data-azzera') && !htmlReale.includes('data-esci') && !/demo/i.test(htmlReale.replace(/data-[a-z-]+/g, '')));
  prova('Profilo, demo: restano «Azzera» ed «Esci dalla demo», nessun «Scollega»', htmlDemo.includes('data-azzera') && htmlDemo.includes('data-esci') && !htmlDemo.includes('data-scollega'));

  // 6. memoria: solo chiavi oasis_, mai quelle dell'app attuale
  prova('Memoria: nessuna chiave dell\'app attuale scritta (lecce_c, lecce_cache, lecce_av)', !['lecce_c', 'lecce_cache', 'lecce_av'].some(k => localStorage.getItem(k) !== null));
  fissaOggi(null);
  prova('Funzione piuGiorni attraversa il cambio d\'anno', piuGiorni('2026-12-31', 1) === '2027-01-01');

  // 7. (16/12/2026) stemmi delle squadre: stesso elenco dell'app Staff, nomi scritti in modo diverso, testo protetto
  prova('Stemmi: varianti dei nomi', fileSquadra('Inter') === 'inter-milan' && fileSquadra('FC Genoa') === 'genoa' && fileSquadra('S.S. Lazio') === 'lazio'
    && fileSquadra('US Sassuolo') === 'sassuolo' && fileSquadra('Lecce [COP]') === 'lecce' && fileSquadra('Palermo FC') === 'palermo-fc' && fileSquadra('Palermo') === 'palermo-fc'
    && fileSquadra('Dembelè') === null && fileSquadra('Nk Bistrica') === null);
  const tit = titoloConStemmi('Gara · Lecce - Inter');
  prova('Stemmi: titolo della gara con due stemmi', (tit.match(/<img class="stemma"/g) || []).length === 2 && tit.startsWith('Gara · ') && tit.includes('Lecce - Inter'), tit);
  prova('Stemmi: titolo non di gara invariato', titoloConStemmi('Allenamento · forza') === 'Allenamento · forza' && titoloConStemmi('Riunione - video') === 'Riunione - video');
  prova('Stemmi: squadra senza stemma = cerchio con iniziali', stemma('Nk Bistrica').includes('stemma-vuoto') && stemma('Nk Bistrica').includes('>NB<'));
  prova('Stemmi da FootyLogos (17/12/2026): Palermo, Altamura, Monopoli, Haladas, Istra', ['Palermo', 'Altamura', 'Monopoli', 'Haladas', 'Nk Istra'].every(n => fileSquadra(n)));
  prova('Stemmi: testo protetto', !titoloConStemmi('Lecce - <img src=x onerror=alert(1)>').includes('<img src=x') && !garaConStemma('<b>x</b> vs Inter').includes('<b>'));
  // (01/01/2027) fascia «Prossima gara» in Oggi: l'avversaria è la squadra che non è il Lecce
  prova('Prossima gara: avversaria dal titolo, in casa e in trasferta', avversaria('Lecce - Parma') === 'Parma' && avversaria('Parma – Lecce') === 'Parma'
    && avversaria('Gara · U.S. Lecce - Inter') === 'Inter' && avversaria('Match · Inter - Lecce') === 'Inter', avversaria('Gara · U.S. Lecce - Inter'));
  prova('Prossima gara: senza Lecce nel titolo decide casa o trasferta; titolo non di gara → nessuna', avversaria('Squadra A – Squadra B', 'casa') === 'Squadra B'
    && avversaria('Squadra B – Squadra A', 'trasferta') === 'Squadra B' && avversaria('Allenamento') === null && avversaria('') === null);
  prova('Stemmi: nome di gara libero (dati GPS)', garaConStemma('Lecce vs Inter').includes('inter-milan.png') && garaConStemma('Amichevole') === 'Amichevole');
  const img = await Promise.all(['lecce', 'inter-milan', 'venezia-fc'].map(f => fetch(new URL(`../assets/stemmi/${f}.png`, import.meta.url)).then(r => r.ok && r.headers.get('content-type')?.includes('png'))));
  prova('Stemmi: le immagini si caricano', img.every(Boolean), JSON.stringify(img));

  // 8. (17/12/2026) foto del giocatore collegato: ritratto conservato nell'app, la foto del server ha la precedenza
  prova('Foto: chiave del nome uguale a quella dell\'app Staff', chiaveNome('Berisha Medøn') === 'berisha-medon' && chiaveNome('Medon  BERISHA') === 'berisha-medon'
    && chiaveNome('Dembelè Ali') === 'ali-dembele' && chiaveNome('') === '');
  prova('Foto: elenco con almeno 20 giocatori, ogni file in .webp', Object.keys(FOTO).length >= 20 && Object.values(FOTO).every(f => /^[a-z0-9-]+\.webp$/.test(f)));
  const unaChiave = Object.keys(FOTO)[0], parti = unaChiave.split('-');
  const trovata = fotoGiocatore({ nome: parti[0], cognome: parti.slice(1).join(' ') });
  prova('Foto: il giocatore collegato trova il suo ritratto (anche con nome e cognome invertiti)', !!trovata && trovata.endsWith('/assets/giocatori/' + FOTO[unaChiave]), trovata);
  prova('Foto: nessun ritratto per un nome sconosciuto o per la demo', fotoGiocatore({ nome: 'Demo', cognome: 'Prova' }) === null && fotoGiocatore(null) === null);
  // (18/12/2026) il ritratto ha la precedenza; la foto del server vale solo per chi non ha un ritratto
  prova('Foto: il ritratto ha la precedenza sulla foto caricata dallo staff', fotoGiocatore({ nome: parti[0], cognome: parti.slice(1).join(' '), foto_url: 'https://x.test/f.jpg' }) === trovata);
  prova('Foto: senza ritratto si usa la foto del server', fotoGiocatore({ nome: 'Demo', cognome: 'Prova', foto_url: 'https://x.test/f.jpg' }) === 'https://x.test/f.jpg');
  prova('Foto: le 3 foto del club ci sono (Esposito Sebastian, Kaba, Borbei)', ['esposito-sebastian', 'kaba-mohamed', 'alexandru-borbei'].every(k => FOTO[k] && FONTI[FOTO[k]] === 'club'));
  prova('Foto: didascalia secondo la fonte', creditFoto({ nome: 'Mohamed', cognome: 'Kaba' }) === 'Foto: U.S. Lecce' && creditFoto({ nome: parti[0], cognome: parti.slice(1).join(' ') }) === (FONTI[FOTO[unaChiave]] === 'club' ? 'Foto: U.S. Lecce' : 'Foto: FootyLogos.com') && creditFoto({ nome: 'Demo', cognome: 'Prova' }) === '');
  // si controlla il contenuto (RIFF…WEBP), non il tipo dichiarato: il server di prova del PC non conosce .webp, GitHub Pages sì
  const fimg = await fetch(trovata).then(r => r.ok ? r.arrayBuffer() : null).then(b => !!b && b.byteLength > 1000
    && new TextDecoder().decode(new Uint8Array(b).slice(0, 4)) === 'RIFF' && new TextDecoder().decode(new Uint8Array(b).slice(8, 12)) === 'WEBP').catch(() => false);
  prova('Foto: l\'immagine si carica', fimg);
  const pid = await playerId.disegna({ profilo: { nome: parti[0], cognome: parti.slice(1).join(' ') }, servizio: creaServizioDemo(), rotta: { parametri: {} } }).catch(e => 'ERRORE ' + e.message);
  prova('Foto: la scheda Player ID mostra il ritratto', typeof pid === 'string' && pid.includes('/assets/giocatori/'), String(pid).slice(0, 200));

  // 9. (17/12/2026) icone OASIS «OEP» per l'app atleti e per il collegamento «OASIS Staff» (non più lo stemma del Lecce)
  const png = u => fetch(u).then(r => r.ok ? r.arrayBuffer() : null).then(b => !!b && b.byteLength > 500
    && new Uint8Array(b)[1] === 0x50 && new Uint8Array(b)[2] === 0x4E && new Uint8Array(b)[3] === 0x47).catch(() => false);
  for (const [nome, url] of [['app atleti', '../manifest.webmanifest'], ['OASIS Staff', '../../staff/manifest.webmanifest']]) {
    const base = new URL(url, location.href);
    const m = await fetch(base).then(r => r.json()).catch(() => null);
    const icone = (m && m.icons) || [];
    prova(`Icone (${nome}): solo icone OEP, con la versione maskable`, icone.length === 3 && icone.every(i => /assets\/icone\/oep-/.test(i.src))
      && icone.some(i => i.purpose === 'maskable'), JSON.stringify(icone));
    let tutte = true;
    for (const i of icone) tutte = tutte && await png(new URL(i.src, base).href);
    prova(`Icone (${nome}): ogni icona si carica ed è un PNG`, icone.length && tutte);
  }
  const html = await fetch('../index.html').then(r => r.text()).catch(() => '');
  const apple = (html.match(/rel="apple-touch-icon" href="([^"]+)"/) || [])[1] || '';
  prova('Icone: iPhone usa l\'icona OEP da 180 pixel', apple.includes('oep-apple-180.png') && await png(new URL(apple, new URL('../', location.href)).href), apple);
  const staff = await fetch('../../staff/index.html').then(r => r.text()).catch(() => '');
  prova('OASIS Staff: titolo, icona iPhone e logo OASIS, nessuno stemma del Lecce', staff.includes('<title>OASIS Staff</title>')
    && staff.includes('oep-apple-180.png') && staff.includes('oep-512.png') && !staff.includes('crest.png')
    && staff.includes('https://performance-lab-ff.streamlit.app/'));

  // 10. (30/12/2026) notifiche OASIS: stato del telefono, service worker senza cache, riquadro solo con i dati reali
  const finta = (o = {}) => ({ navigator: { userAgent: o.ua || 'Mozilla/5.0 (Linux; Android 14)', standalone: o.standalone, platform: o.platform || 'Linux',
      maxTouchPoints: o.touch || 0, ...(o.sw === false ? {} : { serviceWorker: {} }) },
    ...(o.push === false ? {} : { PushManager: function () {} }), ...(o.notif === false ? {} : { Notification: { permission: o.permesso || 'default' } }),
    matchMedia: () => ({ matches: !!o.standaloneMedia }) });
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X)';
  const casi = [
    ['iPhone in Safari (non sulla schermata Home)', finta({ ua: IPHONE }), 'ios_home'],
    ['iPhone dalla schermata Home', finta({ ua: IPHONE, standalone: true }), 'pronte'],
    ['iPad che si presenta come Mac, in Safari', finta({ ua: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', touch: 5 }), 'ios_home'],
    ['iPhone vecchio (iOS < 16.4) dalla Home: senza PushManager', finta({ ua: IPHONE, standalone: true, push: false }), 'non_supportate'],
    ['Android con Chrome', finta(), 'pronte'],
    ['Android installata (display standalone)', finta({ standaloneMedia: true, permesso: 'granted' }), 'pronte'],
    ['permesso negato', finta({ permesso: 'denied' }), 'bloccate'],
    ['browser senza service worker', finta({ sw: false }), 'non_supportate'],
    ['browser senza Notification', finta({ notif: false }), 'non_supportate'],
  ];
  for (const [nome, w, atteso] of casi) prova(`Notifiche: ${nome} → ${atteso}`, statoDiBase(ambiente(w)) === atteso, statoDiBase(ambiente(w)));
  const chiaveProva = 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8';
  const bytes = daB64uNotifiche(chiaveProva);
  prova('Notifiche: chiave del server convertita in 65 byte (0x04…)', bytes.length === 65 && bytes[0] === 4);
  const sw = await fetch('../sw-notifiche.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').catch(() => '');
  const codiceSw = sw.split('\n').filter(r => !r.trim().startsWith('//')).join('\n');
  prova('Service worker delle notifiche: esiste, gestisce push e clic', /addEventListener\('push'/.test(codiceSw) && /addEventListener\('notificationclick'/.test(codiceSw));
  prova('Service worker delle notifiche: nessuna cache e nessuna intercettazione della rete',
    sw.length > 0 && !/addEventListener\('fetch'/.test(codiceSw) && !/caches\./.test(codiceSw) && !/importScripts/.test(codiceSw));
  prova('Service worker delle notifiche: apre solo le schermate previste', /home: '#\/oggi', morning: '#\/morning', rpe: '#\/rpe', avvisi: '#\/avvisi'/.test(codiceSw));
  const indice = await fetch('../index.html').then(r => r.text()).catch(() => '');
  const cspPagina = (indice.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  prova('Notifiche: la protezione della pagina (CSP) resta senza indirizzi di terzi',
    cspPagina.includes("script-src 'self';") && !/onesignal|googleapis|apple\.com|mozilla/i.test(cspPagina), cspPagina);
  const modalitaNotifiche = modalitaAttiva();
  scegliModalita('demo');
  const avv = (await import('../js/screens/avvisi.js')).default;
  const htmlAvvisiDemo = await avv.disegna({ rotta: { parti: [], parametri: {} }, servizio: creaServizioDemo() });
  prova('Notifiche: nella demo il riquadro non compare (la demo non iscrive telefoni)', !htmlAvvisiDemo.includes('riquadro-notifiche'));
  scegliModalita(modalitaNotifiche);
}

esegui().catch(e => prova('Esecuzione delle prove', false, e.stack)).finally(() => {
  const ko = risultati.filter(r => !r.ok);
  document.getElementById('lista').innerHTML = risultati.map(r => `<li class="${r.ok ? 'ok' : 'ko'}">${r.ok ? '✓' : '✗'} ${r.nome}${r.dettaglio && !r.ok ? ' — ' + r.dettaglio : ''}</li>`).join('');
  document.getElementById('esito').textContent = ko.length ? `${ko.length} prove NON superate su ${risultati.length}` : `Tutte le ${risultati.length} prove superate`;
  window.ESITO = { totale: risultati.length, falliti: ko };
});
