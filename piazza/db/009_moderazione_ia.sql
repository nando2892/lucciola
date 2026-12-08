-- Moderazione IA prima della pubblicazione (LUC-196, decisione D3 b del Titolare dell'8 dicembre).
-- Nessun testo dei messaggi in più: solo codici.

-- Messaggi trattenuti dall'IA: origine 'ia' e il motivo (codice fisso). I P0 della Lista A restano origine 'lista_a'.
-- richiesta_persona = l'IA lo aveva bloccato e il genitore ha premuto "Chiedi a una persona" (regolamento §9.3).
alter table segnalazione drop constraint segnalazione_origine_check;
alter table segnalazione add constraint segnalazione_origine_check
  check (origine in ('genitore','lista_a','lista_b','privacy','nuovo_account','modifica','protetta','richiesta_chiusura','ia'));
alter table segnalazione add column motivo_ia text
  check (motivo_ia in ('rischio','caso_delicato','dubbio','ia_non_disponibile','richiesta_persona'));

-- Allerta al reperibile per un P0 trovato dall'IA (senza parole della Lista A).
alter table allerta drop constraint allerta_tipo_check;
alter table allerta add constraint allerta_tipo_check check (tipo in ('lista_a','motivo_5','p0_30','p0_60','prova','ia_p0'));

-- Registro delle decisioni dell'IA: blocchi (il messaggio non si salva) e messaggi trattenuti.
-- adattatore = quale IA ha deciso ('finta', poi il fornitore scelto). Mai il testo.
alter table registro drop constraint registro_azione_check;
alter table registro add constraint registro_azione_check check (azione in ('nascondi','ripristina','approva','modifica',
  'messaggio_privato','sospendi','escludi','riattiva','nascondi_automatico','chiudi_segnalazione','revisione',
  'nascondi_tutti','chiudi_discussione','riapri_discussione','fissa','sgancia','passa_psicologo','richiesta_chiusura',
  'p0_non_preso','modalita_normale','modalita_protetta','modalita_sola_lettura','solo_invito','aperta_a_tutti',
  'invito','liste_filtro','cambia_nome','ritrovo','ritrovo_aperto','ritrovo_chiuso','ia_blocca','ia_trattieni'));
alter table registro add column adattatore text check (adattatore is null or length(adattatore) <= 40);
