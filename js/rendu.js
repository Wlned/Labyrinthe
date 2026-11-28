"use strict";
// ----------------------------------------------------------------------
// 6) AFFICHAGE (canvas)
// ----------------------------------------------------------------------
let canvas = null, ecran = null, monde = null;
let contexteEcran = null, contexteMonde = null;

function dessinerTexte(t, x, y, police, couleur, centre = false, milieu = false) {
  contexteEcran.font = police;
  contexteEcran.fillStyle = css(couleur);
  contexteEcran.textAlign = centre ? "center" : "left";
  contexteEcran.textBaseline = milieu ? "middle" : "top";
  contexteEcran.fillText(t, x, y);
}
function largeurTexte(t, police) {
  contexteEcran.font = police;
  return contexteEcran.measureText(t).width;
}
function rectPlein(ctx, x, y, w, h, couleur, rayon = 0) {
  ctx.fillStyle = css(couleur);
  ctx.beginPath();
  if (rayon > 0 && ctx.roundRect) ctx.roundRect(x, y, w, h, rayon); else ctx.rect(x, y, w, h);
  ctx.fill();
}
function rectContour(ctx, x, y, w, h, couleur, epaisseur = 1, rayon = 0) {
  ctx.strokeStyle = css(couleur);
  ctx.lineWidth = epaisseur;
  ctx.beginPath();
  if (rayon > 0 && ctx.roundRect) ctx.roundRect(x, y, w, h, rayon); else ctx.rect(x, y, w, h);
  ctx.stroke();
}
function cerclePlein(ctx, cx, cy, rayon, couleur) {
  ctx.fillStyle = css(couleur);
  ctx.beginPath();
  ctx.arc(cx, cy, rayon, 0, 2 * Math.PI);
  ctx.fill();
}
function cercleContour(ctx, cx, cy, rayon, couleur, epaisseur = 1) {
  ctx.strokeStyle = css(couleur);
  ctx.lineWidth = epaisseur;
  ctx.beginPath();
  ctx.arc(cx, cy, rayon, 0, 2 * Math.PI);
  ctx.stroke();
}
function segment(ctx, x1, y1, x2, y2, couleur, epaisseur) {
  ctx.strokeStyle = css(couleur);
  ctx.lineWidth = epaisseur;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function dansRect(x, y, rect) {
  return x >= rect[0] && x < rect[0] + rect[2] && y >= rect[1] && y < rect[1] + rect[3];
}

function dessinerMonde(mondeCtx, etat, visibles, maintenant) {
  contexteMonde.fillStyle = css(NOIR);
  contexteMonde.fillRect(0, 0, LARGEUR_VUE_PX, HAUTEUR_VUE_PX);
  const grille = etat.grille;
  const joueur = etat.animJoueur || etat.joueur;
  const monstre = etat.monstre;
  const camX = Math.round(etat.camera.x);
  const camY = Math.round(etat.camera.y);
  const centreX = joueur.x + 0.5;
  const centreY = joueur.y + 0.5;
  const bloc = TAILLE_CASE / SOUS_DIVISION;
  const rayon = etat.rayon;

  const vacillement = 0.03 + 0.10 * etat.intensiteAlerte;
  const scintillement = 1 + vacillement * (0.6 * Math.sin(maintenant / 97) + 0.4 * Math.sin(maintenant / 41));

  const avecMemoire = etat.memoire !== 0;
  const connues = avecMemoire ? etat.explorees : visibles;
  const paletteMur = avecMemoire ? PALETTE_MUR_AVEC : PALETTE_MUR_SANS;
  const paletteSol = avecMemoire ? PALETTE_SOL_AVEC : PALETTE_SOL_SANS;

  const xMin = Math.max(0, Math.floor(camX / TAILLE_CASE));
  const xMax = Math.min(etat.largeur - 1, Math.floor((camX + LARGEUR_VUE_PX) / TAILLE_CASE));
  const yMin = Math.max(0, Math.floor(camY / TAILLE_CASE));
  const yMax = Math.min(etat.hauteur - 1, Math.floor((camY + HAUTEUR_VUE_PX) / TAILLE_CASE));

  for (let y = yMin; y <= yMax; y++) {
    for (let x = xMin; x <= xMax; x++) {
      const caseCle = cleCase(x, y);
      if (!connues.has(caseCle)) continue;
      const palette = grille[y][x] === MUR ? paletteMur : paletteSol;
      const px = x * TAILLE_CASE - camX;
      const py = y * TAILLE_CASE - camY;
      if (visibles.has(caseCle)) {
        for (let sy = 0; sy < SOUS_DIVISION; sy++) {
          for (let sx = 0; sx < SOUS_DIVISION; sx++) {
            const lumiere = intensiteLumiere(x + (sx + 0.5) / SOUS_DIVISION,
                                             y + (sy + 0.5) / SOUS_DIVISION,
                                             centreX, centreY, scintillement, rayon);
            let palier = Math.round(lumiere * NB_PALIERS);
            if (grille[y][x] !== MUR) {
              // texture du sol : légère variation par case
              palier = Math.max(0, Math.min(NB_PALIERS, palier + (((x * 53 + y * 97) % 3) - 1)));
            }
            contexteMonde.fillStyle = css(palette[palier]);
            contexteMonde.fillRect(px + sx * bloc, py + sy * bloc, bloc, bloc);
          }
        }
      } else {
        contexteMonde.fillStyle = css(palette[0]);
        contexteMonde.fillRect(px, py, TAILLE_CASE, TAILLE_CASE);
      }
    }
  }

  // douce lueur chaude autour du joueur
  const lueurX = joueur.x * TAILLE_CASE - camX + TAILLE_CASE / 2;
  const lueurY = joueur.y * TAILLE_CASE - camY + TAILLE_CASE / 2;
  contexteMonde.save();
  contexteMonde.globalCompositeOperation = "lighter";
  const degrade = contexteMonde.createRadialGradient(lueurX, lueurY, 4, lueurX, lueurY, TAILLE_CASE * 2.4);
  degrade.addColorStop(0, "rgba(255, 220, 150, 0.20)");
  degrade.addColorStop(1, "rgba(255, 220, 150, 0)");
  contexteMonde.fillStyle = degrade;
  contexteMonde.fillRect(lueurX - TAILLE_CASE * 2.4, lueurY - TAILLE_CASE * 2.4,
                         TAILLE_CASE * 4.8, TAILLE_CASE * 4.8);
  contexteMonde.restore();

  const sx = etat.sortie[0], sy = etat.sortie[1];
  if (connues.has(cleCase(sx, sy))) {
    const pulsationSortie = 0.5 + 0.5 * Math.sin(maintenant / 300);
    let facteur;
    if (visibles.has(cleCase(sx, sy))) {
      facteur = 0.55 + 0.45 * intensiteLumiere(sx + 0.5, sy + 0.5, centreX, centreY, 1.0, rayon);
      facteur = Math.min(1, facteur + 0.12 * pulsationSortie);
    } else {
      facteur = 0.5;
    }
    const sortieVerrouillee = etat.piecesRestantes > 0;
    const couleurSortie = sortieVerrouillee ? [95, 90, 60] : COULEUR_SORTIE;
    contexteMonde.fillStyle = css(assombrir(couleurSortie, facteur));
    contexteMonde.fillRect(sx * TAILLE_CASE - camX + 3, sy * TAILLE_CASE - camY + 3,
                           TAILLE_CASE - 6, TAILLE_CASE - 6);
    if (sortieVerrouillee) {
      contexteMonde.strokeStyle = css(assombrir(GRIS_CLAIR, facteur));
      contexteMonde.lineWidth = 2;
      contexteMonde.beginPath();
      contexteMonde.arc(sx * TAILLE_CASE - camX + TAILLE_CASE / 2,
                        sy * TAILLE_CASE - camY + TAILLE_CASE / 2, 5, Math.PI, 2 * Math.PI);
      contexteMonde.stroke();
    }
  }

  for (const piece of etat.pieces || []) {
    if (piece.prise || !visibles.has(cleCase(piece.x, piece.y))) continue;
    const lumiere = intensiteLumiere(piece.x + 0.5, piece.y + 0.5, centreX, centreY, 1.0, rayon);
    const couleur = assombrir(COULEUR_SORTIE, Math.max(0.35, lumiere));
    cerclePlein(contexteMonde,
                piece.x * TAILLE_CASE - camX + TAILLE_CASE / 2,
                piece.y * TAILLE_CASE - camY + TAILLE_CASE / 2,
                5, couleur);
    cerclePlein(contexteMonde,
                piece.x * TAILLE_CASE - camX + TAILLE_CASE / 2 - 2,
                piece.y * TAILLE_CASE - camY + TAILLE_CASE / 2 - 2,
                2, assombrir(BLANC, Math.max(0.4, lumiere)));
  }

  for (const m of etat.monstres) {
    if (!visibles.has(cleCase(m.x, m.y))) continue;
    const lumiere = intensiteLumiere(m.x + 0.5, m.y + 0.5, centreX, centreY, 1.0, rayon);
    cerclePlein(contexteMonde,
                m.rx * TAILLE_CASE - camX + TAILLE_CASE / 2,
                m.ry * TAILLE_CASE - camY + TAILLE_CASE / 2,
                TAILLE_CASE / 2 - 2, assombrir(COULEUR_MONSTRE, Math.max(0.3, lumiere)));
  }

  cerclePlein(contexteMonde,
              joueur.x * TAILLE_CASE - camX + TAILLE_CASE / 2,
              joueur.y * TAILLE_CASE - camY + TAILLE_CASE / 2,
              TAILLE_CASE / 2 - 3, COULEUR_JOUEUR);
}

function dessinerAlerte(mondeCtx, etat, maintenant) {
  const intensite = etat.intensiteAlerte;
  const pulsation = 0.5 + 0.5 * Math.sin(maintenant / 1000 * (3 + 7 * intensite));
  const alpha = 255 * (0.2 + 0.8 * intensite) * (0.35 + 0.65 * pulsation);
  const epaisseur = Math.round(6 + 22 * intensite);
  contexteMonde.strokeStyle = "rgba(210, 20, 20, " + (Math.min(255, alpha) / 255) + ")";
  contexteMonde.lineWidth = epaisseur;
  contexteMonde.strokeRect(epaisseur / 2, epaisseur / 2,
                           LARGEUR_VUE_PX - epaisseur, HAUTEUR_VUE_PX - epaisseur);
}

function prefixeBandeau(etat) {
  return (etat.libre ? "Mode libre" : "Niveau " + etat.niveau) + "   |   n° ";
}
function rectangleCodeBandeau(etat) {
  const x = 10 + largeurTexte(prefixeBandeau(etat), POLICES.normale);
  const taille = largeurTexte(etat.code, POLICES.normale);
  return [x, HAUTEUR_VUE_PX + 6, taille + 4, 19];
}
function dessinerBandeau(etat, maintenant) {
  const y = HAUTEUR_VUE_PX;
  const largeur = LARGEUR_FENETRE;
  const intensite = etat.intensiteAlerte;

  const prefixe = prefixeBandeau(etat);
  dessinerTexte(prefixe, 10, y + 6, POLICES.normale, BLANC);
  const xCode = 10 + largeurTexte(prefixe, POLICES.normale);
  dessinerTexte(etat.code, xCode, y + 6, POLICES.normale, BLANC);
  const hauteurCode = 19;
  segment(contexteEcran, xCode, y + 6 + hauteurCode, xCode + largeurTexte(etat.code, POLICES.normale),
          y + 6 + hauteurCode, GRIS_CLAIR, 1);

  dessinerTexte("Temps " + formaterTemps(tempsEcoule(etat, maintenant)), largeur / 2, y + 6,
                POLICES.normale, BLANC, true);

  const aide = "Sons : " + (sonsActifs() ? "oui" : "non") + " (X)   |   M : menu";
  dessinerTexte(aide, largeur - largeurTexte(aide, POLICES.normale) - 10, y + 6, POLICES.normale, GRIS_CLAIR);

  let texteAlerte, couleurAlerte;
  if (etat.piecesRestantes > 0) {
    texteAlerte = "Pièces à ramasser : " + etat.piecesRestantes;
    couleurAlerte = COULEUR_SORTIE;
  }
  else if (intensite >= 0.7) { texteAlerte = "IL EST TOUT PRÈS !"; couleurAlerte = ROUGE_ALERTE; }
  else if (intensite > 0) { texteAlerte = "Une présence rôde dans les couloirs..."; couleurAlerte = ORANGE; }
  else if (etat.monstre === null) { texteAlerte = "Pas de monstre ici : trouve la sortie !"; couleurAlerte = BLANC; }
  else { texteAlerte = "Trouve la sortie, fuis le monstre !"; couleurAlerte = BLANC; }
  if (intensite === 0 && etat.dejaJoue) {
    texteAlerte += "   |   labyrinthe déjà joué : pas de record";
  }
  dessinerTexte(texteAlerte, 10, y + 26, POLICES.normale, couleurAlerte);
}

function afficherBulle(t) {
  const largeur = largeurTexte(t, POLICES.normale) + 24;
  const hauteur = 22 + 14;
  const x = LARGEUR_FENETRE / 2 - largeur / 2, y = 40 - hauteur / 2;
  contexteEcran.fillStyle = "rgba(120, 0, 0, 0.82)";
  contexteEcran.fillRect(x, y, largeur, hauteur);
  dessinerTexte(t, LARGEUR_FENETRE / 2, 40, POLICES.normale, BLANC, true, true);
}

function afficherMessage(policeTitre, titre, sousTitre) {
  contexteEcran.fillStyle = "rgba(0, 0, 0, 0.667)";
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  dessinerTexte(titre, LARGEUR_FENETRE / 2, HAUTEUR_FENETRE / 2 - 20, policeTitre, BLANC, true, true);
  const lignes = Array.isArray(sousTitre) ? sousTitre : [sousTitre];
  for (let i = 0; i < lignes.length; i++) {
    const ligne = lignes[i];
    const t = Array.isArray(ligne) ? ligne[0] : ligne;
    const couleur = Array.isArray(ligne) ? ligne[1] : BLANC;
    dessinerTexte(t, LARGEUR_FENETRE / 2, HAUTEUR_FENETRE / 2 + 25 + 28 * i, POLICES.normale, couleur, true, true);
  }
}

function rectangleLigneCentree(police, t, ecart) {
  const taille = largeurTexte(t, police);
  return [LARGEUR_FENETRE / 2 - taille / 2 - 2, HAUTEUR_FENETRE / 2 + ecart - 11, taille + 4, 22];
}

function dessinerEtoile(ctx, cx, cy, rayon, couleur, remplie = true) {
  const points = [];
  for (let k = 0; k < 10; k++) {
    const r = k % 2 === 0 ? rayon : rayon * 0.45;
    const angle = -Math.PI / 2 + k * Math.PI / 5;
    points.push([Math.round(cx + r * Math.cos(angle)), Math.round(cy + r * Math.sin(angle))]);
  }
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let k = 1; k < 10; k++) ctx.lineTo(points[k][0], points[k][1]);
  ctx.closePath();
  ctx.fillStyle = css(couleur);
  ctx.strokeStyle = css(couleur);
  if (remplie) { ctx.fill(); } else { ctx.lineWidth = 2; ctx.stroke(); }
}
function dessinerEtoiles(cx, cy, rayon, ecart, nbGagnees) {
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * ecart;
    dessinerEtoile(contexteEcran, x, cy, rayon, i < nbGagnees ? OR : GRIS_ETOILE, i < nbGagnees);
  }
}
function formaterEcart(secondes) {
  secondes = Math.abs(secondes);
  return secondes < 60 ? secondes.toFixed(1) + " s" : formaterTemps(secondes);
}
function texteRecord(resultat) {
  if (resultat.libre) return ["Mode libre : le temps n'est pas enregistré.", GRIS_CLAIR];
  if (resultat.dejaJoue) {
    const suite = "(non enregistré : labyrinthe déjà joué)";
    const ecart = resultat.ecart;
    if (ecart === null || ecart === undefined) return ["Labyrinthe déjà joué : résultat non enregistré.", GRIS_CLAIR];
    const dixiemes = Math.round(ecart * 10);
    if (dixiemes < 0) return ["Tu bats ton record de " + formaterEcart(ecart) + " ! " + suite, OR];
    if (dixiemes === 0) return ["Égalité avec ton record " + suite, GRIS_CLAIR];
    return ["À " + formaterEcart(ecart) + " de ton record " + suite, GRIS_CLAIR];
  }
  if (resultat.record) return ["Nouveau record !", OR];
  return ["Meilleur temps : " + formaterTemps(resultat.meilleur), GRIS_CLAIR];
}
function texteMemoireCourt(memoire) {
  if (memoire === 0) return "mémoire : aucune";
  if (memoire === null) return "mémoire : totale";
  return "mémoire : " + memoire + " cases";
}
function resumeLibre(etat) {
  const delai = DELAIS_LIBRES[etat.reglages.monstre];
  return etat.largeur + " x " + etat.hauteur + " cases  |  " + descriptionMonstre(delai)
       + "  |  vue : " + etat.rayon + "  |  " + texteMemoireCourt(etat.memoire);
}

