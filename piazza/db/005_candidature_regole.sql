-- §6.4 PR5: le regole di §6.3 si accettano nella candidatura. Si salva quale versione è stata accettata,
-- come per l'informativa (il modulo del sito manda versione.regole.professionisti).
alter table candidatura add column regole_versione text;
