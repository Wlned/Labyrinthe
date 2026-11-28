"use strict";
// ----------------------------------------------------------------------
// 3) NIVEAUX, CHRONO ET PROGRESSION
// ----------------------------------------------------------------------
function delaiNiveauClassique(rang) {
  return Math.max(DELAI_MONSTRE_MIN, DELAI_MONSTRE_INIT - 40 * (rang - 1));
}
function parametresNiveauClassique(niveau) {
  if (niveau <= NB_NIVEAUX_FACILES) {
    return [LARGEUR_INIT, HAUTEUR_INIT, DELAIS_NIVEAUX_FACILES[niveau - 1]];
  }
  if (niveau <= NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES) {
    const rang = niveau - NB_NIVEAUX_FACILES;
    const largeur = Math.min(LARGEUR_INIT + 4 * (rang - 1), LARGEUR_MAX);
    const hauteur = Math.min(HAUTEUR_INIT + 2 * (rang - 1), HAUTEUR_MAX);
    return [largeur, hauteur, delaiNiveauClassique(rang)];
  }
  const rang = niveau - NB_NIVEAUX_FACILES - NB_NIVEAUX_CLASSIQUES;
  const [largeur, hauteur] = TAILLES_NIVEAUX_EXTREMES[rang - 1];
  return [largeur, hauteur, delaiNiveauClassique(NB_NIVEAUX_CLASSIQUES)];
}
function parametresNiveau(niveau) {
  if (MONDE.parametres) return MONDE.parametres(niveau);
  return parametresNiveauClassique(niveau);
}

function impairLePlusProche(valeur) {
  return 2 * Math.round((valeur - 1) / 2) + 1;
}
function tailleLibre(fraction) {
  fraction = Math.max(0.0, Math.min(1.0, fraction));
  const largeur = impairLePlusProche(TAILLE_LIBRE_MIN[0] * Math.pow(TAILLE_LIBRE_MAX[0] / TAILLE_LIBRE_MIN[0], fraction));
  const hauteur = impairLePlusProche(TAILLE_LIBRE_MIN[1] * Math.pow(TAILLE_LIBRE_MAX[1] / TAILLE_LIBRE_MIN[1], fraction));
  return [largeur, hauteur];
}

function reglagesValides(brut) {
  const reglages = Object.assign({}, REGLAGES_LIBRES_DEFAUT);
  if (brut === null || typeof brut !== "object") return reglages;
  if (typeof brut.taille === "number" && isFinite(brut.taille)) {
    reglages.taille = Math.max(0.0, Math.min(1.0, brut.taille));
  }
  const entier = (valeur, minimum, maximum) =>
    (Number.isInteger(valeur) && minimum <= valeur && valeur <= maximum) ? valeur : null;
  const bornes = [["monstre", 0, DELAIS_LIBRES.length - 1],
                  ["vision", VISION_LIBRE_MIN, VISION_LIBRE_MAX],
                  ["memoire", 0, MEMOIRES_LIBRES.length - 1]];
  for (const [cle, mini, maxi] of bornes) {
    const valeur = entier(brut[cle], mini, maxi);
    if (valeur !== null) reglages[cle] = valeur;
  }
  return reglages;
}

function parametresLibres(reglages) {
  const [largeur, hauteur] = tailleLibre(reglages.taille);
  return [largeur, hauteur, DELAIS_LIBRES[reglages.monstre], reglages.vision, MEMOIRES_LIBRES[reglages.memoire]];
}