function afficherVictoire(etat) {
  const cx = LARGEUR_FENETRE / 2, cy = HAUTEUR_FENETRE / 2;
  const resultat = etat.resultat;
  contexteEcran.fillStyle = "rgba(0, 0, 0, 0.725)";
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);

  dessinerTexte("BRAVO !", cx, cy - 115, POLICES.titre, BLANC, true, true);

  if (etat.libre) {
    dessinerTexte(resumeLibre(etat), cx, cy - 35, POLICES.normale, GRIS_CLAIR, true, true);
  } else {
    dessinerEtoiles(cx, cy - 35, 26, 70, resultat.etoiles);
  }

  dessinerTexte("Temps : " + formaterTemps(resultat.temps), cx, cy + 25, POLICES.moyenne, BLANC, true, true);

  let [texteRecordTxt, couleurRecord] = texteRecord(resultat);
  if (typeof ligneVictoireDefi === "function") {
    const ligneDefi = ligneVictoireDefi();
    if (ligneDefi !== null) { texteRecordTxt = ligneDefi[0]; couleurRecord = ligneDefi[1]; }
  }
  dessinerTexte(texteRecordTxt, cx, cy + 58, POLICES.normale, couleurRecord, true, true);

  const favori = resultat.favori;
  let texteFavori, couleurFavori;
  if (favori !== null && favori !== undefined) {
    if (resultat.recordFavori) {
      texteFavori = "Nouveau meilleur temps sur ce labyrinthe !"; couleurFavori = OR;
    } else {
      const nom = favori.difficulte ? NOMS_DIFFICULTE[favori.difficulte - 1] : "difficulté non notée";
      texteFavori = "favori : " + nom + "   |   meilleur ici : "
                  + (favori.temps ? formaterTemps(favori.temps) : "—");
      couleurFavori = COULEUR_COEUR;
    }
  } else {
    texteFavori = "J : mettre un cœur (ajouter à tes favoris)";
    couleurFavori = GRIS_CLAIR;
  }
  dessinerTexte(texteFavori, cx, cy + 86, POLICES.normale, couleurFavori, true, true);
  if (favori !== null && favori !== undefined) {
    dessinerCoeur(cx - largeurTexte(texteFavori, POLICES.normale) / 2 - 16, cy + 86, 12, COULEUR_COEUR);
  }

  const texteCode = "Labyrinthe n° " + etat.code;
  dessinerTexte(texteCode, cx, cy + 114, POLICES.normale, GRIS_CLAIR, true, true);
  const rectCode = rectangleLigneCentree(POLICES.normale, texteCode, 114);
  segment(contexteEcran, rectCode[0], rectCode[1] + rectCode[3], rectCode[0] + rectCode[2],
          rectCode[1] + rectCode[3], GRIS_CLAIR, 1);

  let aide1;
  if (etat.libre) aide1 = "R : nouveau labyrinthe   |   L : même labyrinthe   |   P : paramètres";
  else if (etat.niveau < NB_NIVEAUX) aide1 = "Espace : niveau suivant   |   R : nouveau labyrinthe   |   L : même labyrinthe";
  else aide1 = "Tu as terminé tous les niveaux !   R : nouveau labyrinthe   |   L : même labyrinthe";
  const aide2 = "V : voir le parcours   |   F : rejeu animé   |   clic sur le numéro : copier";
  const aide3 = "J : cœur (favori) et difficulté ressentie   |   M : menu";
  const aides = [aide1, aide2, aide3];
  for (let i = 0; i < 3; i++) {
    dessinerTexte(aides[i], cx, cy + 142 + 26 * i, POLICES.normale, BLANC, true, true);
  }
}

