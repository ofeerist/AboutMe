const encoder = new TextEncoder();

export function decode64(text) {
  return Uint8Array.from(atob(text), character => character.charCodeAt(0));
}

export function encode64(bytes) {
  return btoa(Array.from(new Uint8Array(bytes), byte => String.fromCharCode(byte)).join(''));
}

export async function deriveVaultKey(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 100_000 }, key, 256
  );
}

export async function readVault(sealed, secret) {
  const key = await crypto.subtle.importKey('raw', secret, 'AES-GCM', false, ['decrypt']);
  const clear = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: decode64(sealed.iv) }, key, decode64(sealed.data)
  );
  return JSON.parse(new TextDecoder().decode(clear));
}
