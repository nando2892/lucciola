// Token casuali, hash e secondo fattore TOTP (RFC 6238), solo con node:crypto.
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

export const nuovoId = () => randomUUID();
export const nuovoToken = () => randomBytes(32).toString('base64url');
export const hashToken = (token) => createHash('sha256').update(String(token)).digest('hex');

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function nuovoSegretoTotp() {
  const byte = randomBytes(20);
  let bit = '';
  for (const b of byte) bit += b.toString(2).padStart(8, '0');
  return bit.match(/.{1,5}/g).map((c) => BASE32[parseInt(c.padEnd(5, '0'), 2)]).join('');
}

function daBase32(testo) {
  let bit = '';
  for (const c of testo.replace(/=+$/, '').toUpperCase()) bit += BASE32.indexOf(c).toString(2).padStart(5, '0');
  return Buffer.from(bit.match(/.{8}/g).map((b) => parseInt(b, 2)));
}

export function codiceTotp(segreto, istante = Date.now()) {
  const contatore = Buffer.alloc(8);
  contatore.writeBigUInt64BE(BigInt(Math.floor(istante / 30000)));
  const h = createHmac('sha1', daBase32(segreto)).update(contatore).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1000000).padStart(6, '0');
}

export function verificaTotp(segreto, codice, istante = Date.now()) {
  if (!segreto || !/^\d{6}$/.test(String(codice))) return false;
  return [-1, 0, 1].some((passo) => {
    const atteso = Buffer.from(codiceTotp(segreto, istante + passo * 30000));
    return timingSafeEqual(atteso, Buffer.from(String(codice)));
  });
}

export const uriTotp = (segreto, email) =>
  `otpauth://totp/Lucciola%20Piazza:${encodeURIComponent(email)}?secret=${segreto}&issuer=Lucciola%20Piazza`;
