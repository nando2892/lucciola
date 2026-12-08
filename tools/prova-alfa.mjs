// Prova dei dati dell'Alfabetiere (js/strumenti/alfa.js, spec-strumenti-v2 §8.4–8.6, AL1, AL4, AL5, AL7, AL8).
// Confronta gli item di testi/giochi.it.json con le tabelle della spec, parola per parola, e controlla figure e carte del corsivo.
// Uso: node tools/prova-alfa.mjs
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const u = f => new URL('../' + f, import.meta.url);
const C = require('../js/strumenti/alfa-corsivo.js');
const L = require('../js/strumenti/alfa.js');
const G = JSON.parse(readFileSync(u('testi/giochi.it.json'), 'utf8'));
const spec = readFileSync(u('docs/spec-strumenti-v2.md'), 'utf8');
let ok = 0, ko = 0;
const prova = (nome, vero, info = '') => { if (vero) ok++; else { ko++; console.log('KO', nome, info); } };
const righe = (da, a) => { const s = spec.slice(spec.indexOf(da), spec.indexOf(a)); return s.split('\n').filter(r => /^\| /.test(r) && !/^\| ?-/.test(r)).slice(1).map(r => r.split('|').slice(1, -1).map(x => x.trim())); };
const virgolette = s => [...s.matchAll(/«([^»]+)»/g)].map(m => m[1]);

// §8.4: 21 lettere in ordine, poi j k w x y; nome e parola come nella tabella (AL1)
const lett = G.alfa_lettere.lettere;
prova('AL1 21 lettere in ordine', lett.filter(l => !l.straniera).map(l => l.l).join('') === 'abcdefghilmnopqrstuvz');
prova('AL1 lettere straniere', lett.filter(l => l.straniera).map(l => l.l).join('') === 'jkwxy');
const t84 = righe('### 8.4', '### 8.5');
prova('§8.4 26 righe', t84.length === 26, t84.length);
for (const [l, nome, parola] of t84) {
  const x = lett.find(y => y.l === l.toLowerCase());
  prova(`§8.4 ${l}`, x && x.nome === nome && x.parola === parola, JSON.stringify(x));
  prova(`AL1 figura di ${parola}`, existsSync(u(`img/fig/${parola}.svg`)));
}

// §8.5: sillabe, parole e trucchi identici (AL4, AL8)
const fam = G.alfa_suoni.famiglie, t85 = righe('### 8.5', '**Nota 1');
prova('AL4 10 famiglie', fam.length === 10 && t85.length === 10, fam.length + ' ' + t85.length);
const ID = { 'C dura e C dolce': 'c', 'G dura e G dolce': 'g', 'GN': 'gn', 'GLI': 'gli', 'SC': 'sc', 'QU, CU, CQU': 'qu', 'M prima di B e P': 'mbp', 'Doppie': 'doppie', 'Ho, ha, hanno': 'acca', 'Accento e apostrofo': 'accento' };
for (const [nome, sill, parole, tr] of t85) {
  const n = nome.replace(/\*\*/g, '').replace(/ \(.*\)$/, ''), f = fam.find(x => x.id === ID[n]);
  prova(`AL4 famiglia ${n}`, !!f && f.nome === n); if (!f) continue;
  prova(`AL4 trucco ${n}`, JSON.stringify(virgolette(tr)) === JSON.stringify(f.trucco), JSON.stringify([virgolette(tr), f.trucco]));
  if (f.caselle) {
    const s = sill.split(/[·\s]+/).filter(Boolean), p = parole.split(/,|·/).map(x => x.trim()).filter(Boolean).map(x => /^\(nessuna\)$/.test(x) ? null : x.replace(/ \(solo parola\)$/, ''));
    prova(`AL4 sillabe ${n}`, JSON.stringify(f.caselle.map(c => c[0]).filter((x, i, v) => x !== v[i - 1])) === JSON.stringify(s), JSON.stringify([f.caselle.map(c => c[0]), s]));
    prova(`AL8 parole ${n}`, JSON.stringify(f.caselle.map(c => c[1])) === JSON.stringify(p), JSON.stringify([f.caselle.map(c => c[1]), p]));
    for (const [, w, o] of f.caselle) if (w && !(o && o.solo)) prova(`AL8 figura di ${w}`, existsSync(u(`img/fig/${w}.svg`)));
  }
  if (f.id === 'doppie') { const c = parole.split('·').map(x => x.split('/').map(y => y.trim()));
    prova('AL8 doppie', JSON.stringify(c) === JSON.stringify(f.coppie), JSON.stringify(c));
    for (const w of f.coppie.flat()) prova(`AL8 figura di ${w}`, existsSync(u(`img/fig/${w}.svg`))); }
  if (f.id === 'acca') prova('AL4 frasi di ho, ha, hanno', JSON.stringify(parole.split('·').map(x => x.split(' / ').map(y => y.trim()))) === JSON.stringify(f.coppie));
}
const quo = fam.find(f => f.id === 'qu').caselle.find(c => c[1] === 'quota');
prova('AL8 quota sola parola', quo && quo[2] && quo[2].solo === true && !existsSync(u('img/fig/quota.svg')));
prova('§8.5 nota 2: scio e gliu vuote', fam.find(f => f.id === 'sc').caselle.find(c => c[0] === 'scio')[1] === null && fam.find(f => f.id === 'gli').caselle.find(c => c[0] === 'gliu')[1] === null);
// Accento e apostrofo: C sì, B solo se acceso, A mai (AL4)
const vis = (fa, b) => L.famiglieVisibili(fam, fa, b).some(f => f.id === 'accento');
prova('AL4 accento per fascia', vis('c', false) && !vis('b', false) && vis('b', true) && !vis('a', true) && !vis('a', false));