// ----------------------------------------------------------------------
// BILAN DE PARCOURS (touches V et F à la fin d'un niveau)
// ----------------------------------------------------------------------
function geometrieBilan(largeur, hauteur) {
  const taille = Math.max(2, Math.min(Math.floor(LARGEUR_VUE_PX / largeur), Math.floor(HAUTEUR_VUE_PX / hauteur)));
  const decalageX = Math.floor((LARGEUR_VUE_PX - largeur * taille) / 2);
  const decalageY = Math.floor((HAUTEUR_VUE_PX - hauteur * taille) / 2);
  return [taille, decalageX, decalageY];
}
function centreBilan(caseTab, taille, decalageX, decalageY) {
  return [decalageX + caseTab[0] * taille + Math.floor(taille / 2),
          decalageY + caseTab[1] * taille + Math.floor(taille / 2)];
}
function epaisseursTraces(taille) {
  return [Math.max(3, Math.round(taille * 0.9)), Math.max(2, Math.round(taille * 0.55)),
          Math.max(2, Math.round(taille * 0.25))];
}
function rayonMarques(taille) {
  return Math.max(Math.floor(taille / 2) + 2, 6);
}
function dessinerTrace(ctx, points, couleur, epaisseur) {
  if (points.length < 2) return;
  ctx.strokeStyle = css(couleur);
  ctx.lineWidth = epaisseur;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  ctx.stroke();
}
function dessinerCroix(ctx, centre, demi, epaisseur) {
  const cx = centre[0], cy = centre[1];
  segment(ctx, cx - demi, cy - demi, cx + demi, cy + demi, BLANC, epaisseur + 4);
  segment(ctx, cx - demi, cy + demi, cx + demi, cy - demi, BLANC, epaisseur + 4);
  segment(ctx, cx - demi, cy - demi, cx + demi, cy + demi, TRACE_MONSTRE, epaisseur);
  segment(ctx, cx - demi, cy + demi, cx + demi, cy - demi, TRACE_MONSTRE, epaisseur);
}
function fondBilan(etat) {
  const grille = etat.grille;
  const largeur = etat.largeur, hauteur = etat.hauteur;
  const [taille, decalageX, decalageY] = geometrieBilan(largeur, hauteur);

  const surface = document.createElement("canvas");
  surface.width = LARGEUR_VUE_PX; surface.height = HAUTEUR_VUE_PX;
  const ctx = surface.getContext("2d");
  ctx.fillStyle = css(NOIR);
  ctx.fillRect(0, 0, LARGEUR_VUE_PX, HAUTEUR_VUE_PX);

  ctx.fillStyle = css(MUR_BILAN);
  ctx.fillRect(decalageX, decalageY, largeur * taille, hauteur * taille);
  for (let y = 0; y < hauteur; y++) {
    let x = 0;
    while (x < largeur) {
      if (grille[y][x] === COULOIR) {
        const debut = x;
        while (x < largeur && grille[y][x] === COULOIR) x++;
        ctx.fillStyle = css(SOL_BILAN);
        ctx.fillRect(decalageX + debut * taille, decalageY + y * taille, (x - debut) * taille, taille);
      } else {
        x++;
      }
    }
  }
  return [surface, taille, decalageX, decalageY];
}
function dessinerSortieEtDepart(ctx, etat, taille, centre) {
  const rayon = rayonMarques(taille);
  const demi = rayon + 3;
  const [sx, sy] = centre(etat.sortie);
  ctx.fillStyle = css(TRACE_COURT);
  ctx.fillRect(sx - demi, sy - demi, 2 * demi, 2 * demi);
  ctx.strokeStyle = css(BLANC);
  ctx.lineWidth = 2;
  ctx.strokeRect(sx - demi, sy - demi, 2 * demi, 2 * demi);
  cercleContour(ctx, centre(etat.traceJoueur[0])[0], centre(etat.traceJoueur[0])[1], rayon + 1, BLANC, 3);
}
function dessinerCroixDepartMonstre(ctx, etat, taille, centre) {
  if (etat.monstre !== null) {
    dessinerCroix(ctx, centre(etat.traceMonstre[0]), Math.max(Math.floor(taille / 2) + 6, 10),
                  Math.max(4, Math.floor(taille / 6)));
  }
}
function construireBilan(etat) {
  const [surface, taille, decalageX, decalageY] = fondBilan(etat);
  const ctx = surface.getContext("2d");
  const centre = (caseTab) => centreBilan(caseTab, taille, decalageX, decalageY);

  const [epaisseurMonstre, epaisseurJoueur, epaisseurCourt] = epaisseursTraces(taille);
  dessinerTrace(ctx, etat.traceMonstre.map(centre), TRACE_MONSTRE, epaisseurMonstre);
  dessinerTrace(ctx, etat.traceJoueur.map(centre), TRACE_JOUEUR, epaisseurJoueur);
  dessinerTrace(ctx, etat.cheminCourt.map(centre), TRACE_COURT, epaisseurCourt);

  dessinerSortieEtDepart(ctx, etat, taille, centre);
  const rayon = rayonMarques(taille);
  const arrivees = [[etat.traceJoueur[etat.traceJoueur.length - 1], TRACE_JOUEUR]];
  if (etat.monstre !== null) {
    arrivees.push([etat.traceMonstre[etat.traceMonstre.length - 1], TRACE_MONSTRE]);
  }
  for (const [caseTab, couleur] of arrivees) {
    const [cx, cy] = centre(caseTab);
    cerclePlein(ctx, cx, cy, rayon, couleur);
    cercleContour(ctx, cx, cy, rayon, BLANC, 2);
  }
  dessinerCroixDepartMonstre(ctx, etat, taille, centre);
  return surface;
}

