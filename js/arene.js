"use strict";
// ----------------------------------------------------------------------
// 10 bis) ARÈNE LOCALE — deux joueurs sur le même clavier.
// Charge uniquement constantes.js, aleatoire.js, generation.js et rendu.js
// (helpers de dessin), puis ce fichier : aucune dépendance au jeu solo.
//   - Course à deux : chacun part du coin, premier à la sortie.
//   - Coureur contre Monstre : J1 fuit, J2 traque.
// J1 : flèches   J2 : ZQSD (ou WASD)   R : nouvelle manche
// N : menu arène   M : retour aux mondes
// ----------------------------------------------------------------------
const ARENE_LARGEUR = 33;
const ARENE_HAUTEUR = 21;
const ARENE_DELAI_COURSE = 95;    // ms entre deux pas (les deux coureurs)
const ARENE_DELAI_MONSTRE = 125;  // le monstre joué est un peu plus lent
const CLE_ARENE = "labyrinthe_arene";

let modeArene = "menu";           // "menu" ou "partie"
let focusArene = 0;
let arene = null;
let scoresArene = chargerScoresArene();
const touchesArene = new Set();
let prochainsPasArene = { j1: 0, j2: 0 };

const TOUCHES_J1 = {
  arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0],
};
const TOUCHES_J2 = {
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
  KeyZ: [0, -1], KeyQ: [-1, 0],
};

function scoresAreneParDefaut() {
  return { course: { j1: 0, j2: 0 }, chasse: { coureur: 0, monstre: 0 } };
}
function chargerScoresArene() {
  try {
    const brut = localStorage.getItem(CLE_ARENE);
    if (!brut) return scoresAreneParDefaut();
    const donnees = JSON.parse(brut);
    return Object.assign(scoresAreneParDefaut(), donnees);
  } catch (e) { return scoresAreneParDefaut(); }
}
function sauvegarderScoresArene() {
  try { localStorage.setItem(CLE_ARENE, JSON.stringify(scoresArene)); } catch (e) {}
}

function creerArene(mode, graine = null) {
  if (graine === null) graine = Math.floor(Math.random() * NB_GRAINES);
  const grille = genererLabyrinthe(ARENE_LARGEUR, ARENE_HAUTEUR, CASES_PAR_TROU, new Aleatoire(graine));
  const maintenant = Math.round(performance.now());
  return {
    mode: mode,                       // "course" ou "chasse"
    graine: graine,
    code: "A" + String(graine).padStart(6, "0"),
    grille: grille,
    depart: [1, 1],
    sortie: [ARENE_LARGEUR - 2, ARENE_HAUTEUR - 2],
    j1: { x: 1, y: 1 },
    j2: { x: 1, y: 1 },
    statut: "decompte",               // "decompte", "cours", "fini"
    debutDecompte: maintenant,
    debut: null,
    fin: null,
    gagnant: null,
  };
}

function deplacerArene(joueur, dx, dy) {
  const nx = joueur.x + dx, ny = joueur.y + dy;
  if (arene.grille[ny][nx] === COULOIR) {
    joueur.x = nx; joueur.y = ny;
  }
}

function verifierFinArene() {
  if (arene.statut !== "cours") return;
  const j1 = arene.j1, j2 = arene.j2;
  if (arene.mode === "course") {
    const j1Sortie = j1.x === arene.sortie[0] && j1.y === arene.sortie[1];
    const j2Sortie = j2.x === arene.sortie[0] && j2.y === arene.sortie[1];
    if (j1Sortie || j2Sortie) {
      arene.gagnant = j1Sortie ? "j1" : "j2";
      arene.statut = "fini";
      arene.fin = Math.round(performance.now());
      scoresArene.course[arene.gagnant]++;
      sauvegarderScoresArene();
      if (typeof jouerSonVictoire === "function") jouerSonVictoire();
    }
  } else {
    const monstreTouche = j2.x === j1.x && j2.y === j1.y;
    const coureurSortie = j1.x === arene.sortie[0] && j1.y === arene.sortie[1];
    if (monstreTouche || coureurSortie) {
      arene.gagnant = monstreTouche ? "monstre" : "coureur";
      arene.statut = "fini";
      arene.fin = Math.round(performance.now());
      scoresArene.chasse[arene.gagnant]++;
      sauvegarderScoresArene();
      if (typeof jouerSonVictoire === "function") jouerSonVictoire();
    }
  }
}

