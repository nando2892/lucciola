// B7 / G8: i testi del server stanno nel file dei testi; l'API risponde solo con codici.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const TESTI = JSON.parse(readFileSync(new URL('../../testi/it.json', import.meta.url), 'utf8'));
// Anche le sottocartelle (moderazione-ia/, LUC-196).
const SRC = readdirSync(new URL('../src/', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');

test('ogni chiave usata dal server esiste in testi/it.json', () => {
  const dirette = [...SRC.matchAll(/\bt\('([a-z0-9_.\-]+)'/g)].map((m) => m[1]);
  assert.ok(dirette.length > 5);
  for (const k of dirette) assert.equal(typeof TESTI[k], 'string', k);
  // Chiavi composte: t(`piazza.modello.${...}`) ecc. Ogni prefisso deve avere le sue chiavi.
  const composte = [...SRC.matchAll(/\bt\(`([a-z0-9_.\-]+)\.\$\{/g)].map((m) => m[1]);
  for (const p of composte) assert.ok(Object.keys(TESTI).some((k) => k.startsWith(`${p}.`)), p);
});

test('modelli, motivi del registro e dati dei modelli hanno tutti un testo', async () => {
  const { MOTIVI_REGISTRO } = await import('../src/servizio.js');
  for (const m of MOTIVI_REGISTRO) assert.equal(typeof TESTI[`piazza.motivo.${m}`], 'string', m);
  for (const m of ['M1', 'M2', 'M3', 'M4', 'sospensione', 'esclusione', 'revisione.confermato', 'revisione.annullato',
    'segnalazione.provvedimenti', 'segnalazione.nessuna_violazione']) {
    assert.equal(typeof TESTI[`piazza.modello.${m}`], 'string', m);
  }
  for (const d of ['nome', 'scuola', 'citta', 'nascita', 'punteggi', 'contatto', 'maestra', 'insegnante', 'istituto',
    'professionista', 'farmaci', 'terapie', 'integratori', 'diete']) {
    assert.equal(typeof TESTI[`piazza.modello.dato.${d}`], 'string', d);
  }
  for (const s of ['scuola', 'scuola-pdp', 'compiti', 'emozioni', 'primi-passi', 'strumenti']) {
    if (s !== 'scuola') assert.equal(typeof TESTI[`piazza.argomento.${s}`], 'string', s);
  }
});

test('ogni codice di errore dell\'API per i genitori ha un testo nel sito', () => {
  const codici = new Set([...SRC.matchAll(/errore\(\d{3}, '([a-z_]+)'\)/g)].map((m) => m[1]));
  codici.add('dati_non_validi');
  codici.add('generico');
  const soloStaff = new Set(['secondo_fattore', 'codice_errato', 'stessa_persona', 'revisione_non_ammessa', 'voce_non_valida', 'gia_chiusa', 'non_pubblicato',
    'ritrovo_spento', 'non_del_team', 'verifica_incompleta', 'domanda_chiusa',
    // bozze IA dello specialista (LUC-197)
    'bozza_chiusa', 'bozza_aperta', 'bozza_non_ammessa', 'ia_non_disponibile', 'non_approvata', 'controlli_mancanti', 'ia_ferma',
    // firma senza Albo (LUC-204)
    'albo_mancante']);
  for (const c of codici) if (!soloStaff.has(c)) assert.equal(typeof TESTI[`piazza.errore.${c}`], 'string', c);
  // Gli errori solo per lo staff hanno il loro testo nella pagina dei moderatori.
  for (const c of soloStaff) assert.equal(typeof TESTI[`mod.errore.${c}`], 'string', c);
  // App genitori (LUC-119): anche gli errori scritti con new ErroreApi(…) hanno un testo per i genitori.
  const altri = new Set([...SRC.matchAll(/new ErroreApi\(\d{3}, '([a-z_]+)'/g)].map((m) => m[1]));
  for (const c of altri) if (!soloStaff.has(c)) assert.equal(typeof TESTI[`piazza.errore.${c}`], 'string', c);
});

test('il server non scrive frasi per i genitori nel codice', () => {
  // Le risposte JSON contengono solo codici: nessun campo "messaggio" con testo libero.
  assert.doesNotMatch(SRC, /messaggio: '[A-Z]/);
  assert.doesNotMatch(SRC, /oggetto: '[A-Z]/);
});
