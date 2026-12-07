-- Piazza genitori · schema v1
-- Solo i campi di docs/piazza-backend.md §3 (mappa campo → riga di §3 in piazza/README.md).
-- Nessun campo sul bambino (nome, età, scuola, foto, diagnosi), nessun telefono, nessun dato dell'app.
-- PostgreSQL standard, nessuna estensione: gli id sono generati dal server.

-- Account del genitore e dello staff. §3: email, nome visibile, regione.
create table account (
  id             uuid primary key,
  email          text not null unique check (email = lower(email) and length(email) <= 254),
  nome_visibile  text not null check (length(nome_visibile) between 3 and 30),
  -- Solo macro-area (contratto docs/piazza-api.md): meno dettagli = bambino meno riconoscibile (LUC-8 §2.1).
  regione        text check (regione in ('nord','centro','sud')),
  ruolo          text not null default 'genitore' check (ruolo in ('genitore','moderatore','amministratore')),
  stato          text not null default 'attivo' check (stato in ('attivo','sospeso','escluso')),
  sospeso_fino   timestamptz,
  -- §4: secondo fattore per moderatori e amministratori (TOTP). Null per i genitori.
  totp_segreto   text,
  creato_il      timestamptz not null default now()
);

-- §3: data e versione dei consensi (18+, regolamento, informativa, art. 9).
create table consenso (
  account_id   uuid not null references account(id) on delete cascade,
  tipo         text not null check (tipo in ('maggiorenne','regolamento','informativa','art9')),
  versione     text not null,
  dato_il      timestamptz not null default now(),
  revocato_il  timestamptz,
  primary key (account_id, tipo, dato_il)
);

-- Link di accesso via email (§2.1): si salva solo l'hash del token.
-- Per l'iscrizione il link porta con sé nome, regione e versioni dei consensi finché non viene usato (max 20 minuti).
create table link_accesso (
  token_hash  text primary key,
  email       text not null,
  scopo       text not null check (scopo in ('iscrizione','accesso')),
  iscrizione  jsonb,
  scade_il    timestamptz not null
);

-- Sessione: unico cookie tecnico (§3). Solo l'hash del token.
create table sessione (
  token_hash  text primary key,
  account_id  uuid not null references account(id) on delete cascade,
  secondo_fattore_ok boolean not null default false,
  scade_il    timestamptz not null
);

-- Argomenti: lista fissa decisa da Sara (§2.3).
create table argomento (
  id      text primary key,
  ordine  int not null
);

-- §3: discussioni e risposte (testo). Una discussione è un messaggio con titolo e senza discussione_id.
create table messaggio (
  id              uuid primary key,
  argomento_id    text not null references argomento(id),
  discussione_id  uuid references messaggio(id) on delete cascade,
  autore_id       uuid references account(id) on delete set null,
  cita_id         uuid references messaggio(id) on delete set null,
  titolo          text check (titolo is null or length(titolo) between 3 and 120),
  testo           text check (testo is null or length(testo) between 1 and 5000),
  stato           text not null check (stato in ('pubblicato','in_revisione','nascosto','cancellato')),
  modificato_da_moderatore boolean not null default false,
  contenuto_forte boolean not null default false,
  creato_il       timestamptz not null default now(),
  modificato_il   timestamptz,
  check ((discussione_id is null) = (titolo is not null) or stato = 'cancellato'),
  check (stato <> 'cancellato' or (testo is null and titolo is null and autore_id is null))
);
create index messaggio_argomento on messaggio (argomento_id, creato_il desc) where discussione_id is null;
create index messaggio_discussione on messaggio (discussione_id, creato_il);
create index messaggio_autore on messaggio (autore_id, creato_il);

-- §3: segnalazioni (motivo, messaggio, data; chi segnala è visibile solo ai moderatori). 12 mesi.
-- Le segnalazioni automatiche del filtro hanno segnalante_id nullo e origine diversa da 'genitore'.
create table segnalazione (
  id              uuid primary key,
  messaggio_id    uuid references messaggio(id) on delete set null,
  segnalante_id   uuid references account(id) on delete set null,
  origine         text not null check (origine in ('genitore','lista_a','lista_b','privacy','nuovo_account','modifica')),
  motivo          int check (motivo between 1 and 5),
  priorita        text not null check (priorita in ('P0','P1','P2','P3','D')),
  nota            text check (nota is null or length(nota) <= 500),
  creata_il       timestamptz not null default now(),
  presa_il        timestamptz,
  presa_da        uuid references account(id) on delete set null,
  chiusa_il       timestamptz,
  esito           text check (esito in ('provvedimenti','nessuna_violazione','messaggio_cancellato')),
  check ((origine = 'genitore') = (motivo is not null))
);
create index segnalazione_aperte on segnalazione (priorita, creata_il) where chiusa_il is null;
create unique index segnalazione_una_per_genitore on segnalazione (messaggio_id, segnalante_id)
  where segnalante_id is not null and chiusa_il is null;

-- §3: registro moderazione (azione, motivo, chi ha deciso). 24 mesi. MAI il testo dei messaggi.
create table registro (
  id               uuid primary key,
  quando           timestamptz not null default now(),
  azione           text not null check (azione in ('nascondi','ripristina','approva','modifica','messaggio_privato',
                     'sospendi','escludi','riattiva','nascondi_automatico','chiudi_segnalazione','revisione')),
  motivo           text not null check (length(motivo) <= 80),
  livello          int check (livello between 0 and 5),
  messaggio_id     uuid,
  account_id       uuid references account(id) on delete set null,
  deciso_da        uuid references account(id) on delete set null,
  automatico       boolean not null default false,
  -- Revisione dei provvedimenti 3-5 (LUC-8 §3.3): chiesta dal genitore, decisa da un'altra persona.
  revisione_chiesta_il timestamptz,
  revisione_decisa_da  uuid references account(id) on delete set null,
  revisione_esito      text check (revisione_esito in ('confermato','annullato')),
  revisione_decisa_il  timestamptz
);
create index registro_quando on registro (quando);

-- Messaggi privati solo moderatore → genitore (modelli M1-M4). Comunicazioni di servizio: finché l'account esiste.
create table messaggio_privato (
  id              uuid primary key,
  destinatario_id uuid not null references account(id) on delete cascade,
  modello         text not null check (modello in ('M1','M2','M3','M4','sospensione','esclusione','esito_revisione','esito_segnalazione')),
  testo           text not null check (length(testo) <= 2000),
  inviato_da      uuid references account(id) on delete set null,
  creato_il       timestamptz not null default now(),
  letto_il        timestamptz
);

-- Allerte al reperibile: solo Lista A e motivo 5 (§2 Moderatore 5). Nessun testo del messaggio.
-- La Lista B non manda notifiche: entra nella coda come "D · Caso delicato".
create table allerta (
  id            uuid primary key,
  tipo          text not null check (tipo in ('lista_a','motivo_5')),
  messaggio_id  uuid,
  creata_il     timestamptz not null default now(),
  inviata_il    timestamptz,
  tentativi     int not null default 0
);

-- §3: log tecnici (IP, data). Massimo 30 giorni.
create table log_tecnico (
  ip        text not null,
  evento    text not null check (evento in ('iscrizione','accesso','conferma_link','secondo_fattore')),
  quando    timestamptz not null default now()
);
create index log_tecnico_ip on log_tecnico (ip, evento, quando);
