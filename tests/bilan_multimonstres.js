"use strict";
// Non-regression : à la fin d'un niveau à PLUSIEURS monstres, le bilan (V) et
// le rejeu animé (F) doivent tracer le parcours de CHAQUE monstre.
// On charge rendu.js avec un canvas factice qui enregistre les traits, puis
// on vérifie que chaque couleur de monstre apparaît.
// Lancement : node tests/bilan_multimonstres.js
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

// ---- canvas factice : journalise strokeStyle au moment de chaque stroke ----
function creerCtxStub(journal) {
  return new Proxy({}, {
    get(cible, prop) {
      if (["strokeStyle", "fillStyle", "lineWidth", "lineJoin", "lineCap", "globalAlpha"]
          .includes(prop)) return cible["_" + prop];
      return (...args) => {
        if (prop === "stroke" && cible._strokeStyle) journal.push(cible._strokeStyle);
        if (prop === "arc") cible._enArc = true;
        if (prop === "fill" && cible._enArc && cible._fillStyle) {
          journal.push("disc:" + cible._fillStyle);
          cible._enArc = false;
        }
      };
    },
    set(cible, prop, val) { cible["_" + prop] = val; return true; },
  });
}
function creerCanvasStub(journal) {
  return { width: 0, height: 0, getContext: () => creerCtxStub(journal) };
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
ctx.__journal = [];
ctx.__canvasFabrique = () => creerCanvasStub(ctx.__journal);
ctx.document = { createElement: () => ctx.__canvasFabrique() };
vm.createContext(ctx);
for (const nom of ["constantes.js", "aleatoire.js", "generation.js", "niveaux.js",
                   "progres.js", "logique.js", "reglage.js", "mondes.js",
                   "monde-chasse.js", "rendu.js"]) {
  vm.runInContext(fs.readFileSync(path.join(RACINE, "js", nom), "utf8"),
                  ctx, { filename: nom });
}
vm.runInContext(`globalThis.__h = { creerNiveau, mettreAJourMonstre, deplacerJoueur,
  DIRECTIONS, construireBilan, preparerRejeu, placerRejeu, couleurMonstre,
  COULEURS_MONSTRES, LARGEUR_VUE_PX, HAUTEUR_VUE_PX };`, ctx);
const H = ctx.__h;

// ---- partie Chasse multi-monstres simulée ---------------------------------
const etat = H.creerNiveau(10, 777);
etat.debut = 0;
let t = 0;
for (let i = 0; i < 3000 && etat.statut === "en_cours"; i++) {
  t += 50;
  if (i % 2 === 0) {
    const [dx, dy] = H.DIRECTIONS[Math.floor(Math.random() * 4)];
    H.deplacerJoueur(etat, dx, dy);
  }
  H.mettreAJourMonstre(etat, t);
}
const nbMonstres = etat.monstres.length;
verifier("niveau Chasse 10 avec plusieurs monstres", nbMonstres >= 2,
         "(" + nbMonstres + " monstre(s))");
for (const m of etat.monstres) {
  verifier("chaque monstre possède un parcours", m.trace.length >= 2,
           "(" + m.trace.length + " point(s))");
}

const couleursAttendues = etat.monstres.map((m, i) =>
  "rgb(" + H.COULEURS_MONSTRES[i % H.COULEURS_MONSTRES.length].join(",") + ")");
ctx.__etatRef = etat;   // accessible côté VM sous le nom __etatRef

// ---- bilan (V) : chaque couleur de monstre doit être tracée ----------------
ctx.__journal.length = 0;
vm.runInContext("construireBilan(__etatRef)", ctx);
const strokesBilan = ctx.__journal.filter((e) => !e.startsWith("fill:"));
for (const couleur of couleursAttendues) {
  verifier(`bilan : parcours du monstre tracé en ${couleur}`,
           strokesBilan.includes(couleur));
}

// ---- rejeu (F) : idem, à l'instant final -----------------------------------
ctx.__journal.length = 0;
vm.runInContext("const r = preparerRejeu(__etatRef, 0); r.t = 999999; placerRejeu(__etatRef);", ctx);
const strokesRejeu = ctx.__journal.filter((e) => !e.startsWith("fill:") && !e.startsWith("disc:"));
for (const couleur of couleursAttendues) {
  verifier(`rejeu : parcours du monstre tracé en ${couleur}`,
           (strokesRejeu.filter((s) => s === couleur).length) >= 2,
           "(" + strokesRejeu.filter((s) => s === couleur).length + " trait(s))");
}

if (echecs) { console.log(echecs, "ECHEC(S)"); process.exit(1); }
console.log("BILAN MULTI-MONSTRES : TOUT EST BON");