function avancerArene(maintenant) {
  if (arene.statut === "decompte") {
    if (maintenant - arene.debutDecompte >= 3000) {
      arene.statut = "cours";
      arene.debut = maintenant;
      prochainsPasArene = { j1: maintenant, j2: maintenant };
    }
    return;
  }
  if (arene.statut !== "cours") return;

  const pasJ2 = arene.mode === "chasse" ? ARENE_DELAI_MONSTRE : ARENE_DELAI_COURSE;
  const dirJ1 = directionTenue(TOUCHES_J1);
  if (dirJ1 && maintenant >= prochainsPasArene.j1) {
    deplacerArene(arene.j1, dirJ1[0], dirJ1[1]);
    prochainsPasArene.j1 = maintenant + ARENE_DELAI_COURSE;
  }
  const dirJ2 = directionTenue(TOUCHES_J2);
  if (dirJ2 && maintenant >= prochainsPasArene.j2) {
    deplacerArene(arene.j2, dirJ2[0], dirJ2[1]);
    prochainsPasArene.j2 = maintenant + pasJ2;
  }
  verifierFinArene();
}

function directionTenue(table) {
  for (const cle of touchesArene) {
    if (table[cle]) return table[cle];
  }
  return null;
}

// ----------------------------------------------------------------------
// RENDU DE L'ARÈNE
// ----------------------------------------------------------------------
function dessinerCarteArene(maintenant) {
  const echelle = TAILLE_CASE;
  const decalageX = Math.floor((LARGEUR_FENETRE - ARENE_LARGEUR * echelle) / 2);
  const grille = arene.grille;
  for (let y = 0; y < ARENE_HAUTEUR; y++) {
    for (let x = 0; x < ARENE_LARGEUR; x++) {
      contexteEcran.fillStyle = css(grille[y][x] === MUR ? MUR_VISIBLE : SOL_VISIBLE);
      contexteEcran.fillRect(decalageX + x * echelle, y * echelle, echelle, echelle);
    }
  }
  const pulsation = 0.5 + 0.5 * Math.sin(maintenant / 300);
  contexteEcran.fillStyle = css(assombrir(COULEUR_SORTIE, 0.6 + 0.4 * pulsation));
  contexteEcran.fillRect(decalageX + arene.sortie[0] * echelle + 3, arene.sortie[1] * echelle + 3,
                         echelle - 6, echelle - 6);
  contexteEcran.fillStyle = css(GRIS_CLAIR);
  contexteEcran.fillRect(decalageX + arene.depart[0] * echelle + 11, arene.depart[1] * echelle + 11, 6, 6);
}

function dessinerPionsArene() {
  const echelle = TAILLE_CASE;
  const decalageX = Math.floor((LARGEUR_FENETRE - ARENE_LARGEUR * echelle) / 2);
  const couleurJ1 = COULEUR_JOUEUR;
  const couleurJ2 = arene.mode === "chasse" ? COULEUR_MONSTRE : [80, 140, 240];
  const superposes = arene.j1.x === arene.j2.x && arene.j1.y === arene.j2.y;
  const rayon = echelle / 2 - 3;
  const dessinerPion = (joueur, couleur, alpha) => {
    contexteEcran.globalAlpha = alpha;
    cerclePlein(contexteEcran, decalageX + joueur.x * echelle + echelle / 2,
                joueur.y * echelle + echelle / 2, rayon, couleur);
    contexteEcran.globalAlpha = 1.0;
  };
  if (superposes) {
    dessinerPion(arene.j2, couleurJ2, 0.55);
    dessinerPion(arene.j1, couleurJ1, 0.85);
  } else {
    dessinerPion(arene.j2, couleurJ2, 1.0);
    dessinerPion(arene.j1, couleurJ1, 1.0);
  }
  if (arene.mode === "chasse") {
    // des "cornes" pour distinguer le monstre joué
    const cx = decalageX + arene.j2.x * echelle + echelle / 2;
    const cy = arene.j2.y * echelle + echelle / 2;
    segment(contexteEcran, cx - 6, cy - 12, cx - 2, cy - 7, couleurJ2, 3);
    segment(contexteEcran, cx + 6, cy - 12, cx + 2, cy - 7, couleurJ2, 3);
  }
}

