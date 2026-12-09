// Configurazione di OASIS Athlete. NON contiene indirizzi, chiavi o credenziali, e non deve mai contenerne.
// (Il config.js nella cartella principale è quello dell'app attuale e non va toccato.)
export const CONFIG = {
  // 'demo' = dati inventati generati sul telefono. 'reale' = API OASIS (data/real/servizio-reale.js),
  // che serve un indirizzo (api) E un telefono collegato con il codice di attivazione.
  modalita: 'demo',
  // Indirizzo dell'API OASIS. VUOTO finché il rilascio non è autorizzato: senza indirizzo la modalità reale
  // risponde «non collegato». Per la prova sul PC si usa ?dati=reale&api=locale (solo da 127.0.0.1 / localhost).
  // Non è un segreto (le chiavi stanno solo sul server), ma va scritto qui solo con l'ok al rilascio.
  api: null,
  versione: '0.1.0-fase-a',
};
