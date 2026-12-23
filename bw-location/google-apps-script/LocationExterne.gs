/**
 * Onglet « Location Externe » de la feuille « Gestion flotte B&W ».
 * Le site envoie ici la liste des véhicules de particuliers validés.
 * À coller dans Extensions → Apps Script, puis à déployer en « Application Web »
 * (exécuter en tant que : moi / accès : tout le monde). Voir DEPLOIEMENT.md.
 *
 * - une ligne par véhicule, retrouvée grâce à sa référence ;
 * - les colonnes sont repérées par leur titre : tu peux en ajouter (notes…), elles ne sont jamais modifiées ;
 * - un véhicule supprimé du site garde sa ligne, avec le statut « Supprimé du site » ;
 * - si la propriété de script « JETON » existe, un envoi sans ce jeton est refusé (Paramètres du projet).
 *
 * @OnlyCurrentDoc
 */
var ONGLET = 'Location Externe';
var CLE = 'Référence';

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var envoi = JSON.parse(e.postData.contents);
    var jeton = PropertiesService.getScriptProperties().getProperty('JETON');
    if (jeton && envoi.token !== jeton) throw new Error('jeton refusé');
    var rows = envoi.rows;
    if (!Array.isArray(rows) || rows.length > 1000) throw new Error('liste invalide');
    ecrire(rows);
    return reponse({ ok: true });
  } catch (err) {
    return reponse({ ok: false, error: String(err && err.message) });
  } finally {
    lock.releaseLock();
  }
}

function ecrire(rows) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ONGLET);
  if (!sheet) throw new Error('onglet « ' + ONGLET + ' » introuvable');

  // Ligne des titres : celle dont la colonne A contient « Référence »
  var data = sheet.getDataRange().getValues();
  var h = -1;
  for (var i = 0; i < data.length && h < 0; i++) if (data[i][0] === CLE) h = i;
  if (h < 0) throw new Error('titre « ' + CLE + ' » introuvable en colonne A');
  var titres = data[h];

  var lignes = {};
  var derniere = h;
  for (var r = h + 1; r < data.length; r++) {
    if (!data[r][0]) continue;
    lignes[data[r][0]] = r + 1;
    derniere = r;
  }

  var vus = {};
  rows.forEach(function (row) {
    var ligne = lignes[row[CLE]];
    if (!ligne) {
      derniere++;
      ligne = derniere + 1;
      if (ligne > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());
    }
    vus[row[CLE]] = true;
    titres.forEach(function (titre, c) {
      if (titre && Object.prototype.hasOwnProperty.call(row, titre)) poser(sheet.getRange(ligne, c + 1), row[titre]);
    });
  });

  var statut = titres.indexOf('Statut');
  Object.keys(lignes).forEach(function (ref) {
    if (!vus[ref] && statut >= 0) poser(sheet.getRange(lignes[ref], statut + 1), 'Supprimé du site');
  });
}

// Un texte est toujours écrit comme du texte : jamais comme une formule, une date ou un nombre
function poser(cellule, valeur) {
  if (typeof valeur === 'number') cellule.setNumberFormat('#,##0').setValue(valeur);
  else cellule.setNumberFormat('@').setRichTextValue(SpreadsheetApp.newRichTextValue().setText(String(valeur)).build());
}

function reponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
