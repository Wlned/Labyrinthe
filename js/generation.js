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

function ligneDeVueDegagee(grille, x0, y0, x1, y1) {
  const pas = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (pas === 0) return true;
  for (let i = 1; i < pas; i++) {
    const x = Math.round(x0 + (x1 - x0) * i / pas);
    const y = Math.round(y0 + (y1 - y0) * i / pas);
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

