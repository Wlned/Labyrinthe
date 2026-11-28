"use strict";
// ----------------------------------------------------------------------
// MONDE 4 : CHASSE — des labyrinthes ouverts (peu de culs-de-sac) mais
// une meute : jusqu'à trois monstres qui te traquent. Ta mémoire des
// lieux est totale, ta vision plus large : course et stratégie.
// ----------------------------------------------------------------------
function chasseParametres(niveau) {
  const largeur = Math.min(25 + 2 * (niveau - 1), 43);
  const hauteur = Math.min(17 + 2 * (niveau - 1), 29);
  const delai = Math.max(420, 760 - 30 * (niveau - 1));
  return [largeur, hauteur, delai];
}

const MONDE = Object.assign({}, MONDE_PAR_DEFAUT, {
  id: "chasse",
  nom: "Chasse",
  sousTitre: "Des couloirs ouverts... et une meute sur ton dos",
  couleur: [150, 40, 50],
  nbNiveaux: 12,
  sections: [[1, "Chasse — meute naissante"], [5, "Chasse — meute affamée"],
             [9, "Chasse — meute féroce"]],
  parametres: chasseParametres,
  rayon: 8,
  memoire: null,
  tresse: 0.5,
  monstres: { nombre: (niveau) => (niveau <= 4 ? 1 : (niveau <= 8 ? 2 : 3)),
              delais: [640, 780] },
  seuilsEtoiles: [0.9, 2.0],
  aFavoris: false,
  aLibre: false,
  aCodes: false,
});
