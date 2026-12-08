-- Lo specialista firma con nome, professione e Albo (docs/bozze-ia-specialista.md §1.2 e §3.2, LUC-204): senza Albo
-- niente risposte e niente approvazioni (bozze.js, domande.js) e niente account nuovi (scripts/staff.js).
-- L'account di prova di npm run seed (solo in locale) riceve un Albo finto, come fa ora lo script.
update account set albo = 'Albo di prova n. 0'
  where ruolo = 'specialista' and albo is null and email = 'specialista@prova.localhost';
-- "not valid": un account specialista già creato senza Albo non blocca la migrazione. Vale per ogni account nuovo e per
-- ogni modifica; quello vecchio si sistema con npm run staff -- … --albo "Albo <regione> n. <numero>".
alter table account add constraint account_specialista_albo check (ruolo <> 'specialista' or albo is not null) not valid;
-- Se non ci sono account vecchi senza Albo, il vincolo vale per tutte le righe.
do $$
begin
  if not exists (select 1 from account where ruolo = 'specialista' and albo is null) then
    alter table account validate constraint account_specialista_albo;
  end if;
end $$;
