/**
 * Verschlüsselung mit der Web Crypto API.
 *
 * - Beim Einrichten wird ein zufälliger Datenschlüssel (AES-GCM-256) erzeugt.
 * - Aus der PIN wird per PBKDF2-SHA-256 (600 000 Runden, 16-Byte-Salt)
 *   ein Schlüssel abgeleitet, der den Datenschlüssel mit AES-GCM verpackt.
 * - PIN ändern = nur neu verpacken, keine Neuverschlüsselung aller Daten.
 * - Der Datenschlüssel ist nicht exportierbar und lebt nur im Arbeitsspeicher;
 *   beim Sperren wird die Referenz verworfen.
 */

export const PBKDF2_ITERATIONS = 600_000;
const enc = new TextEncoder();
const dec = new TextDecoder();

export function randomBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

export async function deriveKeyFromPin(pin: string, salt: Uint8Array, iterations = PBKDF2_ITERATIONS): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export async function generateDataKey(): Promise<CryptoKey> {
  // extractable nur für das einmalige Verpacken; danach wird ein nicht-exportierbarer Klon genutzt
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function wrapDataKey(dataKey: CryptoKey, pinKey: CryptoKey) {
  const raw = await crypto.subtle.exportKey('raw', dataKey);
  const wrapIv = randomBytes(12);
  const wrappedKey = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: wrapIv }, pinKey, raw);
  return { wrapIv, wrappedKey };
}

/** Wirft bei falscher PIN (AES-GCM-Authentifizierung schlägt fehl). */
export async function unwrapDataKey(wrappedKey: ArrayBuffer, wrapIv: Uint8Array, pinKey: CryptoKey, extractable = false) {
  const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: wrapIv }, pinKey, wrappedKey);
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, extractable, ['encrypt', 'decrypt']);
}

export async function encryptJSON(key: CryptoKey, value: unknown): Promise<{ iv: Uint8Array; ct: ArrayBuffer }> {
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(value)));
  return { iv, ct };
}

export async function decryptJSON<T>(key: CryptoKey, iv: Uint8Array, ct: ArrayBuffer): Promise<T> {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(dec.decode(pt)) as T;
}
