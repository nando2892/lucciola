#!/bin/sh
# Copia il sito nella cartella web/ pubblicata da GitHub Pages (.github/workflows/build.yml).
# Unica differenza: nel sito pubblicato l'app sta in app/ invece che in app.html.
set -e
cd "$(dirname "$0")/.."
node tools/testi.mjs controlla
# stile condiviso dalle due aree (LUC-120): css/sito.css si rigenera dal blocco <style> di index.html
node tools/stile-sito.mjs
sed 's#href="app\.html#href="app/#g' index.html > web/index.html
sed 's#href="app\.html#href="app/#g' professionisti.html > web/professionisti.html
cp regolamento.html privacy.html web/
mkdir -p web/moderazione
cp moderazione/index.html web/moderazione/
mkdir -p web/specialista web/psicologo
cp specialista/index.html web/specialista/
# vecchio indirizzo (LUC-197): rimanda a specialista/
cp psicologo/index.html web/psicologo/
mkdir -p web/js web/testi web/dati web/css
cp js/*.js web/js/
cp css/*.css web/css/
cp testi/*.json web/testi/
# dati/ con le sottocartelle: guide e notizie sono gli stessi file dell'app genitori (F4)
cp -R dati/. web/dati/
echo "web/ allineata"