function creerNiveau(niveau, graine = null, dejaJoue = false, reglages = null,
                     taille = null, parCode = false) {
  if (graine === null) graine = Math.floor(Math.random() * NB_GRAINES);
  const rng = new Aleatoire(graine);
  const libre = niveau === NIVEAU_LIBRE;
  let reglagesFinaux = null, largeur, hauteur, delai, rayon, memoire, grand;
  if (libre) {
    reglagesFinaux = reglagesValides(reglages);
    [largeur, hauteur, delai, rayon, memoire] = parametresLibres(reglagesFinaux);
    if (taille !== null) { largeur = taille[0]; hauteur = taille[1]; }
    grand = largeur * hauteur > LARGEUR_MAX * HAUTEUR_MAX;
  } else {
    [largeur, hauteur, delai] = parametresNiveau(niveau);
    rayon = rayonDuMonde(niveau);
    memoire = MONDE.memoire !== undefined ? MONDE.memoire : (MEMOIRE_DU_LABYRINTHE ? null : 0);
    grand = typeof MONDE.grand === "function" ? MONDE.grand(niveau)
          : (MONDE.grand !== null && MONDE.grand !== undefined ? !!MONDE.grand
          : niveau > NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES);
  }
  const casesParTrou = grand ? CASES_PAR_TROU_EXTREMES : CASES_PAR_TROU;
  const depart = [1, 1];
  const sortie = [largeur - 2, hauteur - 2];

  let grille, distances, posMonstre = null;
  if (delai === null) {
    grille = genererLabyrinthe(largeur, hauteur, casesParTrou, rng);
    adapterGrilleAuMonde(grille, rng, niveau);
    distances = calculerDistances(grille, depart);
  } else {
    let trouve = false;
    for (let tentative = 0; tentative < 200 && !trouve; tentative++) {
      grille = genererLabyrinthe(largeur, hauteur, casesParTrou, rng);
      adapterGrilleAuMonde(grille, rng, niveau);
      distances = calculerDistances(grille, depart);
      const distanceMin = Math.max(DISTANCE_MIN_DEPART, Math.floor(maxDistances(distances) / 2));
      const sortieCle = cleCase(sortie[0], sortie[1]);
      const candidats = [];
      for (const [caseCle, d] of distances) {
        if (d >= distanceMin && caseCle !== sortieCle) candidats.push(caseCle);
      }
      melanger(rng, candidats);
      for (const caseCle of candidats) {
        const chemin = trouverChemin(distances, [xDeCle(caseCle), yDeCle(caseCle)]);
        if (aUneIssueDeSecours(grille, chemin)) {
          posMonstre = caseCle;
          trouve = true;
          break;
        }
      }
    }
    if (!trouve) {
      let meilleure = -1, caseMax = null;
      for (const [caseCle, d] of distances) {
        if (d > meilleure) { meilleure = d; caseMax = caseCle; }
      }
      posMonstre = caseMax;
    }
  }

  const secrets = (!libre && MONDE.secrets)
    ? placerSecrets(grille, rng, MONDE.secrets(niveau), depart, sortie) : [];
  const pieces = (!libre && MONDE.pieces)
    ? placerPieces(grille, rng, MONDE.pieces(niveau), depart, sortie, posMonstre) : [];

  const monstres = [];
  if (posMonstre !== null) {
    monstres.push({ x: xDeCle(posMonstre), y: yDeCle(posMonstre), delai: delai });
  }
  if (!libre && MONDE.monstres) {
    const config = MONDE.monstres;
    // config.nombre = nombre TOTAL de monstres du niveau (principal inclus)
    const totalVoulu = typeof config.nombre === "function" ? config.nombre(niveau) : config.nombre;
    const distanceMin = Math.max(6, Math.floor(DISTANCE_MIN_DEPART / 2));
    const candidats = [];
    for (const [caseCle, d] of distances) {
      if (d >= distanceMin) candidats.push(caseCle);
    }
    melanger(rng, candidats);
    for (const caseCle of candidats) {
      if (monstres.length >= totalVoulu) break;
      const x = xDeCle(caseCle), y = yDeCle(caseCle);
      if (caseCle === posMonstre) continue;
      if (x === depart[0] && y === depart[1]) continue;
      if (x === sortie[0] && y === sortie[1]) continue;
      let tropProche = false;
      for (const m of monstres) {
        if (Math.hypot(m.x - x, m.y - y) < 10) { tropProche = true; break; }
      }
      if (tropProche) continue;
      const rang = Math.max(0, monstres.length - (posMonstre !== null ? 1 : 0));
      const delaiExtra = Array.isArray(config.delais)
        ? config.delais[Math.min(rang, config.delais.length - 1)] : delai;
      monstres.push({ x: x, y: y, delai: delaiExtra });
    }
  }

  const maintenant = Math.round(performance.now());
  const etat = {
    niveau: niveau,
    graine: graine,
    code: libre ? ("L" + largeur + "x" + hauteur + "-" + String(graine).padStart(6, "0"))
                : codeLabyrinthe(niveau, graine),
    libre: libre,
    reglages: libre ? Object.assign({}, reglagesFinaux) : null,
    rayon: rayon,
    memoire: memoire,
    grille: grille,
    casesLibres: (() => {
      const plat = new Uint8Array(largeur * hauteur);
      let i = 0;
      for (let ly = 0; ly < hauteur; ly++) for (let lx = 0; lx < largeur; lx++) plat[i++] = 1 - grille[ly][lx];
      return plat;
    })(),
    champMonstre: null,
    reutiliserChamp: largeur * hauteur >= SEUIL_CELLULES_CHAMP,
    largeur: largeur,
    hauteur: hauteur,
    joueur: { x: depart[0], y: depart[1] },
    animJoueur: { x: depart[0], y: depart[1] },
    monstres: monstres.map((m) => ({
      x: m.x, y: m.y, delai: m.delai, champ: null,
      rx: m.x, ry: m.y,
      prochainPas: maintenant + PAUSE_DEPART,
      trace: [[m.x, m.y]], temps: [0],
    })),
    monstre: null,
    sortie: sortie,
    pieces: pieces.map(([x, y]) => ({ x: x, y: y, prise: false })),
    piecesRestantes: pieces.length,
    secrets: new Set(secrets.map(([x, y]) => cleCase(x, y))),
    secretsOuverts: new Set(),
    cheminMin: distances.get(cleCase(sortie[0], sortie[1])),
    explorees: new Map(),
    camera: { x: 0.0, y: 0.0 },
    delaiMonstre: delai,
    prochainPasMonstre: maintenant + PAUSE_DEPART,
    statut: "en_cours",
    chronoActif: false,
    debut: maintenant,
    fin: null,
    intensiteAlerte: 0.0,
    alerteAnnoncee: false,
    messageJusqua: 0,
    secousseJusqua: 0,
    victoireEnregistree: false,
    confettis: null,
    resultat: null,
    traceJoueur: [[depart[0], depart[1]]],
    traceMonstre: null,
    tempsJoueur: [0],
    tempsMonstre: null,
    rejeu: null,
    dejaJoue: dejaJoue,
    parCode: parCode,
    favoriExistant: false,
    cheminCourt: trouverChemin(distances, sortie),
    bilanAffiche: false,
    bilanVue: "parcours",
    surfacesBilan: {},
  };
  etat.monstre = etat.monstres.length ? etat.monstres[0] : null;
  etat.champMonstre = etat.monstre ? etat.monstre.champ : null;
  etat.traceMonstre = etat.monstre ? etat.monstre.trace : [];
  etat.tempsMonstre = etat.monstre ? etat.monstre.temps : [];
  etat.bulle = null;
  mettreAJourCamera(etat, true);
  return etat;
}

function demarrerChrono(etat, maintenant) {
  etat.chronoActif = true;
  etat.debut = maintenant;
  etat.prochainPasMonstre = maintenant + PAUSE_DEPART;
}
function tempsEcoule(etat, maintenant) {
  if (!etat.chronoActif) return 0.0;
  const fin = etat.fin !== null ? etat.fin : maintenant;
  return Math.max(0.0, (fin - etat.debut) / 1000);
}
function formaterTemps(secondes) {
  const dixiemes = Math.round(secondes * 10);
  const minutes = Math.floor(dixiemes / 600);
  const reste = (dixiemes % 600) / 10;
  return minutes + ":" + reste.toFixed(1).padStart(4, "0");
}
function calculerEtoiles(temps, cheminMin) {
  const [secondes3, secondes2] = MONDE.seuilsEtoiles || [SECONDES_PAR_CASE_3_ETOILES, SECONDES_PAR_CASE_2_ETOILES];
  if (temps <= cheminMin * secondes3) return 3;
  if (temps <= cheminMin * secondes2) return 2;
  return 1;
}
function niveauDebloqueMax(termines) {
  if (termines.size > 0) return Math.min(nbNiveaux(), Math.max(...termines) + 1);
  return 1;
}

