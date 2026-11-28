"use strict";
// Non-regression : le noyau JS doit reproduire exactement laby4.py
// (génération, codes, distances, chemins, vision, déplacement du monstre,
// parties simulées complètes). Lancement : node tests/egalite_laby4.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { spawnSync } = require("child_process");

const RACINE = path.join(__dirname, "..");
let echecs = 0;
function comparer(nom, jsVal, pyVal) {
  const a = JSON.stringify(jsVal), b = JSON.stringify(pyVal);
  if (a !== b) { echecs++; console.log("ECHEC", nom, "\n  JS :", a, "\n  PY :", b); }
  else console.log("ok", nom);
}

// ---- exécution du module Python via un sous-processus --------------------
function python(cmd, demande) {
  const r = spawnSync("python3", [path.join(__dirname, "harnais_laby4.py"), cmd],
                      { input: JSON.stringify(demande), encoding: "utf8", maxBuffer: 1 << 28,
                        env: Object.assign({}, process.env, { PYGAME_HIDE_SUPPORT_PROMPT: "1" }) });
  if (r.status !== 0) throw new Error("python " + cmd + " : " + r.stderr);
  return JSON.parse(r.stdout.trim());
}

// ---- chargement du noyau JS dans un bac à sable ---------------------------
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
                   "monde-classique.js"]) {
  const code = fs.readFileSync(path.join(RACINE, "js", nom), "utf8");
  vm.runInContext(code, ctx, { filename: nom });
}

// ---- 1) génération et codes ----------------------------------------------
for (const [graine, grand] of [[1234, false], [777, true]]) {
  const grilleJs = vm.runInContext(
    `(() => { const g = genererLabyrinthe(21, 15, ${grand ? "CASES_PAR_TROU_EXTREMES" : "CASES_PAR_TROU"}, new Aleatoire(${graine}));
       return g.map((ligne) => ligne.join("")); })()`, ctx);
  const grillePy = python("grille", { graine, largeur: 21, hauteur: 15,
                                      trous: grand ? 100 : 30 });
  comparer("grille graine=" + graine + " grand=" + grand, grilleJs, grillePy);
  comparer("code niveau=" + (grand ? 17 : 1) + " graine=" + graine,
    vm.runInContext(`codeLabyrinthe(${grand ? 17 : 1}, ${graine})`, ctx),
    python("code", { niveau: grand ? 17 : 1, graine }));
}

// ---- 2) distances, chemins, vision ----------------------------------------
vm.runInContext("window = {}; window.__grille = genererLabyrinthe(21, 15, CASES_PAR_TROU, new Aleatoire(4242));", ctx);
const grille = vm.runInContext("window.__grille", ctx);
const corePy = python("core", {
  grille: grille.map((ligne) => Array.from(ligne)),
  depart: [1, 1], cible: [19, 13], centre: [1, 1], rayon: 5,
});
const distancesJs = vm.runInContext(
  `(() => { const d = calculerDistances(window.__grille, [1, 1]);
     const o = {}; for (const [k, v] of d) o[k] = v; return o; })()`, ctx);
comparer("distances", distancesJs, corePy.distances);
comparer("chemin court",
  vm.runInContext("trouverChemin(calculerDistances(window.__grille, [1, 1]), [19, 13])", ctx),
  corePy.chemin);
comparer("cases visibles",
  vm.runInContext("Array.from(casesVisibles(window.__grille, 1, 1, 5)).sort((a, b) => a - b)", ctx),
  corePy.visibles);

// ---- 3) paramètres des niveaux --------------------------------------------
for (const niveau of [1, 5, 8, 9, 16, 17, 24]) {
  comparer("parametres niveau=" + niveau,
    vm.runInContext(`parametresNiveau(${niveau})`, ctx),
    python("parametres", { niveau }));
}

// ---- 4) parties simulées complètes ----------------------------------------
// Le joueur se déplace au hasard (même générateur côté JS et Python) et le
// monstre joue à chaque pas : le moindre écart de logique dévie la trace.
function simulerJs(graine, niveau) {
  return vm.runInContext(`
    (() => {
      const etat = creerNiveau(${niveau}, ${graine}, false, null, null, false);
      const rnd = new Aleatoire(999);
      let pas = 0;
      while (etat.statut === "en_cours" && pas < 20000) {
        pas++;
        const options = DIRECTIONS.filter(([dx, dy]) =>
          etat.grille[etat.joueur.y + dy] && etat.grille[etat.joueur.y + dy][etat.joueur.x + dx] === COULOIR);
        if (!options.length) break;
        const [dx, dy] = options[entierAleatoire(rnd, options.length)];
        deplacerJoueur(etat, dx, dy);
        const m = etat.monstre;
        if (m) { m.prochainPas = 0; etat.chronoActif = true; }
        mettreAJourMonstre(etat, 1000 + pas * 600);
      }
      return {
        statut: etat.statut,
        joueur: [etat.joueur.x, etat.joueur.y],
        traceJoueur: etat.traceJoueur,
        traceMonstre: etat.monstres.length ? etat.monstres[0].trace : [],
      };
    })()`, ctx);
}
function simulerPy(graine, niveau) {
  return python("sim", { graine, niveau });
}
for (const [graine, niveau] of [[5, 1], [42, 3], [4242, 9], [31337, 12]]) {
  const js = simulerJs(graine, niveau);
  const p = simulerPy(graine, niveau);
  comparer(`partie graine=${graine} niveau=${niveau}`, js, p);
}

console.log(echecs === 0 ? "\nTOUT EST IDENTIQUE" : `\n${echecs} ECHEC(S)`);
process.exit(echecs === 0 ? 0 : 1);
