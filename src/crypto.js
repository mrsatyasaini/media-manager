async function getKey(secret) {
  const enc = new TextEncoder();
  const raw = await crypto.subtle.digest('SHA-256', enc.encode(secret));
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptText(text, secret) {
  if (!text) return null;
  const key = await getKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder().encode(text);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc);
  const ivHex = [...iv].map(b => b.toString(16).padStart(2, '0')).join('');
  const cipherHex = [...new Uint8Array(cipher)].map(b => b.toString(16).padStart(2, '0')).join('');
  return `${ivHex}:${cipherHex}`;
}

export async function decryptText(encrypted, secret) {
  if (!encrypted) return null;
  const [ivHex, cipherHex] = encrypted.split(':');
  const key = await getKey(secret);
  const iv = new Uint8Array(ivHex.match(/.{1,2}/g).map(b => parseInt(b, 16)));
  const data = new Uint8Array(cipherHex.match(/.{1,2}/g).map(b => parseInt(b, 16)));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
  return new TextDecoder().decode(plain);
}
