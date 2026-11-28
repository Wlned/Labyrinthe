"use strict";
// ----------------------------------------------------------------------
// 4) LOGIQUE DU JEU
// ----------------------------------------------------------------------
function deplacerJoueur(etat, dx, dy) {
  const joueur = etat.joueur;
  const nx = joueur.x + dx, ny = joueur.y + dy;
  const cle = cleCase(nx, ny);
  if (etat.grille[ny][nx] === COULOIR) {
    joueur.x = nx; joueur.y = ny;
    etat.traceJoueur.push([nx, ny]);
    etat.tempsJoueur.push(Math.round(performance.now()) - etat.debut);
    ramasserPieces(etat);
  } else if (etat.secrets && etat.secrets.has(cle)) {
    // Passage secret : le faux mur s'ouvre quand on passe au travers
    etat.secrets.delete(cle);
    etat.grille[ny][nx] = COULOIR;
    etat.casesLibres[cle] = 1;
    joueur.x = nx; joueur.y = ny;
    etat.traceJoueur.push([nx, ny]);
    etat.tempsJoueur.push(Math.round(performance.now()) - etat.debut);
    etat.bulle = "Un passage secret s'ouvre !";
    etat.messageJusqua = Math.round(performance.now()) + 2500;
    if (typeof jouerSonSecret === "function") jouerSonSecret();
  }
  verifierFin(etat);
}

function ramasserPieces(etat) {
  if (!etat.pieces || !etat.pieces.length || etat.piecesRestantes === 0) return;
  for (const piece of etat.pieces) {
    if (piece.prise || piece.x !== etat.joueur.x || piece.y !== etat.joueur.y) continue;
    piece.prise = true;
    etat.piecesRestantes--;
    if (typeof jouerSonPiece === "function") jouerSonPiece();
    if (etat.piecesRestantes === 0) {
      etat.bulle = "Toutes les pièces ! La sortie est ouverte.";
      etat.messageJusqua = Math.round(performance.now()) + 3000;
    }
  }
}

function memoriserCases(etat, visibles) {
  const capacite = etat.memoire;
  if (capacite === 0) return;
  const vues = etat.explorees;
  for (const caseCle of visibles) {
    if (vues.has(caseCle)) {
      const valeur = vues.get(caseCle);
      vues.delete(caseCle);
      vues.set(caseCle, valeur);
    } else {
      vues.set(caseCle, true);
    }
  }
  if (capacite !== null) {
    while (vues.size > visibles.size + capacite) {
      vues.delete(vues.keys().next().value);
    }
  }
}

function distancesAPlat(libre, largeur, source, arret) {
  const distances = new Int32Array(libre.length).fill(-1);
  distances[source] = 0;
  if (source === arret) return distances;
  const file = [source];
  let k = 0;
  while (k < file.length) {
    const i = file[k];
    k++;
    const d = distances[i] + 1;
    for (const voisin of [i - 1, i + 1, i - largeur, i + largeur]) {
      if (libre[voisin] && distances[voisin] < 0) {
        distances[voisin] = d;
        if (voisin === arret) return distances;
        file.push(voisin);
      }
    }
  }
  return distances;
}

function meilleurVoisin(libre, largeur, courant, distances) {
  let meilleur = courant;
  let meilleure = distances[courant] >= 0 ? distances[courant] : 1000000000;
  for (const voisin of [courant - largeur, courant + largeur, courant - 1, courant + 1]) {
    const d = distances[voisin];
    if (libre[voisin] && d >= 0 && d < meilleure) {
      meilleur = voisin; meilleure = d;
    }
  }
  return meilleur;
}

function pasMonstreRapide(libre, largeur, monstre, joueur, champ = null, reutiliser = false) {
  const courant = monstre[1] * largeur + monstre[0];
  const cible = joueur[1] * largeur + joueur[0];
  if (reutiliser && champ !== null && champ.distances[courant] >= 0) {
    const loin = Math.abs(monstre[0] - joueur[0]) + Math.abs(monstre[1] - joueur[1]) > SEUIL_CHAMP_PROCHE;
    if (champ.cible === cible || (loin && champ.age < AGE_MAX_CHAMP)) {
      champ.age += 1;
      const caseCible = meilleurVoisin(libre, largeur, courant, champ.distances);
      if (caseCible !== courant) return [[caseCible % largeur, Math.floor(caseCible / largeur)], champ];
    }
  }
  const distances = distancesAPlat(libre, largeur, cible, courant);
  champ = { distances: distances, cible: cible, age: 0 };
  const caseCible = meilleurVoisin(libre, largeur, courant, distances);
  return [[caseCible % largeur, Math.floor(caseCible / largeur)], champ];
}

