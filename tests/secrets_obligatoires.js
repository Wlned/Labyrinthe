"use strict";
// Non-regression : dans le monde Secrets, chaque faux mur doit être
// OBLIGATOIRE — tant qu'on ne le traverse pas, la sortie reste inatteignable.
// Deux cas admis, tous deux vérifiés ici :
//  - niveau "strict"   : chaque faux mur est sur TOUS les chemins départ->sortie ;
//  - niveau "coupure"  : aucun faux mur unitaire ne peut être obligatoire
//    (aucune case couloir ne sépare le départ de la sortie), et l'ensemble des
//    faux murs forme une coupure : secrets fermés, la sortie est inatteignable.
// Lancement : node tests/secrets_obligatoires.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");
let echecs = 0;
function verifier(nom, condition, detail) {
  if (condition) { console.log("ok", nom); return; }
  echecs++;
  console.log("ECHEC", nom, detail || "");
}

const ctx = {
  console,
  performance: { now: () => 0 },
  localStorage: {
    data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
    removeItem(k) { delete this.data[k]; },
  },
  requestAnimationFrame: () => {},
  location: { href: "" },
};
vm.createContext(ctx);
for (const nom of ["constantes.js", "aleatoire.js", "generation.js", "niveaux.js",
                   "progres.js", "logique.js", "reglage.js", "mondes.js",
                   "monde-secrets.js"]) {
  vm.runInContext(fs.readFileSync(path.join(RACINE, "js", nom), "utf8"),
                  ctx, { filename: nom });
}
vm.runInContext("globalThis.__h = { xDeCle, yDeCle, cleCase, DIRECTIONS, COULOIR, MUR };", ctx);
const { xDeCle, yDeCle, cleCase, DIRECTIONS, COULOIR, MUR } = ctx.__h;

function atteignable(grille, depart, sortie, ouvertes) {
  const copie = grille.map((ligne) => ligne.slice());
  for (const [x, y] of (ouvertes || [])) copie[y][x] = COULOIR;
  const vus = new Set([cleCase(depart[0], depart[1])]);
  const file = [cleCase(depart[0], depart[1])];
  const sortieCle = cleCase(sortie[0], sortie[1]);
  let k = 0;
  while (k < file.length) {
    const courant = file[k++];
    if (courant === sortieCle) return true;
    const cx = xDeCle(courant), cy = yDeCle(courant);
    for (const [dx, dy] of DIRECTIONS) {
      const voisin = cleCase(cx + dx, cy + dy);
      if (!vus.has(voisin) && copie[cy + dy][cx + dx] === COULOIR) {
        vus.add(voisin);
        file.push(voisin);
      }
    }
  }
  return false;
}

// existe-t-il une case couloir dont le bouchement rend la sortie inatteignable ?
function uneCaseSepare(grille, depart, sortie) {
  const hauteur = grille.length, largeur = grille[0].length;
  for (let y = 2; y < hauteur - 2; y++) {
    for (let x = 2; x < largeur - 2; x++) {
      if (grille[y][x] !== COULOIR) continue;
      if (x === depart[0] && y === depart[1]) continue;
      if (x === sortie[0] && y === sortie[1]) continue;
      grille[y][x] = MUR;
      const coupe = !atteignable(grille, depart, sortie, []);
      grille[y][x] = COULOIR;
      if (coupe) return true;
    }
  }
  return false;
}

const NB_NIVEAUX_SECRETS = vm.runInContext("nbNiveaux()", ctx);
let totalSecrets = 0, totalNiveaux = 0;
for (let niveau = 1; niveau <= NB_NIVEAUX_SECRETS; niveau++) {
  for (const graine of [11, 4242]) {
    totalNiveaux++;
    const etat = vm.runInContext(`creerNiveau(${niveau}, ${graine})`, ctx);
    const depart = [etat.joueur.x, etat.joueur.y];
    const liste = [...etat.secrets].map((c) => [xDeCle(c), yDeCle(c)]);
    totalSecrets += liste.length;
    verifier(`n${niveau} g${graine} au moins un faux mur`, liste.length > 0,
             "(" + liste.length + " secrets)");
    verifier(`n${niveau} g${graine} sortie bloquee secrets fermes`,
             !atteignable(etat.grille, depart, etat.sortie, []));
    verifier(`n${niveau} g${graine} sortie atteinte secrets ouverts`,
             atteignable(etat.grille, depart, etat.sortie, liste));
    const surToutChemin = liste.filter((s) => {
      const autres = liste.filter((c) => c[0] !== s[0] || c[1] !== s[1]);
      return !atteignable(etat.grille, depart, etat.sortie, autres);
    });
    if (surToutChemin.length === liste.length) {
      verifier(`n${niveau} g${graine} strict : ${liste.length} faux murs sur tout chemin`, true);
    } else {
      // la recherche d'une case séparatrice se fait sur la grille ENTIÈREMENT
      // OUVERTE (les faux murs voisins, une fois ouverts, créent des
      // étranglements artificiels qui ne comptent pas)
      const grilleOuverte = etat.grille.map((ligne) => ligne.slice());
      for (const [x, y] of liste) grilleOuverte[y][x] = COULOIR;
      verifier(`n${niveau} g${graine} coupure legitime (aucune case ne separe)`,
               !uneCaseSepare(grilleOuverte, depart, etat.sortie),
               "(" + surToutChemin.length + "/" + liste.length + " sur tout chemin)");
    }
  }
}
console.log("total :", totalSecrets, "faux murs sur", totalNiveaux, "niveaux testés");
if (echecs) { console.log(echecs, "ECHEC(S)"); process.exit(1); }
console.log("SECRETS OBLIGATOIRES : TOUT EST BON");
