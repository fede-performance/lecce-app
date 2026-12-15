// PASSKEY (WebAuthn) nel browser · fase 23. Solo API native (navigator.credentials): nessuna libreria esterna.
// Il telefono crea e custodisce la chiave privata; impronta, volto o PIN li verifica il telefono stesso.
// All'app e al server arrivano solo la chiave PUBBLICA e le firme: nessun dato biometrico.
// Le opzioni arrivano dal server in JSON (base64url): se il browser ha le funzioni standard di conversione si usano,
// altrimenti si convertono qui (Safari e Chrome meno recenti).

const daB64u = (s) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4));
  return Uint8Array.from(b, c => c.charCodeAt(0)).buffer;
};
const aB64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// Il browser sa usare le passkey? (contesto sicuro https e API presente). Non dice se il telefono ne ha una registrata.
export const passkeyDisponibili = () => !!(window.isSecureContext && window.PublicKeyCredential && navigator.credentials?.create && navigator.credentials?.get);

// C'è un sensore del telefono o del computer (impronta, volto, PIN) utilizzabile? false = solo chiavi esterne o altro telefono.
export async function sensoreDisponibile() {
  try { return !!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; }
}

function opzioniCreazione(o) {
  if (typeof PublicKeyCredential.parseCreationOptionsFromJSON === 'function') return PublicKeyCredential.parseCreationOptionsFromJSON(o);
  return { ...o, challenge: daB64u(o.challenge), user: { ...o.user, id: daB64u(o.user.id) },
    excludeCredentials: (o.excludeCredentials || []).map(c => ({ ...c, id: daB64u(c.id) })) };
}
function opzioniAccesso(o) {
  if (typeof PublicKeyCredential.parseRequestOptionsFromJSON === 'function') return PublicKeyCredential.parseRequestOptionsFromJSON(o);
  return { ...o, challenge: daB64u(o.challenge), allowCredentials: (o.allowCredentials || []).map(c => ({ ...c, id: daB64u(c.id) })) };
}

function inJson(cred) {
  if (typeof cred.toJSON === 'function') { try { return cred.toJSON(); } catch { /* si converte a mano */ } }
  const r = cred.response, base = { id: cred.id, rawId: aB64u(cred.rawId), type: cred.type,
    authenticatorAttachment: cred.authenticatorAttachment || undefined, clientExtensionResults: cred.getClientExtensionResults?.() || {} };
  if (r.attestationObject) {
    return { ...base, response: { clientDataJSON: aB64u(r.clientDataJSON), attestationObject: aB64u(r.attestationObject),
      transports: typeof r.getTransports === 'function' ? r.getTransports() : undefined } };
  }
  return { ...base, response: { clientDataJSON: aB64u(r.clientDataJSON), authenticatorData: aB64u(r.authenticatorData),
    signature: aB64u(r.signature), userHandle: r.userHandle ? aB64u(r.userHandle) : undefined } };
}

// Errori del browser tradotti in codici dell'app (i testi sono nelle stringhe pk_*)
function codiceErrore(e) {
  if (e && e.name === 'NotAllowedError') return 'PK_ANNULLATA';          // annullata dall'atleta o tempo scaduto
  if (e && e.name === 'InvalidStateError') return 'PK_GIA_PRESENTE';     // su questo telefono c'è già una passkey OASIS di questo atleta
  if (e && (e.name === 'NotSupportedError' || e.name === 'SecurityError')) return 'PK_NON_SUPPORTATA';
  return 'PK_ERRORE';
}

export async function creaPasskey(opzioni) {
  try { return inJson(await navigator.credentials.create({ publicKey: opzioniCreazione(opzioni) })); }
  catch (e) { throw Object.assign(new Error('passkey non creata'), { codice: codiceErrore(e) }); }
}
export async function usaPasskey(opzioni) {
  try { return inJson(await navigator.credentials.get({ publicKey: opzioniAccesso(opzioni), mediation: 'optional' })); }
  catch (e) { throw Object.assign(new Error('passkey non usata'), { codice: codiceErrore(e) }); }
}
