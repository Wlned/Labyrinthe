"use strict";
// ----------------------------------------------------------------------
// MONDE 4 : CHASSE — des labyrinthes ouverts (peu de culs-de-sac) mais
// une meute : jusqu'à trois monstres qui te traquent. Ta mémoire des
// lieux est totale, ta vision plus large : course et stratégie.
// ----------------------------------------------------------------------
function chasseParametres(niveau) {
  const largeur = Math.min(25 + 2 * (niveau - 1), 47);
  const hauteur = Math.min(17 + 2 * (niveau - 1), 31);
  const delai = Math.max(360, 760 - 18 * (niveau - 1));
  return [largeur, hauteur, delai];
}

const MONDE = Object.assign({}, MONDE_PAR_DEFAUT, {
  id: "chasse",
  nom: "Chasse",
  sousTitre: "Des couloirs ouverts... et une meute sur ton dos",
  couleur: [150, 40, 50],
  nbNiveaux: 24,
  sections: [[1, "Chasse — meute naissante"], [9, "Chasse — meute affamée"],
             [17, "Chasse — meute féroce"]],
  parametres: chasseParametres,
  rayon: 8,
  memoire: null,
  tresse: 0.5,
  monstres: { nombre: (niveau) => (niveau <= 6 ? 1 : (niveau <= 12 ? 2 : (niveau <= 18 ? 3 : 4))),
              delais: [640, 780, 900, 1000] },
  seuilsEtoiles: [0.9, 2.0],
  aFavoris: false,
  aLibre: false,
  aCodes: false,
});
