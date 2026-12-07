// Invio email. In locale le email finiscono in una cartella (o in memoria nei test): nessun servizio esterno.
// In produzione SMTP standard verso il fornitore UE approvato dal Titolare.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export async function creaPosta(config) {
  if (config.posta === 'memoria') {
    const inviate = [];
    return { inviate, invia: async (m) => { inviate.push({ ...m, quando: Date.now() }); } };
  }
  if (config.posta === 'smtp') {
    const { default: nodemailer } = await import('nodemailer');
    const trasporto = nodemailer.createTransport(config.smtpUrl);
    return { invia: ({ a, oggetto, testo }) => trasporto.sendMail({ from: config.mittente, to: a, subject: oggetto, text: testo }) };
  }
  mkdirSync(config.cartellaPosta, { recursive: true });
  return {
    async invia({ a, oggetto, testo }) {
      const file = join(config.cartellaPosta, `${new Date().toISOString().replace(/[:.]/g, '-')}-${Math.random().toString(36).slice(2, 7)}.txt`);
      writeFileSync(file, `A: ${a}\nOggetto: ${oggetto}\n\n${testo}\n`);
      console.log(`[posta locale] ${oggetto} → ${a} (${file})`);
    },
  };
}
