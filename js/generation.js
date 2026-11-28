"use strict";
// ----------------------------------------------------------------------
// 1) GÉNÉRATION DU LABYRINTHE
// ----------------------------------------------------------------------
function entierAleatoire(rng, n) {
  return Math.min(n - 1, Math.floor(rng.random() * n));
}
function choisir(rng, liste) {
  return liste[entierAleatoire(rng, liste.length)];
}
function melanger(rng, liste) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = entierAleatoire(rng, i + 1);
    const tempo = liste[i]; liste[i] = liste[j]; liste[j] = tempo;
  }
}
function codeLabyrinthe(niveau, graine) {
  return niveau + "-" + String(graine).padStart(6, "0");
}
function genererLabyrinthe(largeur, hauteur, casesParTrou, rng) {
  const grille = [];
  for (let y = 0; y < hauteur; y++) grille.push(new Uint8Array(largeur).fill(MUR));

  let x = 1, y = 1;
  grille[1][1] = COULOIR;
  const pile = [[1, 1]];

  while (pile.length) {
    const sommet = pile[pile.length - 1];
    x = sommet[0]; y = sommet[1];
    const voisins = [];
    for (const [dx, dy] of DIRECTIONS) {
      const nx = x + dx * 2, ny = y + dy * 2;
      if (nx >= 1 && nx < largeur - 1 && ny >= 1 && ny < hauteur - 1 && grille[ny][nx] === MUR) {
        voisins.push([nx, ny, dx, dy]);
      }
    }
    if (voisins.length) {
      const [nx, ny, dx, dy] = choisir(rng, voisins);
      grille[y + dy][x + dx] = COULOIR;
      grille[ny][nx] = COULOIR;
      pile.push([nx, ny]);
    } else {
      pile.pop();
    }
  }

  let nbTrous = Math.floor((largeur * hauteur) / casesParTrou);
  let essais = 0;
  while (nbTrous > 0 && essais < 4000) {
    essais++;
    const tx = 1 + entierAleatoire(rng, largeur - 2);
    const ty = 1 + entierAleatoire(rng, hauteur - 2);
    if (grille[ty][tx] === MUR) {
      const horizontal = grille[ty][tx - 1] === COULOIR && grille[ty][tx + 1] === COULOIR;
      const vertical = grille[ty - 1][tx] === COULOIR && grille[ty + 1][tx] === COULOIR;
      if (horizontal || vertical) {
        grille[ty][tx] = COULOIR;
        nbTrous--;
      }
    }
  }
  return grille;
}

// ----------------------------------------------------------------------
// 1 bis) MÉCANIQUES DES MONDES : TRESSAGE, PIÈCES, FAUX MURS
// ----------------------------------------------------------------------
// Bouche une partie des culs-de-sac en ouvrant un mur : le labyrinthe
// devient moins tortueux (plusieurs chemins possibles vers la sortie).
function tresserGrille(grille, rng, force) {
  const hauteur = grille.length, largeur = grille[0].length;
  for (let y = 1; y < hauteur - 1; y++) {
    for (let x = 1; x < largeur - 1; x++) {
      if (grille[y][x] !== COULOIR) continue;
      let voisinsLibres = 0;
      for (const [dx, dy] of DIRECTIONS) {
        if (grille[y + dy][x + dx] === COULOIR) voisinsLibres++;
      }
      if (voisinsLibres > 1) continue;              // pas un cul-de-sac
      if (rng.random() >= force) continue;
      const ouvertures = [];
      for (const [dx, dy] of DIRECTIONS) {
        const mx = x + dx, my = y + dy;
        if (mx <= 0 || mx >= largeur - 1 || my <= 0 || my >= hauteur - 1) continue;
        if (grille[my][mx] !== MUR) continue;
        if (grille[my + dy][mx + dx] === COULOIR) ouvertures.push([mx, my]);
      }
      if (ouvertures.length) {
        const [mx, my] = choisir(rng, ouvertures);
        grille[my][mx] = COULOIR;
      }
    }
  }
}

