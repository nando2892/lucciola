-- Specialista al posto di Psicologo e coda delle bozze IA (LUC-197, decisioni D3 (a) di LUC-193).
-- Solo aggiunte e aggiornamenti: nessuna riga si perde. I nomi interni (tabella domanda_psicologo, codici come
-- passa_psicologo) restano uguali; cambiano il ruolo e tutto quello che si vede.

-- Ruolo: "psicologo" diventa "specialista". La professione dice chi è: psicologo (anche psicoterapeuta), logopedista,
-- tnpee (terapista della neuro e psicomotricità dell'età evolutiva) o npi (neuropsichiatra infantile).
-- albo: testo libero per la firma, per esempio "Ordine degli Psicologi del Lazio n. 12345".
alter table account add column professione text check (professione is null or professione in ('psicologo','logopedista','tnpee','npi'));
alter table account add column albo text check (albo is null or length(albo) between 1 and 200);
alter table account drop constraint account_ruolo_check;
update account set professione = 'psicologo' where ruolo = 'psicologo';
update account set ruolo = 'specialista' where ruolo = 'psicologo';
alter table account add constraint account_ruolo_check
  check (ruolo in ('genitore','moderatore','amministratore','specialista','team'));
alter table account add constraint account_specialista_professione check (ruolo <> 'specialista' or professione is not null);

-- Domande allo specialista: chi ha risposto e come.
-- risposta_firma: nome, professione e albo copiati quando la risposta parte (non cambiano se l'account cambia).
-- bozza_ia: la risposta nasce da una bozza dell'IA, rivista e approvata dallo specialista (riga di trasparenza).
-- tema_emotivo: emozioni, ansia o rifiuto della scuola (regola 2 di docs/bozze-ia-specialista.md: se risponde un
-- logopedista o un TNPEE, la risposta propone di parlarne con uno psicologo). invito_psicologo: la frase è stata aggiunta.
alter table domanda_psicologo add column tema_emotivo boolean not null default false;
alter table domanda_psicologo add column risposta_firma text;
alter table domanda_psicologo add column risposta_professione text;
alter table domanda_psicologo add column bozza_ia boolean not null default false;
alter table domanda_psicologo add column invito_psicologo boolean not null default false;
-- Risposte già date: le ha date uno psicologo.
update domanda_psicologo d set risposta_professione = 'psicologo', risposta_firma = a.nome_visibile
  from account a where a.id = d.risposta_da and d.stato = 'risposta';
update domanda_psicologo set risposta_professione = 'psicologo' where stato = 'risposta' and risposta_professione is null;

-- Coda delle bozze IA. Niente esce senza l'approvazione di uno specialista (docs/bozze-ia-specialista.md §1):
-- - risposta: la bozza resta qui; il genitore vede solo domanda_psicologo.risposta, scritta all'approvazione.
--   Appena lo specialista decide (approva, rifiuta o risponde a mano) la bozza si CANCELLA (§1.6): resta solo
--   la riga senza testo di bozza_ia_registro.
-- - guida, articolo, notizia: si esportano per dati/ solo se approvate (contenuti.js rifiuta una bozza IA senza approvazione).
create table bozza_ia (
  id               uuid primary key,
  tipo             text not null check (tipo in ('risposta','guida','articolo','notizia')),
  domanda_id       uuid references domanda_psicologo(id) on delete cascade,
  -- per guida, articolo e notizia: l'argomento chiesto all'IA
  argomento        text check (argomento is null or length(argomento) between 1 and 300),
  titolo           text check (titolo is null or length(titolo) between 1 and 200),
  -- testo_ia: come l'ha scritto l'IA, non cambia mai. testo: la versione dello specialista.
  testo_ia         text not null check (length(testo_ia) between 1 and 20000),
  testo            text not null check (length(testo) between 1 and 20000),
  modello          text not null,
  stato            text not null default 'da_rivedere' check (stato in ('da_rivedere','approvata','rifiutata')),
  modificata_da    uuid references account(id) on delete set null,
  modificata_il    timestamptz,
  decisa_da        uuid references account(id) on delete set null,
  decisa_il        timestamptz,
  firma_nome       text,
  firma_professione text,
  firma_albo       text,
  -- solo codici fissi: la spunta di §1.3 che non passa (SPUNTE in bozze.js)
  motivo_rifiuto   text check (motivo_rifiuto is null or motivo_rifiuto in
                     ('promesse','sicurezza','vero','competenza','tono','privacy','neutralita','firma')),
  creata_il        timestamptz not null default now(),
  check ((tipo = 'risposta') = (domanda_id is not null)),
  check ((tipo = 'risposta') = (argomento is null)),
  check (stato <> 'approvata' or (firma_nome is not null and firma_professione is not null and decisa_il is not null)),
  check ((stato = 'rifiutata') = (motivo_rifiuto is not null))
);
-- Una sola bozza aperta per domanda.
create unique index bozza_ia_domanda_aperta on bozza_ia (domanda_id) where stato = 'da_rivedere';
create index bozza_ia_coda on bozza_ia (tipo, creata_il) where stato = 'da_rivedere';

-- Registro delle decisioni sulle bozze (§1.6): solo numeri per il report mensile, MAI il testo né la domanda.
-- esito: approvata (senza modifiche) · corretta · riscritta (più di metà del testo cambiato, o risposta scritta a mano
-- al posto della bozza) · rifiutata (con la spunta che non passa).
create table bozza_ia_registro (
  id         uuid primary key,
  tipo       text not null check (tipo in ('risposta','guida','articolo','notizia')),
  esito      text not null check (esito in ('approvata','corretta','riscritta','rifiutata')),
  spunta     text check (spunta is null or spunta in ('promesse','sicurezza','vero','competenza','tono','privacy','neutralita','firma')),
  deciso_il  timestamptz not null default now(),
  check ((esito = 'rifiutata') = (spunta is not null))
);
create index bozza_ia_registro_mese on bozza_ia_registro (deciso_il);

-- Stop dell'IA per le risposte (§1.6): se più di 1 bozza su 10 è rifiutata per la spunta 1 (promesse) o 2 (sicurezza),
-- niente più bozze di risposte finché un amministratore non la riaccende (dopo che Elena ha riapprovato le istruzioni).
-- Si contano le decisioni dall'ultima riaccensione.
create table ia_fermo (
  ambito          text primary key check (ambito in ('risposte')),
  fermata_il      timestamptz,
  riattivata_il   timestamptz,
  riattivata_da   uuid references account(id) on delete set null
);
insert into ia_fermo (ambito) values ('risposte');
