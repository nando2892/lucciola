-- Domande allo psicologo: promemoria e passaggio al sostituto (LUC-181).
-- promemoria_il: email di promemoria agli psicologi partita (ORE_PROMEMORIA, 48 ore dall'invio).
-- sostituto_il: domanda passata anche al sostituto, con avviso al responsabile della moderazione (ORE_SOSTITUTO, 60 ore).
-- Si scrivono solo dopo che l'email è partita: se l'invio non riesce, il controllo successivo ci riprova.
alter table domanda_psicologo add column promemoria_il timestamptz;
alter table domanda_psicologo add column sostituto_il timestamptz;