function dessinerMarque(genre, cx, cy) {
  if (genre === "croix") dessinerCroix(contexteEcran, [cx, cy], 5, 3);
  else if (genre === "disque") cerclePlein(contexteEcran, cx, cy, 6, BLANC);
  else cercleContour(contexteEcran, cx, cy, 6, BLANC, 2);
}
function dessinerLegendeMarques(police, x, y, elements) {
  for (const [nom, genre] of elements) {
    const demi = genre === "croix" ? 9 : 7;
    dessinerMarque(genre, x + demi, y + 9);
    dessinerTexte(nom, x + 2 * demi + 8, y, police, BLANC);
    x += 2 * demi + 8 + largeurTexte(nom, police) + 24;
  }
}
function texteTouchesBilan(etat) {
  let touches = "V : retour  |  F : rejeu  |  R : nouveau labyrinthe  |  L : même labyrinthe";
  if (etat.libre) touches += "  |  P : paramètres";
  touches += "  |  M : menu";
  if (etat.statut === "gagne" && etat.niveau < NB_NIVEAUX) touches += "  |  Espace : niveau suivant";
  return touches;
}
function dessinerBilan(police, etat) {
  if (etat.bilanVue === "rejeu") {
    dessinerRejeu(police, etat);
    return;
  }
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  if (!etat.surfacesBilan.parcours) etat.surfacesBilan.parcours = construireBilan(etat);
  contexteEcran.drawImage(etat.surfacesBilan.parcours, 0, 0);

  const y = HAUTEUR_VUE_PX;
  const ligne1 = y + 5, ligne2 = y + 24, ligne3 = y + 43;
  const largeur = LARGEUR_FENETRE;
  const aUnMonstre = etat.monstre !== null;

  let x = 14;
  const elements = [
    [TRACE_JOUEUR, "Ton parcours (" + (etat.traceJoueur.length - 1) + " pas)"],
    [TRACE_COURT, "Plus court chemin (" + (etat.cheminCourt.length - 1) + " pas)"],
  ];
  if (aUnMonstre) elements.push([TRACE_MONSTRE, "Parcours du monstre (" + (etat.traceMonstre.length - 1) + " pas)"]);
  for (const [couleur, t] of elements) {
    segment(contexteEcran, x, ligne1 + 8, x + 28, ligne1 + 8, couleur, 5);
    dessinerTexte(t, x + 36, ligne1, police, BLANC);
    x += 36 + largeurTexte(t, police) + 26;
  }

  const marques = [["départ", "anneau"]];
  if (aUnMonstre) marques.push(["départ du monstre", "croix"]);
  marques.push(["position finale", "disque"]);
  dessinerLegendeMarques(police, 14, ligne2, marques);

  dessinerTexte(texteTouchesBilan(etat), 14, ligne3, police, GRIS_CLAIR);
  const code = "Labyrinthe n° " + etat.code;
  dessinerTexte(code, largeur - 14 - largeurTexte(code, police), ligne3, police, GRIS_CLAIR);
}

