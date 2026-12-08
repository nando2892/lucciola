-- Domande allo psicologo: risposta entro 3 giorni (decisione del Titolare, 8 dic; LUC-183).
-- scade_il = creata_il + ORE_RISPOSTA_DOMANDE (72), oppure + ORE_RISPOSTA_DELICATE (24) per la Lista B. Si fissa all'invio:
-- cambiare la configurazione vale per le domande nuove. Nessuna scadenza per la Lista A (via P0 dei moderatori).
-- in_ritardo_il: quando la domanda è passata in ritardo (scadenza superata senza risposta). Da quel momento non conta
-- nel limite del mese; lo psicologo può comunque rispondere.
alter table domanda_psicologo add column scade_il timestamptz;
alter table domanda_psicologo add column in_ritardo_il timestamptz;
-- Domande già ricevute: stessi valori di default della configurazione.
update domanda_psicologo set scade_il = creata_il + case when caso_delicato then interval '24 hours' else interval '72 hours' end
 where stato <> 'urgente';
drop index domanda_psicologo_coda;
create index domanda_psicologo_coda on domanda_psicologo (scade_il) where stato in ('in_attesa','presa');
