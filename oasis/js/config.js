// Configurazione di OASIS Athlete. NON contiene indirizzi, chiavi o credenziali, e non deve mai contenerne.
// (Il config.js nella cartella principale è quello dell'app attuale e non va toccato.)
export const CONFIG = {
  // 'reale' = API OASIS (data/real/servizio-reale.js): serve un telefono collegato con il codice di attivazione.
  // Dal 14/12/2026 (fase 16, rilascio) l'app pubblicata usa SOLO i dati reali: la DEMO (dati inventati) si apre
  // soltanto dal PC (127.0.0.1 / localhost), dove resta la modalità di partenza per le prove.
  modalita: 'reale',
  // Indirizzo dell'API OASIS di produzione (Cloudflare Workers, database UE). Non è un segreto: le chiavi stanno
  // solo sul server. Per la prova sul PC con il Worker locale: ?dati=reale&api=locale (solo da 127.0.0.1 / localhost).
  api: 'https://oasis-api.oasis-backend.workers.dev',
  versione: '1.0.0',
};