// ----------------------------------------------------------------------
// REJEU ANIMÉ DU BILAN (touche F)
// ----------------------------------------------------------------------
function vitesseProposee(dureeMs) {
  return Math.max(1.0, Math.min(100.0, (dureeMs / 1000) / DUREE_REJEU_CIBLE));
}
function texteVitesse(vitesse) {
  return "×" + (vitesse < 10 ? vitesse.toFixed(1) : Math.round(vitesse));
}
function rectanglesRejeu() {
  const y = HAUTEUR_VUE_PX;
  return {
    barre: [14, y + 4, LARGEUR_FENETRE - 28, 14],
    pause: [14, y + 22, 34, 20],
    debut: [54, y + 22, 34, 20],
    curseur: [LARGEUR_FENETRE - 14 - 40 - 8 - 240, y + 22, 240, 20],
  };
}
function preparerRejeu(etat, maintenant) {
  const [fond, taille, decalageX, decalageY] = fondBilan(etat);
  const dernierMonstre = etat.tempsMonstre.length ? etat.tempsMonstre[etat.tempsMonstre.length - 1] : 0;
  const duree = Math.max(1, etat.fin !== null ? (etat.fin - etat.debut) : 0,
                         etat.tempsJoueur[etat.tempsJoueur.length - 1], dernierMonstre);
  etat.rejeu = {
    fond: fond,
    geom: [taille, decalageX, decalageY],
    calqueMonstre: document.createElement("canvas"),
    calqueJoueur: document.createElement("canvas"),
    duree: duree,
    t: 0.0,
    vitesse: vitesseProposee(duree),
    pause: false,
    dernierTick: maintenant,
    iJoueur: 0,
    iMonstre: 0,
    glisse: null,
  };
  etat.rejeu.calqueMonstre.width = LARGEUR_VUE_PX; etat.rejeu.calqueMonstre.height = HAUTEUR_VUE_PX;
  etat.rejeu.calqueJoueur.width = LARGEUR_VUE_PX; etat.rejeu.calqueJoueur.height = HAUTEUR_VUE_PX;
  return etat.rejeu;
}
function placerRejeu(etat) {
  const rejeu = etat.rejeu;
  const [taille, decalageX, decalageY] = rejeu.geom;
  const [epaisseurMonstre, epaisseurJoueur] = epaisseursTraces(taille);
  const calques = [
    ["iMonstre", etat.tempsMonstre, etat.traceMonstre, rejeu.calqueMonstre, TRACE_MONSTRE, epaisseurMonstre],
    ["iJoueur", etat.tempsJoueur, etat.traceJoueur, rejeu.calqueJoueur, TRACE_JOUEUR, epaisseurJoueur],
  ];
  for (const [cle, temps, trace, calque, couleur, epaisseur] of calques) {
    const ctx = calque.getContext("2d");
    const n = Math.min(temps.length, trace.length);
    if (n === 0) continue;
    let cible = bisectDroite(temps, rejeu.t, n) - 1;
    if (cible < 0) cible = 0;
    if (cible < rejeu[cle]) {
      ctx.clearRect(0, 0, LARGEUR_VUE_PX, HAUTEUR_VUE_PX);
      rejeu[cle] = 0;
    }
    for (let i = rejeu[cle]; i < cible; i++) {
      const p1 = centreBilan(trace[i], taille, decalageX, decalageY);
      const p2 = centreBilan(trace[i + 1], taille, decalageX, decalageY);
      segment(ctx, p1[0], p1[1], p2[0], p2[1], couleur, epaisseur);
      if (epaisseur >= 3) cerclePlein(ctx, p2[0], p2[1], Math.floor(epaisseur / 2), couleur);
    }
    rejeu[cle] = cible;
  }
}
function bisectDroite(temps, valeur, n) {
  let bas = 0, haut = n;
  while (bas < haut) {
    const milieu = Math.floor((bas + haut) / 2);
    if (temps[milieu] <= valeur) bas = milieu + 1; else haut = milieu;
  }
  return bas;
}
function avancerRejeu(etat, maintenant) {
  const rejeu = etat.rejeu;
  if (rejeu === null) return;
  const ecoule = Math.min(250, Math.max(0, maintenant - rejeu.dernierTick));
  rejeu.dernierTick = maintenant;
  if (!rejeu.pause && rejeu.glisse !== "temps") {
    rejeu.t = Math.min(rejeu.duree, rejeu.t + ecoule * rejeu.vitesse);
    if (rejeu.t >= rejeu.duree) rejeu.pause = true;
  }
  placerRejeu(etat);
}
function demarrerRejeu(etat, maintenant) {
  const rejeu = etat.rejeu || preparerRejeu(etat, maintenant);
  rejeu.t = 0.0;
  rejeu.pause = false;
  rejeu.dernierTick = maintenant;
  rejeu.glisse = null;
  placerRejeu(etat);
}
function basculerPauseRejeu(etat, maintenant) {
  const rejeu = etat.rejeu;
  if (rejeu === null) return;
  if (rejeu.pause && rejeu.t >= rejeu.duree) demarrerRejeu(etat, maintenant);
  else { rejeu.pause = !rejeu.pause; rejeu.dernierTick = maintenant; }
}
function changerVitesseRejeu(etat, facteur) {
  if (etat.rejeu !== null) {
    etat.rejeu.vitesse = Math.max(VITESSE_REJEU_MIN, Math.min(VITESSE_REJEU_MAX, etat.rejeu.vitesse * facteur));
  }
}
function allerAInstantRejeu(etat, fraction) {
  const rejeu = etat.rejeu;
  rejeu.t = Math.max(0.0, Math.min(1.0, fraction)) * rejeu.duree;
  placerRejeu(etat);
}
function dessinerPoint(cx, cy, rayon, couleur) {
  cerclePlein(contexteEcran, cx, cy, rayon, couleur);
  cercleContour(contexteEcran, cx, cy, rayon, BLANC, 2);
}
function dessinerRejeu(police, etat) {
  const rejeu = etat.rejeu || preparerRejeu(etat, Math.round(performance.now()));
  const [taille, decalageX, decalageY] = rejeu.geom;
  const centre = (caseTab) => centreBilan(caseTab, taille, decalageX, decalageY);

  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  contexteEcran.drawImage(rejeu.fond, 0, 0);
  contexteEcran.drawImage(rejeu.calqueMonstre, 0, 0);
  contexteEcran.drawImage(rejeu.calqueJoueur, 0, 0);
  dessinerSortieEtDepart(contexteEcran, etat, taille, centre);

  const rayon = rayonMarques(taille);
  if (etat.monstre !== null && etat.traceMonstre.length) {
    const i = Math.min(rejeu.iMonstre, etat.traceMonstre.length - 1);
    const [cx, cy] = centre(etat.traceMonstre[i]);
    dessinerPoint(cx, cy, rayon, TRACE_MONSTRE);
  }
  const ij = Math.min(rejeu.iJoueur, etat.traceJoueur.length - 1);
  const [cxj, cyj] = centre(etat.traceJoueur[ij]);
  dessinerPoint(cxj, cyj, rayon, TRACE_JOUEUR);
  dessinerCroixDepartMonstre(contexteEcran, etat, taille, centre);

  dessinerCommandesRejeu(police, etat, rejeu);
}
function dessinerCommandesRejeu(police, etat, rejeu) {
  const y = HAUTEUR_VUE_PX;
  const zones = rectanglesRejeu();

  const barre = zones.barre;
  const fraction = rejeu.t / rejeu.duree;
  rectPlein(contexteEcran, barre[0], barre[1], barre[2], barre[3], [55, 55, 68], 6);
  if (fraction > 0) {
    rectPlein(contexteEcran, barre[0], barre[1], Math.max(6, Math.round(barre[2] * fraction)), barre[3], VERT, 6);
  }
  cerclePlein(contexteEcran, barre[0] + Math.round(barre[2] * fraction), barre[1] + barre[3] / 2, 8, BLANC);

  for (const zone of [zones.pause, zones.debut]) {
    rectPlein(contexteEcran, zone[0], zone[1], zone[2], zone[3], [60, 60, 74], 6);
    rectContour(contexteEcran, zone[0], zone[1], zone[2], zone[3], [110, 110, 128], 1, 6);
  }
  let cx = zones.pause[0] + zones.pause[2] / 2, cy = zones.pause[1] + zones.pause[3] / 2;
  if (rejeu.pause) {
    contexteEcran.fillStyle = css(BLANC);
    contexteEcran.beginPath();
    contexteEcran.moveTo(cx - 5, cy - 7);
    contexteEcran.lineTo(cx - 5, cy + 7);
    contexteEcran.lineTo(cx + 7, cy);
    contexteEcran.closePath();
    contexteEcran.fill();
  } else {
    contexteEcran.fillStyle = css(BLANC);
    contexteEcran.fillRect(cx - 6, cy - 7, 4, 14);
    contexteEcran.fillRect(cx + 2, cy - 7, 4, 14);
  }
  cx = zones.debut[0] + zones.debut[2] / 2; cy = zones.debut[1] + zones.debut[3] / 2;
  contexteEcran.fillStyle = css(BLANC);
  contexteEcran.fillRect(cx - 8, cy - 7, 3, 14);
  contexteEcran.beginPath();
  contexteEcran.moveTo(cx + 7, cy - 7);
  contexteEcran.lineTo(cx + 7, cy + 7);
  contexteEcran.lineTo(cx - 4, cy);
  contexteEcran.closePath();
  contexteEcran.fill();

  const tempsTxt = formaterTemps(rejeu.t / 1000) + " / " + formaterTemps(rejeu.duree / 1000);
  dessinerTexte(tempsTxt, zones.debut[0] + zones.debut[2] + 14, y + 24, police, BLANC);

  const nom = "Vitesse";
  const largeurNom = largeurTexte(nom, police);
  dessinerTexte(nom, zones.curseur[0] - 8 - largeurNom, y + 24, police, GRIS_CLAIR);
  dessinerCurseur(creerCurseur(zones.curseur, VITESSE_REJEU_MIN, VITESSE_REJEU_MAX, rejeu.vitesse, true));
  dessinerTexte(texteVitesse(rejeu.vitesse), zones.curseur[0] + zones.curseur[2] + 8, y + 24, police, BLANC);

  const touches = "F : retour  |  Entrée : pause  |  flèches : vitesse  |  Retour arrière : début  |  V : fermer  |  M : menu";
  dessinerTexte(touches, 14, y + 43, police, GRIS_CLAIR);
  const code = "Labyrinthe n° " + etat.code;
  dessinerTexte(code, LARGEUR_FENETRE - 14 - largeurTexte(code, police), y + 43, police, GRIS_CLAIR);
}

