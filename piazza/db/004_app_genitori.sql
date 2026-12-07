-- App genitori · schema v1.2 (LUC-119). docs/roadmap-v1.md §0.1, §6.4 PR2, §7.3; docs/app-genitori-community.md §2-§5.
-- Ogni colonna nuova ha la sua riga in piazza/README.md §4 e in docs/piazza-backend.md §3.
-- Ancora nessun campo sul bambino. Il riepilogo del bambino NON si salva: passano solo pacchetti cifrati.

-- Accesso dall'app installata (AG1): su iPhone la PWA non condivide i cookie con Safari, quindi l'email porta anche
-- un codice di 6 cifre (solo l'hash), valido quanto il link (20 minuti), una volta sola, al massimo 5 tentativi sbagliati.
alter table link_accesso add column codice_hash text;
alter table link_accesso add column tentativi int not null default 0;

-- §0.1 Passaggio cifrato del riepilogo. Nessun account del bambino e nessun legame con l'account della Piazza:
-- il server non sa di chi è un abbinamento. Nessuna ora: solo date (§0.1 "Altre regole").
-- "invio" = app del bambino, "ricezione" = app genitori. Le chiavi sono pubbliche (P-256, 65 byte in base64url):
-- con quelle il server non può ricavare la chiave dei pacchetti.
create table legame (
  pid                    text primary key check (pid ~ '^[A-Za-z0-9_-]{22}$'),
  chiave_invio           text not null check (length(chiave_invio) = 87),
  token_invio_hash       text not null unique,
  -- codice breve di riserva (G4): solo l'hash calcolato dall'app (hashCodice di js/legame.js), mai il codice
  codice_hash            text check (codice_hash is null or length(codice_hash) = 43),
  chiave_ricezione       text check (chiave_ricezione is null or length(chiave_ricezione) = 87),
  prova                  text check (prova is null or length(prova) = 43),
  token_ricezione_hash   text unique,
  -- 10 minuti per abbinarsi; dopo l'abbinamento si toglie (pulizia): poi resta solo la data dell'ultimo uso
  scade_il               timestamptz,
  ultimo_uso             date not null default current_date
);
create unique index legame_codice_attivo on legame (codice_hash) where codice_hash is not null;

-- Pacchetti cifrati in attesa: tutti uguali, iv (12 byte) + 1 KB cifrato (base64url, 1382 caratteri). Solo la data di arrivo, mai l'ora.
-- Si cancellano appena il genitore conferma di averli salvati, e comunque dopo 14 giorni.
create table pacchetto (
  id        uuid primary key,
  pid       text not null references legame(pid) on delete cascade,
  contenuto text not null check (length(contenuto) = 1382),
  arrivato  date not null default current_date
);
create index pacchetto_pid on pacchetto (pid, arrivato);

-- §2.1 Feedback dei genitori: categoria, valutazione, testo facoltativo, data, "posso ricontattarti",
-- versione e sistema (niente altro sul dispositivo). Collegato all'account: lo vede solo il Community Manager. 12 mesi.
create table feedback (
  id           uuid primary key,
  account_id   uuid not null references account(id) on delete cascade,
  categoria    text not null check (categoria in ('giochi','strumenti','lu','app_genitori','piazza','altro')),
  valutazione  text not null check (valutazione in ('mi_piace','migliorare','non_funziona')),
  testo        text check (testo is null or length(testo) between 1 and 500),
  ricontatto   boolean not null default false,
  versione     text check (versione is null or versione ~ '^[0-9][0-9.]{0,11}$'),
  sistema      text check (sistema is null or sistema in ('android','ios','desktop','altro')),
  -- esito del filtro: un feedback della Lista A o B va alla coda dei moderatori, non al team prodotto (FB9)
  contenuto_forte boolean not null default false,
  caso_delicato   boolean not null default false,
  creato_il    timestamptz not null default now()
);
create index feedback_account on feedback (account_id, creato_il);

-- Il feedback P0 e D entra nella stessa coda dei messaggi della Piazza (FB2, FB9).
alter table segnalazione add column feedback_id uuid references feedback(id) on delete set null;
alter table allerta add column feedback_id uuid;

-- §2.2 Pareri dei bambini sui giochi: solo conteggi per settimana, attività, fascia (6-8, 9-11), domanda e risposta.
-- Nessun identificativo, nessun account, nessun IP, nessuna ora (FB6). Si sommano, non si salvano gli invii.
create table parere (
  settimana  date not null,
  attivita   text not null check (attivita ~ '^(game|tool):[a-z]{2,12}$'),
  fascia     text not null check (fascia in ('6-8','9-11')),
  domanda    text not null check (domanda in ('piaciuto','facile')),
  risposta   text not null check (risposta in ('si','cosi','no','facile','vabene','difficile')),
  numero     int not null check (numero >= 0),
  primary key (settimana, attivita, fascia, domanda, risposta)
);

-- §7.2 punto 8, §4.2, §3.6: preferenze del genitore. Tutto spento di default.
-- regione_notizie e citta_notizie sono separate dalla regione della Piazza e non compaiono mai agli altri genitori (NL2).
create table preferenza (
  account_id       uuid primary key references account(id) on delete cascade,
  regione_notizie  text,
  citta_notizie    text,
  canale_app       boolean not null default false,
  canale_email     boolean not null default false,
  canale_push      boolean not null default false,
  temi             text[] not null default '{}',
  notizie          boolean not null default false,
  -- link "non mandarmi più email" nell'ultima email settimanale: solo l'hash
  disattiva_hash   text unique,
  cambiata_il      timestamptz not null default now()
);

-- Web push (R-16: spente finché il legale non dà parere positivo). Indirizzo tecnico del browser e sue chiavi.
create table iscrizione_push (
  id          uuid primary key,
  account_id  uuid not null references account(id) on delete cascade,
  endpoint    text not null unique check (length(endpoint) <= 1000),
  p256dh      text not null check (length(p256dh) <= 200),
  auth        text not null check (length(auth) <= 100),
  creata_il   date not null default current_date
);

-- Limiti comuni delle notifiche (al massimo 1 al giorno e 3 a settimana, da tutte le funzioni): solo la data. 14 giorni.
create table invio_notifica (
  account_id  uuid not null references account(id) on delete cascade,
  canale      text not null check (canale in ('email','push')),
  giorno      date not null default current_date
);
create index invio_notifica_account on invio_notifica (account_id, giorno);

-- §6.4 PR2: candidature dei professionisti. Al massimo 6 campi, mai dati di pazienti.
-- Verifica manuale con lista di controllo (PR3): Albo, identità, accordo firmato.
create table candidatura (
  id                    uuid primary key,
  nome                  text not null check (length(nome) between 2 and 80),
  professione           text not null check (professione ~ '^[a-z_]{3,30}$'),
  albo                  text not null check (length(albo) between 3 and 120),
  regione               text not null,
  email                 text not null check (email = lower(email) and length(email) <= 254),
  messaggio             text check (messaggio is null or length(messaggio) between 1 and 1000),
  informativa_versione  text not null,
  ricevuta_il           timestamptz not null default now(),
  stato                 text not null default 'nuova' check (stato in ('nuova','in_verifica','accettata','respinta','ritirata')),
  verifica_albo         boolean not null default false,
  verifica_identita     boolean not null default false,
  accordo_firmato       boolean not null default false,
  chiusa_il             timestamptz
);

-- §1.3 Ritrovo: una discussione normale del Team Lucciola che si apre e si chiude da sola all'orario previsto (CO7).
create table ritrovo (
  id              uuid primary key,
  discussione_id  uuid not null unique references messaggio(id) on delete cascade,
  inizio          timestamptz not null,
  fine            timestamptz not null check (fine > inizio),
  creato_da       uuid references account(id) on delete set null,
  aperto_il       timestamptz,
  chiuso_il       timestamptz
);

alter table registro drop constraint registro_azione_check;
alter table registro add constraint registro_azione_check check (azione in ('nascondi','ripristina','approva','modifica',
  'messaggio_privato','sospendi','escludi','riattiva','nascondi_automatico','chiudi_segnalazione','revisione',
  'nascondi_tutti','chiudi_discussione','riapri_discussione','fissa','sgancia','passa_psicologo','richiesta_chiusura',
  'p0_non_preso','modalita_normale','modalita_protetta','modalita_sola_lettura','solo_invito','aperta_a_tutti',
  'invito','liste_filtro','cambia_nome','ritrovo','ritrovo_aperto','ritrovo_chiuso'));

alter table log_tecnico drop constraint log_tecnico_evento_check;
alter table log_tecnico add constraint log_tecnico_evento_check
  check (evento in ('iscrizione','accesso','conferma_link','secondo_fattore','colloquio','candidatura','feedback'));
