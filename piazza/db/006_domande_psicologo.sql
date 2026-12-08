-- Domande allo psicologo (LUC-159, LUC-163). Extra di Lucciola Famiglia: interruttori DOMANDE_PSICOLOGO e FAMIGLIA_PLUS.
-- La domanda è collegata all'account del genitore, MAI al bambino: nessun campo sul bambino.
-- Conservazione provvisoria (12 mesi, CONSERVAZIONE_DOMANDE_MESI) finché Elena non dà le regole definitive (LUC-160).
create table domanda_psicologo (
  id               uuid primary key,
  account_id       uuid not null references account(id) on delete cascade,
  testo            text not null check (length(testo) between 1 and 1000),
  -- in_attesa → presa → risposta | rifiutata. "urgente" = Lista A: non entra nella coda dello psicologo,
  -- segue la via P0 dei moderatori come i feedback (docs/app-genitori-community.md §FB).
  stato            text not null default 'in_attesa' check (stato in ('in_attesa','presa','risposta','rifiutata','urgente')),
  -- esito del filtro: Lista A (contenuto forte) e Lista B (caso delicato)
  contenuto_forte  boolean not null default false,
  caso_delicato    boolean not null default false,
  presa_da         uuid references account(id) on delete set null,
  presa_il         timestamptz,
  risposta         text check (risposta is null or length(risposta) between 1 and 4000),
  risposta_da      uuid references account(id) on delete set null,
  risposta_il      timestamptz,
  -- motivo del rifiuto: solo codici fissi, il testo per il genitore sta nei file dei testi
  motivo_rifiuto   text check (motivo_rifiuto is null or motivo_rifiuto in
                     ('fuori_ambito','serve_specialista','serve_urgenza','dati_identificativi','ripetuta')),
  letta_il         timestamptz,
  -- riuso come domanda frequente anonima: consenso SEPARATO, spento di default e revocabile
  consenso_faq     boolean not null default false,
  consenso_faq_il  timestamptz,
  creata_il        timestamptz not null default now(),
  check ((stato = 'risposta') = (risposta is not null)),
  check ((stato = 'rifiutata') = (motivo_rifiuto is not null))
);
create index domanda_psicologo_account on domanda_psicologo (account_id, creata_il);
create index domanda_psicologo_coda on domanda_psicologo (creata_il) where stato in ('in_attesa','presa');

-- Limite di domande al mese per famiglia (DOMANDE_AL_MESE, di default 2). Solo un numero per mese: cancellare
-- una domanda non restituisce il posto. Una domanda rifiutata sì. Si cancella il mese dopo.
create table domanda_mese (
  account_id  uuid not null references account(id) on delete cascade,
  mese        date not null,
  numero      int not null default 0 check (numero >= 0),
  primary key (account_id, mese)
);

-- La domanda della Lista A entra nella coda dei moderatori come P0 (come il feedback, FB2).
alter table segnalazione add column domanda_id uuid references domanda_psicologo(id) on delete set null;
alter table allerta add column domanda_id uuid;
