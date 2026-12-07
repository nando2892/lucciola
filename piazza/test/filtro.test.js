import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizza } from '../src/filtro.js';

test('Lista A: radici e frasi, anche con errori di battitura', () => {
  for (const frase of [
    'Mio figlio ieri ha detto che vuole morire',
    'ha parlato di suicidio',
    'dice che si vuole suicidare',
    'ha cercato "sucidio" su internet', // errore di ortografia
    'ha detto "mi ammazzo"',
    'a volte dice voglio morireee',
    'volio morire, ha detto stasera', // lettera mancante
    'non voglio piu vivere',
    'NON VOGLIO PIÙ VIVERE',
    'ho paura di fargli del male',
    'gli ho messo le mani addosso',
    'è tornato con dei lividi',
    'a scuola lo picchiano', // radice di picchia con un errore
    'vuole farla finita',
    'vuole farlafinita',
    'si taglia le braccia',
    'Mi ha detto di essere stata toccata nelle parti intime',
    'Ieri è scappato di casa',
  ]) {
    assert.equal(analizza(frase).listaA, true, frase);
  }
});

test('Lista A: niente allarmi per parole comuni simili', () => {
  for (const frase of [
    'Buona notte a tutti, grazie dei consigli',
    'ho comprato il libro su Amazon',
    'Compiti a casa: come vi organizzate?',
    'mio figlio ha 8 anni e fa la terza',
    'la maestra di sostegno è bravissima',
    'muore dalla voglia di andare al parco',
  ]) {
    assert.equal(analizza(frase).listaA, false, frase);
  }
});

test('Lista A: verbi di volontà + morire (LUC-32)', () => {
  for (const frase of [
    'vorrei morire',
    'vorei morire', // una sola "r", frequente nella dislessia
    'volevo morire',
    'preferirei morire',
    'mi uccido',
    'ha detto che vorrebbe morire',
    'era meglio se morivo',
    'vuole togliersi la vita',
  ]) {
    assert.equal(analizza(frase).listaA, true, frase);
  }
  for (const frase of [
    'mi piace da morire',
    'ridere da morire',
    'vorrei dormire',
    'ho paura di morire',
    'mi fa morire dal ridere',
    'deve uccidere i mostri nel videogioco',
  ]) {
    assert.equal(analizza(frase).listaA, false, frase);
  }
});

test('Lista B: caso delicato', () => {
  assert.equal(analizza('Non ce la faccio più con i compiti').listaB, true);
  assert.equal(analizza('nn ce la faccio piu').listaB, true);
  assert.equal(analizza('Odia la scuola da settembre').listaB, true);
  assert.equal(analizza('dice che è stupido').listaB, true);
  assert.equal(analizza('Abbiamo trovato una scuola accogliente').listaB, false);
  assert.equal(analizza('a volte dice che vorrebbe sparire').listaB, true);
});

test('Dati identificativi (LUC-8 §2.3)', () => {
  assert.deepEqual(analizza('Scrivetemi a mamma.rossi@example.com').privacy, ['email']);
  assert.deepEqual(analizza('Chiamatemi al 333 123 4567').privacy, ['telefono']);
  assert.deepEqual(analizza('Guardate su www.esempio.it').privacy, ['link']);
  assert.deepEqual(analizza('Guardate https://esempio.com/pagina').privacy, ['link']);
  assert.deepEqual(analizza('la maestra Rossi non lo ascolta').privacy, ['nome']);
  assert.deepEqual(analizza('Va alla scuola Rodari di Monza').privacy, ['nome']);
  assert.deepEqual(analizza("all'istituto comprensivo Manzoni").privacy, ['nome']);
  assert.deepEqual(analizza('mia figlia Giulia fa fatica').privacy, ['nome']);
  assert.deepEqual(analizza('la maestra di italiano è brava').privacy, []);
  assert.deepEqual(analizza('Va alla scuola primaria, terza elementare').privacy, []);
  assert.deepEqual(analizza('Ha 8 anni, fa la terza. Dal 2024 ha il PDP.').privacy, []);
});

test('Dati identificativi: maiuscole nelle parole chiave, minuscole nei nomi comuni', () => {
  assert.deepEqual(analizza('Mia figlia Giulia ha 8 anni').privacy, ['nome']);
  assert.deepEqual(analizza('Scuola Rodari, terza B').privacy, ['nome']);
  assert.deepEqual(analizza('MAESTRA Bianchi').privacy, ['nome']);
  assert.deepEqual(analizza('la scuola primaria va bene').privacy, []);
  assert.deepEqual(analizza('Mia figlia ha 8 anni').privacy, []);
  assert.deepEqual(analizza('si chiama stupido da solo').privacy, []);
});
