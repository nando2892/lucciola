-- Piazza genitori · schema v1.1 (docs/piazza-backend.md v1.1, richieste di Sara in LUC-29; LUC-31)
-- Ogni colonna nuova ha la sua riga in piazza/README.md §4. Ancora nessun campo sul bambino.

-- Ruolo Psicologo (§2 Psicologo) e account ufficiale "Team Lucciola" (§2 Account del team).
-- L'account 'team' non entra mai: firma i messaggi che lo staff pubblica a nome del team.
alter table account drop constraint account_ruolo_check;
alter table account add constraint account_ruolo_check
  check (ruolo in ('genitore','moderatore','amministratore','psicologo','team'));

-- Argomento 6 "Avvisi del Team" (regolamento §1.1): aprono discussioni solo i membri del team.
alter table argomento add column solo_team boolean not null default false;
insert into argomento (id, ordine, solo_team) values ('avvisi', 6, true);

-- §2 5b: discussioni chiuse (si leggono, non si risponde più) e fissate in alto.
-- scritto_da: chi del team ha scritto un messaggio firmato "Team Lucciola" (responsabilità, visibile solo allo staff).
alter table messaggio add column chiusa_il timestamptz;
alter table messaggio add column fissata_il timestamptz;
alter table messaggio add column scritto_da uuid references account(id) on delete set null;

-- Coda "R · In revisione" (§2 Moderatore 1), messaggi trattenuti in modalità protetta, richieste di chiusura
-- dello Psicologo; passata_il = caso passato allo Psicologo (§2 Psicologo 1).
alter table segnalazione drop constraint segnalazione_origine_check;
alter table segnalazione add constraint segnalazione_origine_check
  check (origine in ('genitore','lista_a','lista_b','privacy','nuovo_account','modifica','protetta','richiesta_chiusura'));
alter table segnalazione drop constraint segnalazione_priorita_check;
alter table segnalazione add constraint segnalazione_priorita_check check (priorita in ('P0','P1','P2','P3','D','R'));
alter table segnalazione add column passata_il timestamptz;

alter table registro drop constraint registro_azione_check;
alter table registro add constraint registro_azione_check check (azione in ('nascondi','ripristina','approva','modifica',
  'messaggio_privato','sospendi','escludi','riattiva','nascondi_automatico','chiudi_segnalazione','revisione',
  'nascondi_tutti','chiudi_discussione','riapri_discussione','fissa','sgancia','passa_psicologo','richiesta_chiusura',
  'p0_non_preso','modalita_normale','modalita_protetta','modalita_sola_lettura','solo_invito','aperta_a_tutti',
  'invito','liste_filtro','cambia_nome'));

-- Revisione dal sito: il messaggio del team dice a quale provvedimento si riferisce.
alter table messaggio_privato add column registro_id uuid references registro(id) on delete set null;
alter table messaggio_privato drop constraint messaggio_privato_modello_check;
alter table messaggio_privato add constraint messaggio_privato_modello_check check (modello in ('M1','M2','M3','M4',
  'sospensione','esclusione','esito_revisione','esito_segnalazione','rimozione','psicologo','nome'));

-- §2 5, 5a, 5f: allerta al secondo di turno dopo 30 minuti e al responsabile dopo 60, prova giornaliera,
-- conferma di lettura (si salva solo l'hash del token del link nell'email).
alter table allerta drop constraint allerta_tipo_check;
alter table allerta add constraint allerta_tipo_check check (tipo in ('lista_a','motivo_5','p0_30','p0_60','prova'));
alter table allerta add column token_hash text;
alter table allerta add column confermata_il timestamptz;

alter table log_tecnico drop constraint log_tecnico_evento_check;
alter table log_tecnico add constraint log_tecnico_evento_check
  check (evento in ('iscrizione','accesso','conferma_link','secondo_fattore','colloquio'));

-- §2 5d e 5e: modalità della Piazza (normale, protetta, sola lettura), iscrizione solo con invito,
-- versione delle liste del filtro. Chi cambia cosa sta nel registro.
create table impostazione (
  chiave       text primary key check (chiave in ('modalita','solo_invito','liste_versione')),
  valore       text not null,
  cambiata_il  timestamptz not null default now()
);

-- §2 5e: codici di invito per la prova chiusa. Si salva solo l'hash del codice; nessun legame con l'account creato.
create table invito (
  id           uuid primary key,
  codice_hash  text not null unique,
  usi_max      int not null check (usi_max between 1 and 200),
  usi          int not null default 0,
  scade_il     timestamptz not null,
  creato_il    timestamptz not null default now(),
  creato_da    uuid references account(id) on delete set null
);

-- §2 "Prima della pubblicazione": Liste A e B modificabili dal pannello senza nuovo rilascio.
-- Al primo avvio si riempiono da config/liste-filtro.json.
create table lista_filtro (
  lista  text not null check (lista in ('a','b')),
  voce   text not null check (length(voce) between 2 and 80),
  primary key (lista, voce)
);

-- §7 Richiesta di colloquio (decisione di Alessandro, LUC-28): solo nome, email, fascia oraria e consensi.
-- Nessun campo libero, nessun dato del bambino. Si cancella 30 giorni dopo la chiusura (al massimo 90 giorni).
create table colloquio (
  id                    uuid primary key,
  nome                  text not null check (length(nome) between 2 and 60),
  email                 text not null check (email = lower(email) and length(email) <= 254),
  fascia_oraria         text not null check (fascia_oraria in ('mattina','pomeriggio','sera','indifferente')),
  informativa_versione  text not null,
  consenso_il           timestamptz not null default now(),
  -- link "Ho risposto" nell'email al professionista: solo l'hash del token
  token_hash            text not null unique,
  inoltrata_il          timestamptz,
  conferma_il           timestamptz,
  risposta_il           timestamptz,
  chiusa_il             timestamptz
);