// ----------------------------------------------------------------------
// CURSEUR RÉGLABLE (à la souris)
// ----------------------------------------------------------------------
function creerCurseur(rect, minimum, maximum, valeur, logarithmique = false) {
  return { rect: rect, min: minimum, max: maximum, valeur: valeur, log: logarithmique };
}
function curseurPiste(curseur) {
  return [curseur.rect[0] + 8, curseur.rect[0] + curseur.rect[2] - 8];
}
function curseurFraction(curseur) {
  const mini = curseur.min, maxi = curseur.max;
  const valeur = Math.max(mini, Math.min(maxi, curseur.valeur));
  if (maxi === mini) return 0.0;
  if (curseur.log) return Math.log(valeur / mini) / Math.log(maxi / mini);
  return (valeur - mini) / (maxi - mini);
}
function valeurDuCurseurEn(curseur, x) {
  const [debut, fin] = curseurPiste(curseur);
  const fraction = Math.max(0.0, Math.min(1.0, (x - debut) / (fin - debut)));
  const mini = curseur.min, maxi = curseur.max;
  if (curseur.log) return mini * Math.pow(maxi / mini, fraction);
  return mini + (maxi - mini) * fraction;
}
function dessinerCurseur(curseur, crans = null) {
  const [debut, fin] = curseurPiste(curseur);
  const y = curseur.rect[1] + curseur.rect[3] / 2;
  const xBouton = debut + Math.round(curseurFraction(curseur) * (fin - debut));
  segment(contexteEcran, debut, y, fin, y, [90, 90, 105], 4);
  if (crans !== null && crans > 1) {
    for (let k = 0; k < crans; k++) {
      const xCran = debut + Math.round(k * (fin - debut) / (crans - 1));
      segment(contexteEcran, xCran, y - 6, xCran, y + 6, [120, 120, 138], 2);
    }
  }
  segment(contexteEcran, debut, y, xBouton, y, VERT, 4);
  cerclePlein(contexteEcran, xBouton, y, 7, BLANC);
}

