"use strict";
// ----------------------------------------------------------------------
// MONDE 2 : TRÉSORS — chaque niveau cache des pièces d'or : ramasse-les
// toutes pour déverrouiller la sortie. Le monstre arrive à partir du
// niveau 5, et un deuxième rôde à partir du niveau 8.
// ----------------------------------------------------------------------
function tresorsParametres(niveau) {
  const largeur = Math.min(19 + 2 * (niveau - 1), 39);
  const hauteur = Math.min(13 + 2 * (niveau - 1), 25);
  let delai = null;
  if (niveau >= 5) delai = Math.max(500, 820 - 30 * (niveau - 5));
  return [largeur, hauteur, delai];
}

const MONDE = Object.assign({}, MONDE_PAR_DEFAUT, {
  id: "tresors",
  nom: "Trésors",
  sousTitre: "Ramasse toutes les pièces pour ouvrir la sortie",
  couleur: [190, 150, 30],
  nbNiveaux: 12,
  sections: [[1, "Trésors — premières salles"], [7, "Trésors — salles profondes"]],
  parametres: tresorsParametres,
  pieces: (niveau) => 3 + Math.ceil(niveau / 2),
  monstres: { nombre: (niveau) => (niveau >= 8 ? 2 : (niveau >= 5 ? 1 : 0)), delais: [800] },
  seuilsEtoiles: [0.7, 1.5],
  aFavoris: false,
  aLibre: false,
  aCodes: false,
});