function texteGagnantArene() {
  if (arene.mode === "course") {
    return arene.gagnant === "j1" ? "Joueur 1 (flèches) gagne la course !" : "Joueur 2 (ZQSD) gagne la course !";
  }
  return arene.gagnant === "coureur" ? "Le coureur s'échappe !" : "Le monstre a dévoré le coureur !";
}

function dessinerBandeauArene(maintenant) {
  const y = HAUTEUR_VUE_PX;
  contexteEcran.fillStyle = css([16, 16, 26]);
  contexteEcran.fillRect(0, y, LARGEUR_FENETRE, HAUTEUR_BANDEAU);
  const mode = arene.mode === "course" ? "Course à deux" : "Coureur contre Monstre";
  dessinerTexte(mode + "   |   n° " + arene.graine, 10, y + 6, POLICES.normale, BLANC);
  let temps = "0:00.0";
  if (arene.debut !== null) {
    const fin = arene.fin !== null ? arene.fin : maintenant;
    temps = formaterTemps(Math.max(0, (fin - arene.debut) / 1000));
  }
  dessinerTexte("Temps " + temps, LARGEUR_FENETRE / 2, y + 6, POLICES.normale, BLANC, true);
  let scoreTxt;
  if (arene.mode === "course") {
    scoreTxt = "J1 " + scoresArene.course.j1 + "  —  " + scoresArene.course.j2 + " J2";
  } else {
    scoreTxt = "Coureur " + scoresArene.chasse.coureur + "  —  " + scoresArene.chasse.monstre + " Monstre";
  }
  dessinerTexte(scoreTxt, LARGEUR_FENETRE / 2, y + 26, POLICES.normale, GRIS_CLAIR, true);
  dessinerTexte("R : nouvelle manche   |   N : menu arène   |   M : mondes", 10, y + 26,
                POLICES.normale, GRIS_CLAIR);
}

function dessinerPartieArene(maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  dessinerCarteArene(maintenant);
  dessinerPionsArene();
  dessinerBandeauArene(maintenant);

  if (arene.statut === "decompte") {
    const reste = Math.ceil((3000 - (maintenant - arene.debutDecompte)) / 1000);
    dessinerTexte(String(Math.max(1, reste)), LARGEUR_FENETRE / 2, HAUTEUR_VUE_PX / 2,
                  POLICES.grand, OR, true, true);
    dessinerTexte(arene.mode === "course" ? "J1 : flèches   |   J2 : ZQSD"
                                          : "Coureur : flèches   |   Monstre : ZQSD",
                  LARGEUR_FENETRE / 2, HAUTEUR_VUE_PX / 2 + 70, POLICES.normale, BLANC, true, true);
  } else if (arene.statut === "fini") {
    afficherMessage(POLICES.moyenne, texteGagnantArene(),
      ["R : nouvelle manche   |   N : menu arène   |   M : mondes"]);
  }
}

function rectanglesMenuArene() {
  const largeur = 420, hauteur = 110;
  const x = Math.floor((LARGEUR_FENETRE - largeur) / 2);
  return {
    course: [x, 200, largeur, hauteur],
    chasse: [x, 340, largeur, hauteur],
  };
}