// Pièces dans les endroits RECULÉS du labyrinthe : loin du départ et hors
// des carrefours (une pièce au coin d'un croisement se ramasse en passant).
// On garde les cases les plus profondes du labyrinthe et on tire au sort
// parmi elles pour que deux parties ne ressemblent pas toujours.
function placerPieces(grille, rng, nb, depart, sortie, posMonstre, distances) {
  const hauteur = grille.length, largeur = grille[0].length;
  const candidates = [];
  for (let y = 1; y < hauteur - 1; y++) {
    for (let x = 1; x < largeur - 1; x++) {
      if (grille[y][x] !== COULOIR) continue;
      if (x === depart[0] && y === depart[1]) continue;
      if (x === sortie[0] && y === sortie[1]) continue;
      if (posMonstre !== null && x === xDeCle(posMonstre) && y === yDeCle(posMonstre)) continue;
      let degre = 0;
      for (const [dx, dy] of DIRECTIONS) {
        if (grille[y + dy][x + dx] === COULOIR) degre++;
      }
      const profondeur = distances ? (distances.get(cleCase(x, y)) || 0) : 0;
      candidates.push({ x: x, y: y, degre: degre, profondeur: profondeur });
    }
  }
  if (candidates.length === 0) return [];
  let retenues = candidates.filter((c) => c.degre <= 2);      // couloirs et culs-de-sac
  if (retenues.length < nb) retenues = candidates;            // pas assez : on accepte les croisements
  retenues = retenues.slice().sort((a, b) => b.profondeur - a.profondeur);
  const palier = Math.max(nb, Math.ceil(retenues.length / 3)); // parmi le tiers le plus reculé
  const pool = retenues.slice(0, palier);
  melanger(rng, pool);
  return pool.slice(0, Math.min(nb, pool.length)).map((c) => [c.x, c.y]);
}

// Faux murs (passages secrets) : un mur entre deux cases couloir opposées.
// On ne garde que ceux qui RACCOURCISSENT vraiment le chemin : le gain est
// le nombre de pas économisés pour rejoindre la sortie de l'autre côté du
// mur. Le joueur voit les fissures sur ces murs (rendu.js) et passe au
// travers pour les ouvrir (logique.js).
function placerSecrets(grille, rng, nb, depart, sortie) {
  const hauteur = grille.length, largeur = grille[0].length;
  const dSortie = calculerDistances(grille, sortie);
  const candidats = [];
  for (let y = 2; y < hauteur - 2; y++) {
    for (let x = 2; x < largeur - 2; x++) {
      if (grille[y][x] !== MUR) continue;
      const horizontal = grille[y][x - 1] === COULOIR && grille[y][x + 1] === COULOIR;
      const vertical = grille[y - 1][x] === COULOIR && grille[y + 1][x] === COULOIR;
      if (!horizontal && !vertical) continue;
      const dA = horizontal ? dSortie.get(cleCase(x - 1, y)) : dSortie.get(cleCase(x, y - 1));
      const dB = horizontal ? dSortie.get(cleCase(x + 1, y)) : dSortie.get(cleCase(x, y + 1));
      if (dA === undefined || dB === undefined) continue;
      const gain = Math.abs(dA - dB) - 1;   // pas économisés en traversant ici
      if (gain >= 3) candidats.push([x, y, gain]);
    }
  }
  if (candidats.length === 0) return [];
  melanger(rng, candidats);
  candidats.sort((a, b) => b[2] - a[2]);    // les raccourcis les plus rentables d'abord
  return candidats.slice(0, Math.min(nb, candidats.length)).map((c) => [c[0], c[1]]);
}

// Tressage pour le monde courant (le classique ne fait rien).
// Les faux murs (secrets) ne sont PAS ouverts ici : ils restent des murs
// pour le monstre et pour les distances, et ne s'ouvrent que lorsque le
// joueur passe au travers (voir deplacerJoueur dans logique.js).
function adapterGrilleAuMonde(grille, rng, niveau) {
  if (MONDE.tresse) {
    tresserGrille(grille, rng, typeof MONDE.tresse === "number" ? MONDE.tresse : 0.45);
  }
}

// ----------------------------------------------------------------------
// 2) OUTILS : DISTANCES, CHEMINS, VISION
// ----------------------------------------------------------------------
function calculerDistances(grille, depart, arret = null) {
  const arretCle = arret !== null ? cleCase(arret[0], arret[1]) : -1;
  const departCle = cleCase(depart[0], depart[1]);
  const distances = new Map();
  distances.set(departCle, 0);
  const file = [departCle];
  let k = 0;
  while (k < file.length) {
    const courant = file[k++];
    const cx = xDeCle(courant), cy = yDeCle(courant);
    const d = distances.get(courant) + 1;
    for (const [dx, dy] of DIRECTIONS) {
      const voisinCle = cleCase(cx + dx, cy + dy);
      if (!distances.has(voisinCle) && grille[cy + dy][cx + dx] === COULOIR) {
        distances.set(voisinCle, d);
        if (voisinCle === arretCle) return distances;
        file.push(voisinCle);
      }
    }
  }
  return distances;
}

function maxDistances(distances) {
  let meilleure = -1;
  for (const d of distances.values()) if (d > meilleure) meilleure = d;
  return meilleure;
}

