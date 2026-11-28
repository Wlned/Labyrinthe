"use strict";
// 8) ÉCRAN DE RÉGLAGE DU MODE LIBRE
// ----------------------------------------------------------------------
// Les 4 curseurs : (clé du réglage, titre, minimum, maximum, nombre de crans ou null, aide)
const CURSEURS_REGLAGE = [
  ["taille", "Taille du labyrinthe", 0.0, 1.0, null,
   "de 21 x 15 cases (niveau 1) à 393 x 243 cases (environ 3 fois le niveau 24)"],
  ["monstre", "Monstre", 0, DELAIS_LIBRES.length - 1, DELAIS_LIBRES.length,
   "de « aucun monstre » à « très rapide »"],
  ["vision", "Portée de vue", VISION_LIBRE_MIN, VISION_LIBRE_MAX,
   VISION_LIBRE_MAX - VISION_LIBRE_MIN + 1,
   "jusqu'où tu vois le long d'un couloir, de 2 à 20 cases"],
  ["memoire", "Mémoire du labyrinthe", 0, MEMOIRES_LIBRES.length - 1, MEMOIRES_LIBRES.length,
   "de « aucun souvenir » (vision normale) à « tout est enregistré »"],
];

function texteReglage(cle, reglages) {
  if (cle === "taille") {
    const [largeur, hauteur] = tailleLibre(reglages.taille);
    return largeur + " x " + hauteur + " cases";
  }
  if (cle === "monstre") {
    const delai = DELAIS_LIBRES[reglages.monstre];
    if (delai === null) return "aucun monstre";
    return descriptionMonstre(delai).replace("monstre ", "") + " (1 pas toutes les " + delai + " ms)";
  }
  if (cle === "vision") return reglages.vision + " cases";
  const memoire = MEMOIRES_LIBRES[reglages.memoire];
  if (memoire === 0) return "aucun souvenir (vision normale)";
  if (memoire === null) return "tout est enregistré";
  return memoire + " cases mémorisées en plus de la vue";
}

function zonesReglage() {
  const milieu = LARGEUR_FENETRE / 2;
  const curseurs = [];
  for (let i = 0; i < CURSEURS_REGLAGE.length; i++) curseurs.push([140, 140 + i * 96 + 30, 700, 30]);
  return { curseurs: curseurs, retour: [140, 568, 190, 42],
           defaut: [milieu - 115, 568, 230, 42],
           jouer: [LARGEUR_FENETRE - 140 - 230, 568, 230, 42] };
}

function valeurReglage(reglages, cle) {
  return reglages[cle];
}
function definirReglage(reglages, cle, valeur) {
  for (const entree of CURSEURS_REGLAGE) {
    if (entree[0] === cle) {
      valeur = Math.max(entree[2], Math.min(entree[3], valeur));
      reglages[cle] = entree[4] === null ? valeur : Math.round(valeur);
    }
  }
}
function curseurDuReglage(indice, reglages) {
  const entree = CURSEURS_REGLAGE[indice];
  return creerCurseur(zonesReglage().curseurs[indice], entree[2], entree[3],
                      valeurReglage(reglages, entree[0]));
}
function appliquerPositionReglage(reglages, indice, x) {
  const curseur = curseurDuReglage(indice, reglages);
  definirReglage(reglages, CURSEURS_REGLAGE[indice][0], valeurDuCurseurEn(curseur, x));
}
function modifierReglage(reglages, indice, sens) {
  const cle = CURSEURS_REGLAGE[indice][0];
  const pas = CURSEURS_REGLAGE[indice][4] === null ? 0.02 : 1;
  definirReglage(reglages, cle, valeurReglage(reglages, cle) + sens * pas);
}

function dessinerReglage(reglages, focus) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("MODE LIBRE", milieu, 62, POLICES.titre, BLANC, true, true);

  const zones = zonesReglage();
  for (let i = 0; i < CURSEURS_REGLAGE.length; i++) {
    const [cle, nom, minimum, maximum, crans, aide] = CURSEURS_REGLAGE[i];
    const y = 140 + i * 96;
    if (i === focus) {
      rectPlein(contexteEcran, 118, y - 12, 744, 96, [28, 32, 54], 10);
      rectContour(contexteEcran, 118, y - 12, 744, 96, [84, 112, 196], 2, 10);
    }
    dessinerTexte(nom, 140, y, POLICES.moyenne, BLANC);
    const valeur = texteReglage(cle, reglages);
    dessinerTexte(valeur, 840 - largeurTexte(valeur, POLICES.normale), y + 6, POLICES.normale, BLANC);
    dessinerCurseur(curseurDuReglage(i, reglages), crans);
    dessinerTexte(aide, 140, y + 62, POLICES.petite, GRIS_CLAIR);
  }

  const boutons = [["retour", "Retour", [52, 52, 66], [110, 110, 128], POLICES.normale],
                   ["defaut", "Valeurs par défaut", [52, 52, 66], [110, 110, 128], POLICES.normale],
                   ["jouer", "Jouer", [40, 120, 70], [90, 210, 130], POLICES.moyenne]];
  for (const [cle, nom, fond, bord, police] of boutons) {
    const zone = zones[cle];
    rectPlein(contexteEcran, zone[0], zone[1], zone[2], zone[3], fond, 10);
    rectContour(contexteEcran, zone[0], zone[1], zone[2], zone[3], bord, 2, 10);
    dessinerTexte(nom, zone[0] + zone[2] / 2, zone[1] + zone[3] / 2, police, BLANC, true, true);
  }

  dessinerTexte("Haut / Bas : choisir un réglage   |   Gauche / Droite : modifier   |   Entrée : jouer"
              + "   |   D : valeurs par défaut   |   M : retour", milieu, 636,
                POLICES.petite, GRIS_CLAIR, true, true);
}

// ----------------------------------------------------------------------