// ----------------------------------------------------------------------

// ----------------------------------------------------------------------
// 6 bis) AMBIANCE : VIGNETTE ET CONFETTIS
// ----------------------------------------------------------------------
function dessinerVignette(ctx) {
  const cx = LARGEUR_VUE_PX / 2, cy = HAUTEUR_VUE_PX / 2;
  const degrade = ctx.createRadialGradient(cx, cy, HAUTEUR_VUE_PX * 0.42, cx, cy, LARGEUR_VUE_PX * 0.72);
  degrade.addColorStop(0, "rgba(0, 0, 0, 0)");
  degrade.addColorStop(1, "rgba(0, 0, 0, 0.42)");
  ctx.fillStyle = degrade;
  ctx.fillRect(0, 0, LARGEUR_VUE_PX, HAUTEUR_VUE_PX);
}

const COULEURS_CONFETTIS = [[250, 205, 50], [60, 200, 90], [80, 140, 240],
                            [235, 80, 130], [240, 150, 50], [240, 240, 240]];
function creerConfettis() {
  const confettis = [];
  for (let i = 0; i < 90; i++) {
    confettis.push({
      x0: Math.random() * LARGEUR_FENETRE,
      y0: -20 - Math.random() * 80,
      vx: (Math.random() - 0.5) * 60,
      vy: 70 + Math.random() * 100,
      taille: 4 + Math.random() * 5,
      couleur: COULEURS_CONFETTIS[i % COULEURS_CONFETTIS.length],
      depart: Math.round(performance.now()) + Math.random() * 400,
      balance: 2 + Math.random() * 4,
    });
  }
  return confettis;
}
function dessinerConfettis(confettis, maintenant) {
  for (const c of confettis) {
    const t = (maintenant - c.depart) / 1000;
    if (t < 0 || t > 3.2) continue;
    const x = c.x0 + c.vx * t + Math.sin(t * c.balance) * 14;
    const y = c.y0 + c.vy * t;
    contexteEcran.globalAlpha = Math.max(0, 1 - t / 3.2);
    contexteEcran.fillStyle = css(c.couleur);
    contexteEcran.save();
    contexteEcran.translate(x, y);
    contexteEcran.rotate(t * c.balance);
    contexteEcran.fillRect(-c.taille / 2, -c.taille / 4, c.taille, c.taille / 2);
    contexteEcran.restore();
  }
  contexteEcran.globalAlpha = 1.0;
}
