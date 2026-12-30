// Notifiche di OASIS sul telefono (30/12/2026, strada A2): Web Push standard del browser, nessun servizio di terzi.
// Qui solo la parte del telefono: capire se si può, chiedere il permesso, iscriversi e disiscriversi.
// L'iscrizione (indirizzo del servizio push + due chiavi pubbliche) va al server OASIS; il token resta quello del telefono.

// Cosa offre questo telefono (oggetto semplice, così le prove possono simulare iPhone, Android e computer).
export function ambiente(w = window) {
  const n = w.navigator || {};
  const ua = n.userAgent || '';
  const iOS = /iPhone|iPad|iPod/.test(ua) || (n.platform === 'MacIntel' && n.maxTouchPoints > 1);
  const standalone = n.standalone === true || !!(w.matchMedia && w.matchMedia('(display-mode: standalone)').matches);
  const notifiche = 'Notification' in w;
  return { iOS, standalone, sw: 'serviceWorker' in n, push: 'PushManager' in w, notifiche, permesso: notifiche ? w.Notification.permission : 'default' };
}

// Stato prima di guardare l'iscrizione: ios_home | non_supportate | bloccate | pronte
export function statoDiBase(a) {
  if (a.iOS && !a.standalone) return 'ios_home';     // su iPhone le notifiche arrivano solo all'app aggiunta alla schermata Home
  if (!a.sw || !a.push || !a.notifiche) return 'non_supportate';
  if (a.permesso === 'denied') return 'bloccate';
  return 'pronte';
}

export function daB64u(s) {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0));
}

// Il service worker delle notifiche (scope = cartella di OASIS). Si aspetta che sia attivo prima di usarlo:
// navigator.serviceWorker.ready potrebbe restituire quello della vecchia app, che ha uno scope più ampio.
let registrazione = null;
export async function preparaServiceWorker() {
  if (registrazione) return registrazione;
  const reg = await navigator.serviceWorker.register('sw-notifiche.js', { scope: './' });
  const w = reg.installing || reg.waiting;
  if (!reg.active && w) await new Promise((res, rif) => w.addEventListener('statechange', () => {
    if (w.state === 'activated') res();
    else if (w.state === 'redundant') rif(Object.assign(new Error('service worker'), { codice: 'NON_SUPPORTATE' }));
  }));
  registrazione = reg;
  return reg;
}

export async function iscrizioneAttuale() {
  const reg = await preparaServiceWorker();
  return reg.pushManager.getSubscription();
}

const togliUguali = (s) => String(s || '').replace(/=+$/, '');
export function datiIscrizione(sub) {
  const j = sub.toJSON();
  return { endpoint: j.endpoint, p256dh: togliUguali(j.keys && j.keys.p256dh), auth: togliUguali(j.keys && j.keys.auth) };
}
// Da chiamare SUBITO dal tocco sul pulsante: il permesso si chiede come prima cosa (Safari lo esige).
export async function iscrivi(chiavePubblica) {
  const permesso = await Notification.requestPermission();
  if (permesso !== 'granted') throw Object.assign(new Error('permesso'), { codice: permesso === 'denied' ? 'BLOCCATE' : 'RIFIUTATE' });
  const reg = await preparaServiceWorker();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: daB64u(chiavePubblica) });
  return datiIscrizione(sub);
}

export async function disiscrivi() {
  const sub = await iscrizioneAttuale();
  if (!sub) return null;
  const endpoint = sub.endpoint;
  try { await sub.unsubscribe(); } catch { /* si chiude comunque sul server */ }
  return endpoint;
}
