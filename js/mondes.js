"use strict";
// ----------------------------------------------------------------------
// 8 bis) REGISTRE DES MONDES
// Chaque page de jeu (labyrinthe.html, tresors.html, ...) charge ce fichier
// puis un fichier js/monde-<id>.js qui definit la variable globale MONDE.
// Un monde qui garde les valeurs par defaut herite du comportement classique,
// donc de la compatibilite exacte avec laby4.py (memes grilles, memes codes).
// ----------------------------------------------------------------------
const MONDE_PAR_DEFAUT = {
  id: "classique",
  nbNiveaux: NB_NIVEAUX,
  sections: null,        // null => SECTIONS_MENU (faciles / classiques / extremes)
  parametres: null,      // null => parametresNiveauClassique(niveau) -> [largeur, hauteur, delai]
  rayon: RAYON_VISION,   // nombre ou fonction(niveau)
  memoire: undefined,    // undefined => regle classique ; null => infinie ; 0 => aucune
  grand: null,           // null => regle classique ; booleen ou fonction(niveau)
  tresse: null,          // null ou force 0..1 (bouche les culs-de-sac)
  pieces: null,          // null ou fonction(niveau) -> nombre de pieces a ramasser
  secrets: null,         // null ou fonction(niveau) -> nombre de faux murs
  monstres: null,        // null ou { nombre, delais } : monstres supplementaires
  seuilsEtoiles: null,   // null => seuils classiques ; sinon [secondesParCase3, secondesParCase2]
  sortieVerrouillee: false,
  aFavoris: true,
  aLibre: true,
  aCodes: true,
};

function nbNiveaux() {
  return MONDE.nbNiveaux || NB_NIVEAUX;
}
function sectionsDuMonde() {
  return MONDE.sections || SECTIONS_MENU;
}
function rayonDuMonde(niveau) {
  return typeof MONDE.rayon === "function" ? MONDE.rayon(niveau) : (MONDE.rayon || RAYON_VISION);
}
function estMondeClassique() {
  return !MONDE.id || MONDE.id === "classique";
}

// L'espace de sauvegarde du monde courant : racine pour le classique
// (compatibilite pygbag), progression.mondes[id] pour les autres.
function espaceMonde(progression) {
  if (estMondeClassique()) {
    return { termines: progression.termines, records: progression.records, racine: true };
  }
  if (!progression.mondes) progression.mondes = {};
  if (!progression.mondes[MONDE.id]) {
    progression.mondes[MONDE.id] = { termines: new Set(), records: {} };
  }
  return progression.mondes[MONDE.id];
}
function terminesDuMonde() {
  if (!progression) return new Set();
  return espaceMonde(progression).termines;
}
function recordsDuMonde() {
  if (!progression) return {};
  return espaceMonde(progression).records;
}
