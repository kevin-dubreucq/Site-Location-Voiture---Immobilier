/**
 * Onglets « Location Externe » et « Comptabilité » de la feuille « Gestion flotte B&W ».
 * Le site envoie ici la liste des véhicules de particuliers validés et le PDF de comptabilité de chaque semaine.
 * À coller dans Extensions → Apps Script, puis à déployer en « Application Web »
 * (exécuter en tant que : moi / accès : tout le monde). Voir DEPLOIEMENT.md.
 *
 * - une ligne par véhicule, retrouvée grâce à sa référence ;
 * - les colonnes sont repérées par leur titre : tu peux en ajouter (notes…), elles ne sont jamais modifiées ;
 * - un véhicule supprimé du site garde sa ligne, avec le statut « Supprimé du site » ;
 * - les PDF vont dans un dossier Drive privé, « Comptabilité B&W » : l'onglet « Comptabilité » ne contient que leurs liens ;
 * - si la propriété de script « JETON » existe, un envoi sans ce jeton est refusé (Paramètres du projet).
 *
 * @OnlyCurrentDoc
 */
var ONGLET = 'Location Externe';
var CLE = 'Référence';
var ONGLET_COMPTA = 'Comptabilité';
var DOSSIER_COMPTA = 'Comptabilité B&W';

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var envoi = JSON.parse(e.postData.contents);
    var jeton = PropertiesService.getScriptProperties().getProperty('JETON');
    if (jeton && envoi.token !== jeton) throw new Error('jeton refusé');
    if (envoi.compta) {
      rangerCompta(envoi.compta);
      return reponse({ ok: true });
    }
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

// Un PDF par semaine. Renvoyé après une modification, il remplace le précédent (mis à la corbeille).
function rangerCompta(compta) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(compta.start) || typeof compta.pdf !== 'string' || compta.pdf.length > 10000000) {
    throw new Error('PDF de comptabilité invalide');
  }
  var dossier = dossierCompta();
  var nom = 'Comptabilité ' + compta.start + '.pdf';
  var anciens = dossier.getFilesByName(nom);
  var fichier = dossier.createFile(Utilities.newBlob(Utilities.base64Decode(compta.pdf), 'application/pdf', nom));
  while (anciens.hasNext()) {
    var ancien = anciens.next();
    if (ancien.getId() !== fichier.getId()) ancien.setTrashed(true);
  }

  var classeur = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = classeur.getSheetByName(ONGLET_COMPTA);
  if (!sheet) {
    sheet = classeur.insertSheet(ONGLET_COMPTA, classeur.getNumSheets());
    sheet.getRange(1, 1, 1, 3).setValues([['Semaine', 'PDF', 'Mis à jour le']]).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidths(1, 3, 220);
  }
  var semaine = String(compta.name);
  var ligne = sheet.getLastRow() + 1;
  var semaines = sheet.getRange(1, 1, Math.max(1, sheet.getLastRow()), 1).getValues();
  for (var i = 1; i < semaines.length; i++) if (semaines[i][0] === semaine) ligne = i + 1;
  if (ligne > sheet.getMaxRows()) sheet.insertRowAfter(sheet.getMaxRows());
  poser(sheet.getRange(ligne, 1), semaine);
  sheet.getRange(ligne, 2).setRichTextValue(SpreadsheetApp.newRichTextValue().setText('Ouvrir le PDF').setLinkUrl(fichier.getUrl()).build());
  poser(sheet.getRange(ligne, 3), Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM/yyyy à HH:mm'));
}

// Retrouvé par son identifiant : le dossier peut être renommé, déplacé ou partagé sans rien casser
function dossierCompta() {
  var proprietes = PropertiesService.getScriptProperties();
  var id = proprietes.getProperty('DOSSIER_COMPTA');
  if (id) {
    try {
      var connu = DriveApp.getFolderById(id);
      if (!connu.isTrashed()) return connu;
    } catch (err) {
      // dossier supprimé : on en crée un autre
    }
  }
  var dossier = DriveApp.createFolder(DOSSIER_COMPTA);
  proprietes.setProperty('DOSSIER_COMPTA', dossier.getId());
  return dossier;
}

// À lancer une fois à la main (bouton « Exécuter ») : Google demande l'accès à Drive et le dossier est créé
function autoriser() {
  Logger.log('Dossier prêt : ' + dossierCompta().getUrl());
}

// Un texte est toujours écrit comme du texte : jamais comme une formule, une date ou un nombre
function poser(cellule, valeur) {
  if (typeof valeur === 'number') cellule.setNumberFormat('#,##0').setValue(valeur);
  else cellule.setNumberFormat('@').setRichTextValue(SpreadsheetApp.newRichTextValue().setText(String(valeur)).build());
}

function reponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