function distanceChemin(grille, depart, arrivee, limite) {
  const departCle = cleCase(depart[0], depart[1]);
  const arriveeCle = cleCase(arrivee[0], arrivee[1]);
  if (departCle === arriveeCle) return 0;
  const vus = new Map();
  vus.set(departCle, 0);
  const file = [departCle];
  let k = 0;
  while (k < file.length) {
    const courant = file[k++];
    if (vus.get(courant) >= limite) continue;
    const cx = xDeCle(courant), cy = yDeCle(courant);
    const d = vus.get(courant) + 1;
    for (const [dx, dy] of DIRECTIONS) {
      const voisinCle = cleCase(cx + dx, cy + dy);
      if (!vus.has(voisinCle) && grille[cy + dy][cx + dx] === COULOIR) {
        vus.set(voisinCle, d);
        if (voisinCle === arriveeCle) return d;
        file.push(voisinCle);
      }
    }
  }
  return null;
}

function trouverChemin(distances, cible) {
  let courant = cleCase(cible[0], cible[1]);
  const chemin = [[xDeCle(courant), yDeCle(courant)]];
  while (distances.get(courant) > 0) {
    const cx = xDeCle(courant), cy = yDeCle(courant);
    for (const [dx, dy] of DIRECTIONS) {
      const voisinCle = cleCase(cx + dx, cy + dy);
      if (distances.get(voisinCle) === distances.get(courant) - 1) {
        courant = voisinCle;
        break;
      }
    }
    chemin.push([xDeCle(courant), yDeCle(courant)]);
  }
  chemin.reverse();
  return chemin;
}

function aUneIssueDeSecours(grille, chemin, tailleSuffisante = 12) {
  const n = chemin.length - 1;
  const surLeChemin = new Set(chemin.map(c => cleCase(c[0], c[1])));
  for (let i = 1; i < n; i++) {
    if (2 * i >= n) break;
    const fx = chemin[i][0], fy = chemin[i][1];
    const precedent = cleCase(chemin[i - 1][0], chemin[i - 1][1]);
    const suivant = cleCase(chemin[i + 1][0], chemin[i + 1][1]);
    for (const [dx, dy] of DIRECTIONS) {
      const departCle = cleCase(fx + dx, fy + dy);
      if (grille[fy + dy][fx + dx] !== COULOIR || departCle === precedent || departCle === suivant) continue;
      const vues = new Set([cleCase(fx, fy), departCle]);
      const file = [departCle];
      let k = 0;
      let echappee = false;
      while (k < file.length && !echappee) {
        const courant = file[k++];
        const cx = xDeCle(courant), cy = yDeCle(courant);
        for (const [ddx, ddy] of DIRECTIONS) {
          const voisinCle = cleCase(cx + ddx, cy + ddy);
          if (grille[cy + ddy][cx + ddx] === COULOIR && !vues.has(voisinCle)) {
            if (surLeChemin.has(voisinCle)) { echappee = true; break; }
            vues.add(voisinCle);
            if (vues.size - 1 >= tailleSuffisante) { echappee = true; break; }
            file.push(voisinCle);
          }
        }
      }
      if (echappee) return true;
    }
  }
  return false;
}

function arrondiPython(valeur) {
  const bas = Math.floor(valeur), d = valeur - bas;
  if (d < 0.5) return bas;
  if (d > 0.5) return bas + 1;
  return (bas % 2 === 0) ? bas : bas + 1;   // Python : 0.5 s'arrondit vers l'entier PAIR
}
function ligneDeVueDegagee(grille, x0, y0, x1, y1) {
  const pas = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (pas === 0) return true;
  for (let i = 1; i < pas; i++) {
    const x = arrondiPython(x0 + (x1 - x0) * i / pas);
    const y = arrondiPython(y0 + (y1 - y0) * i / pas);
    if (grille[y][x] === MUR) return false;
  }
  return true;
}

function casesVisibles(grille, cx, cy, rayon) {
  const hauteur = grille.length;
  const largeur = grille[0].length;
  const visibles = new Set();
  for (let y = Math.max(0, cy - rayon); y < Math.min(hauteur, cy + rayon + 1); y++) {
    for (let x = Math.max(0, cx - rayon); x < Math.min(largeur, cx + rayon + 1); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= rayon ** 2) {
        if (ligneDeVueDegagee(grille, cx, cy, x, y)) visibles.add(cleCase(x, y));
      }
    }
  }
  return visibles;
}

function intensiteLumiere(x, y, centreX, centreY, scintillement, rayon = RAYON_VISION) {
  const distance = Math.hypot(x - centreX, y - centreY);
  const t = distance / (rayon + 0.5);
  if (t >= 1) return 0.0;
  return Math.min(1.0, (1 - t * t) * scintillement);
}