// §8.6: 12 gemelle, trucchi e parole identici (AL5)
const gem = G.alfa_gemelle.coppie, t86 = righe('### 8.6', 'Le carte delle forme');
prova('AL5 12 carte', gem.length === 12 && t86.length === 12);
t86.forEach(([coppia, tipo, tr, par], i) => { const g = gem[i], [a, b] = coppia.replace(/\*\*/g, '').replace(/ \(.*\)$/, '').split(' / ');
  prova(`AL5 ${coppia}`, g && g.a === a && g.b === b && g.tipo === tipo && g.trucco === virgolette(tr)[0], JSON.stringify(g));
  if (tipo !== 'numeri') prova(`AL5 parole ${coppia}`, JSON.stringify(g.parole) === JSON.stringify(par.split('·').map(x => x.trim()))); });

// corsivo: 52 carte, il modulo allineato al json di Sofia; frecce numerate (AL3)
prova('AL3 52 carte', Object.keys(C.lettere).length === 52 && [...'abcdefghijklmnopqrstuvwxyz'].every(l => C.lettere['min-' + l] && C.lettere['mai-' + l]));
let allineato = true; try { execFileSync(process.execPath, [new URL('./alfa-corsivo.mjs', import.meta.url).pathname, 'controlla'], { stdio: 'ignore' }); } catch (e) { allineato = false; }
prova('AL3 corsivo allineato a dati/corsivo-frecce.json', allineato);
const sv = L.corsivo(C, 'min-i', 'i');
prova('AL3 carta della i: 2 tratti numerati, il punto', (sv.match(/class="tratto/g) || []).length === 2 && /class="tratto punto"/.test(sv) && />1<\/text>/.test(sv) && />2<\/text>/.test(sv) && /role="img"/.test(sv));
prova('AL8 nessuna richiesta esterna nel corsivo', !/https?:\/\/(?!www\.w3\.org)/.test(sv) && !/@import|url\(http/.test(readFileSync(u('js/strumenti/alfa.js'), 'utf8')));

// AL7: nessuna parola scritta male (le parole sono quelle della spec, già confrontate); niente forme sbagliate come "ragnio"
const tutte = JSON.stringify([G.alfa_lettere, G.alfa_suoni, G.alfa_gemelle]);
prova('AL7 niente ragnio', !/ragnio|cuadro|squola|aqua\b/.test(tutte));
console.log(`${ok} ok, ${ko} ko`);
process.exit(ko ? 1 : 0);
