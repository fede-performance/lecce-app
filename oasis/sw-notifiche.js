// OASIS Athlete · service worker SOLO per le notifiche (30/12/2026, strada A2).
// Non conserva copie delle pagine e non intercetta la rete (nessun «fetch», nessuna cache): l'app si carica sempre
// dal sito, quindi non può restare bloccata su una versione vecchia. Fa due cose:
//  - «push»: mostra la notifica arrivata dal server OASIS (titolo, testo, schermata da aprire; mai dati sanitari);
//  - «notificationclick»: apre OASIS sulla schermata giusta (Oggi, Morning, RPE, Avvisi).
const SCHERMATE = { home: '#/oggi', morning: '#/morning', rpe: '#/rpe', avvisi: '#/avvisi' };
const ICONA = 'assets/icone/oep-192.png';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { m = {}; }
  const titolo = typeof m.titolo === 'string' && m.titolo.trim() ? m.titolo.slice(0, 80) : 'OASIS';
  const testo = typeof m.testo === 'string' ? m.testo.slice(0, 240) : '';
  const apri = Object.prototype.hasOwnProperty.call(SCHERMATE, m.apri) ? m.apri : 'home';
  // ogni messaggio arrivato mostra SEMPRE una notifica (lo richiedono Safari e Chrome)
  e.waitUntil(self.registration.showNotification(titolo, {
    body: testo, icon: ICONA, badge: ICONA, tag: 'oasis-' + apri, renotify: true, data: { apri },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const apri = (e.notification.data && SCHERMATE[e.notification.data.apri]) || SCHERMATE.home;
  const url = new URL(apri, self.registration.scope).href;
  e.waitUntil((async () => {
    const finestre = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const aperta = finestre.find(f => f.url.startsWith(self.registration.scope));
    if (aperta) {
      try { await aperta.focus(); if ('navigate' in aperta) await aperta.navigate(url); return; } catch { /* si apre una finestra nuova */ }
    }
    await self.clients.openWindow(url);
  })());
});
