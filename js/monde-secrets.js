"use strict";
// ----------------------------------------------------------------------
// MONDE 3 : SECRETS — des faux murs fissurés barrent la seule route vers
// la sortie : impossible de finir le niveau sans les traverser. Il n'y a
// qu'un monstre, mais chaque passage ouvert te rapproche de l'issue... et
// le laisse passer aussi.
// ----------------------------------------------------------------------
function secretsParametres(niveau) {
  const largeur = Math.min(21 + 2 * (niveau - 1), 45);
  const hauteur = Math.min(15 + 2 * (niveau - 1), 29);
  const delai = Math.max(420, 900 - 20 * (niveau - 1));
  return [largeur, hauteur, delai];
}

const MONDE = Object.assign({}, MONDE_PAR_DEFAUT, {
  id: "secrets",
  nom: "Secrets",
  sousTitre: "Fonce dans les murs fissurés : ils barrent la seule sortie !",
  couleur: [90, 110, 180],
  nbNiveaux: 24,
  sections: [[1, "Secrets — premiers faux murs"], [9, "Secrets — murailles traitres"],
             [17, "Secrets — la muraille ultime"]],
  parametres: secretsParametres,
  secrets: (niveau) => Math.min(4 + niveau, 20),
  monstres: { nombre: (niveau) => (niveau >= 20 ? 2 : 1), delais: [500, 640] },
  seuilsEtoiles: [0.6, 1.3],
  aFavoris: false,
  aLibre: false,
  aCodes: false,
});