function mettreAJourMonstre(etat, maintenant) {
  if (!etat.monstres.length || etat.statut !== "en_cours") return;
  let bouge = false;
  for (const monstre of etat.monstres) {
    if (maintenant < monstre.prochainPas) continue;
    const joueur = [etat.joueur.x, etat.joueur.y];
    const ancienneCase = [monstre.x, monstre.y];
    const [nouvelleCase, champ] = pasMonstreRapide(
      etat.casesLibres, etat.largeur, ancienneCase, joueur,
      monstre.champ, etat.reutiliserChamp);
    monstre.champ = champ;
    monstre.x = nouvelleCase[0]; monstre.y = nouvelleCase[1];
    if (monstre.x !== ancienneCase[0] || monstre.y !== ancienneCase[1]) {
      monstre.trace.push([monstre.x, monstre.y]);
      monstre.temps.push(maintenant - etat.debut);
      bouge = true;
    }
    monstre.prochainPas = maintenant + monstre.delai;
  }
  etat.champMonstre = etat.monstres[0].champ;
  if (bouge) verifierFin(etat);
}

function mettreAJourAlerte(etat, visibles, maintenant) {
  etat.intensiteAlerte = 0.0;
  if (!etat.monstres.length || etat.statut !== "en_cours") return;
  const positionJoueur = [etat.joueur.x, etat.joueur.y];
  let distanceMin = null;
  for (const monstre of etat.monstres) {
    if (visibles.has(cleCase(monstre.x, monstre.y))) return;   // visible : pas d'alerte sourde
    const distance = distanceChemin(etat.grille, positionJoueur,
                                    [monstre.x, monstre.y], DISTANCE_ALERTE);
    if (distance !== null && (distanceMin === null || distance < distanceMin)) {
      distanceMin = distance;
    }
  }
  if (distanceMin === null) return;

  etat.intensiteAlerte = (DISTANCE_ALERTE + 1 - distanceMin) / DISTANCE_ALERTE;

  if (!etat.alerteAnnoncee) {
    etat.alerteAnnoncee = true;
    etat.messageJusqua = maintenant + 3000;
    etat.bulle = "Une chose approche... tu la sens : elle arrive !";
  }
}

function verifierFin(etat) {
  const joueur = etat.joueur;
  for (const monstre of etat.monstres) {
    if (joueur.x === monstre.x && joueur.y === monstre.y) {
      etat.statut = "perdu";
      break;
    }
  }
  if (etat.statut === "en_cours"
      && joueur.x === etat.sortie[0] && joueur.y === etat.sortie[1]) {
    if (etat.piecesRestantes > 0) {
      // Sortie verrouillée : il manque des pièces
      etat.messageJusqua = Math.round(performance.now()) + 2500;
      etat.bulle = "Il manque " + etat.piecesRestantes
        + (etat.piecesRestantes > 1 ? " pièces" : " pièce") + " pour ouvrir la sortie !";
    } else {
      etat.statut = "gagne";
    }
  }
  if (etat.statut !== "en_cours" && etat.fin === null) {
    etat.fin = Math.round(performance.now());
    if (etat.statut === "perdu") {
      etat.secousseJusqua = etat.fin + DUREE_SECOUSSE_FIN;
      if (typeof jouerSonMort === "function") jouerSonMort();
    } else if (typeof jouerSonVictoire === "function") {
      jouerSonVictoire();
    }
  }
}

// ----------------------------------------------------------------------
// 5) CAMÉRA, TREMBLEMENT ET FONDUS
// ----------------------------------------------------------------------
function cibleCameraAxe(positionCase, nbCases, tailleVue) {
  const tailleMonde = nbCases * TAILLE_CASE;
  if (tailleMonde <= tailleVue) return (tailleMonde - tailleVue) / 2;
  const centre = positionCase * TAILLE_CASE + TAILLE_CASE / 2 - tailleVue / 2;
  return Math.max(0, Math.min(centre, tailleMonde - tailleVue));
}
function mettreAJourCamera(etat, instantane = false) {
  const cibleX = cibleCameraAxe(etat.joueur.x, etat.largeur, LARGEUR_VUE_PX);
  const cibleY = cibleCameraAxe(etat.joueur.y, etat.hauteur, HAUTEUR_VUE_PX);
  const camera = etat.camera;
  if (instantane) {
    camera.x = cibleX; camera.y = cibleY;
  } else {
    camera.x += (cibleX - camera.x) * VITESSE_CAMERA;
    camera.y += (cibleY - camera.y) * VITESSE_CAMERA;
  }
}
function amplitudeSecousse(etat, maintenant) {
  let amplitude = 0.0;
  if (etat.statut === "en_cours" && etat.intensiteAlerte >= 0.7) {
    amplitude = 1 + 3 * (etat.intensiteAlerte - 0.7) / 0.3;
  }
  const reste = etat.secousseJusqua - maintenant;
  if (reste > 0) amplitude = Math.max(amplitude, 9 * reste / DUREE_SECOUSSE_FIN);
  return amplitude;
}
function opaciteFondu(fondu, maintenant) {
  if (fondu === null) return 0.0;
  let avancement = (maintenant - fondu.debut) / DUREE_FONDU;
  avancement = Math.max(0.0, Math.min(1.0, avancement));
  return fondu.phase === "sortie" ? avancement : 1.0 - avancement;
}

