"use strict";
// ----------------------------------------------------------------------
// MONDE 3 : SECRETS — certains murs sont des faux : passe au travers
// pour ouvrir des raccourcis. Il n'y a qu'un monstre, mais les faux
// murs transforment le labyrinthe sous tes yeux.
// ----------------------------------------------------------------------
function secretsParametres(niveau) {
  const largeur = Math.min(21 + 2 * (niveau - 1), 39);
  const hauteur = Math.min(15 + 2 * (niveau - 1), 25);
  const delai = Math.max(550, 900 - 30 * (niveau - 1));
  return [largeur, hauteur, delai];
}

const MONDE = Object.assign({}, MONDE_PAR_DEFAUT, {
  id: "secrets",
  nom: "Secrets",
  sousTitre: "Certains murs sont des faux : passe au travers !",
  couleur: [90, 110, 180],
  nbNiveaux: 12,
  sections: [[1, "Secrets — premiers faux murs"], [7, "Secrets — murailles traitres"]],
  parametres: secretsParametres,
  secrets: (niveau) => 4 + niveau,
  seuilsEtoiles: [0.6, 1.3],
  aFavoris: false,
  aLibre: false,
  aCodes: false,
});
