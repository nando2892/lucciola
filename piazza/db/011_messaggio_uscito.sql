-- Regolamento §9.4 "Quando esce" (LUC-207): un messaggio trattenuto che il team pubblica genera un messaggio privato
-- all'autore ("Il tuo messaggio è uscito nella Piazza."). Nuovo modello "uscito"; nessuna riga cambia.
alter table messaggio_privato drop constraint messaggio_privato_modello_check;
alter table messaggio_privato add constraint messaggio_privato_modello_check check (modello in ('M1','M2','M3','M4',
  'sospensione','esclusione','esito_revisione','esito_segnalazione','rimozione','psicologo','nome','uscito'));