function dessinerMenuArene() {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("ARÈNE LOCALE", milieu, 70, POLICES.titre, BLANC, true, true);
  dessinerTexte("Deux joueurs, un clavier, le même labyrinthe.", milieu, 130, POLICES.normale, GRIS_CLAIR, true, true);

  const zones = rectanglesMenuArene();
  const modes = [
    [zones.course, "Course à deux", "Premier arrivé à la sortie. J1 : flèches — J2 : ZQSD",
     focusArene === 0],
    [zones.chasse, "Coureur contre Monstre", "Le coureur fuit, le monstre traque. Coureur : flèches — Monstre : ZQSD",
     focusArene === 1],
  ];
  for (const [rect, titre, sous, actif] of modes) {
    rectPlein(contexteEcran, rect[0], rect[1], rect[2], rect[3], [40, 58, 110], 12);
    if (actif) rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], OR, 4, 12);
    dessinerTexte(titre, rect[0] + rect[2] / 2, rect[1] + 30, POLICES.moyenne, BLANC, true, true);
    dessinerTexte(sous, rect[0] + rect[2] / 2, rect[1] + 72, POLICES.normale, GRIS_CLAIR, true, true);
  }

  dessinerTexte("Manches gagnées — course : J1 " + scoresArene.course.j1 + " / J2 " + scoresArene.course.j2
              + "   |   chasse : coureur " + scoresArene.chasse.coureur + " / monstre " + scoresArene.chasse.monstre,
                milieu, 500, POLICES.normale, GRIS_CLAIR, true, true);
  dessinerTexte("1 ou 2 : choisir   |   Entrée : jouer   |   M : retour aux mondes",
                milieu, HAUTEUR_FENETRE - 20, POLICES.petite, GRIS_CLAIR, true, true);
}

// ----------------------------------------------------------------------
// BOUCLE ET ENTRÉES DE L'ARÈNE
// ----------------------------------------------------------------------
function traiterToucheArene(touche, code) {
  if (touche === "m") { location.href = "index.html"; return; }
  if (modeArene === "menu") {
    if (touche === "arrowup" || touche === "arrowdown" || touche === "tab") focusArene = 1 - focusArene;
    else if (touche === "1") { focusArene = 0; lancerArene(); }
    else if (touche === "2") { focusArene = 1; lancerArene(); }
    else if (touche === "enter" || touche === " ") lancerArene();
  } else {
    if (arene !== null && arene.statut === "fini" && (touche === "r" || touche === "enter" || touche === " ")) {
      arene = creerArene(arene.mode);
    } else if (touche === "r") {
      arene = creerArene(arene.mode);
    } else if (touche === "n") {
      modeArene = "menu";
    }
  }
}

function lancerArene() {
  arene = creerArene(focusArene === 0 ? "course" : "chasse");
  modeArene = "partie";
}

function traiterClicArene(x, y) {
  if (modeArene !== "menu") return;
  const zones = rectanglesMenuArene();
  if (dansRect(x, y, zones.course)) { focusArene = 0; lancerArene(); }
  else if (dansRect(x, y, zones.chasse)) { focusArene = 1; lancerArene(); }
}

function boucleArene(horodatage) {
  const maintenant = Math.round(horodatage);
  if (modeArene === "partie" && arene !== null) {
    avancerArene(maintenant);
    dessinerPartieArene(maintenant);
  } else {
    dessinerMenuArene();
  }
  requestAnimationFrame(boucleArene);
}

function demarrerArene() {
  canvas = document.getElementById("jeu");
  contexteEcran = canvas.getContext("2d");

  window.addEventListener("keydown", (e) => {
    const cle = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].indexOf(cle) >= 0) e.preventDefault();
    if (e.repeat) return;
    if (TOUCHES_J1[cle]) touchesArene.add(cle);
    if (TOUCHES_J2[e.code]) touchesArene.add(e.code);
    traiterToucheArene(cle, e.code);
  });
  window.addEventListener("keyup", (e) => {
    touchesArene.delete(e.key.toLowerCase());
    touchesArene.delete(e.code);
  });
  window.addEventListener("blur", () => touchesArene.clear());
  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const echelleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const echelleY = rect.height > 0 ? canvas.height / rect.height : 1;
    traiterClicArene(Math.round((e.clientX - rect.left) * echelleX),
                     Math.round((e.clientY - rect.top) * echelleY));
  });

  requestAnimationFrame(boucleArene);
}

if (typeof document !== "undefined") {
  demarrerArene();
}
