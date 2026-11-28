"use strict";
// 7) AFFICHAGE DU MENU
// ----------------------------------------------------------------------
const TAILLE_CASE_MENU = 100;
const ECART_COLONNES_MENU = 14;
const ECART_LIGNES_MENU = 40;
const Y_PREMIERE_LIGNE_MENU = 140;

const SECTIONS_MENU = [
  [1, "Niveaux faciles"],
  [NB_NIVEAUX_FACILES + 1, "Niveaux classiques"],
  [NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES + 1, "Niveaux extrêmes"],
];
function titreDeSection(numero) {
  const sections = sectionsDuMonde();
  for (let i = 0; i < sections.length; i++) {
    if (numero === sections[i][0]) {
      const debut = sections[i][0];
      const fin = i + 1 < sections.length ? sections[i + 1][0] - 1 : nbNiveaux();
      return sections[i][1] + " (" + debut + " à " + fin + ")";
    }
  }
  return null;
}
// Les boutons optionnels du bas, placés de gauche à droite selon
// ceux que le monde autorise (mode libre, favoris, entrer un numéro)
// plus le défi à deux quand la page le propose.
function boutonsMenu() {
  const boutons = ["mondes"];
  if (MONDE.aLibre) boutons.push("libre");
  if (MONDE.aFavoris) boutons.push("favoris");
  if (MONDE.aCodes) boutons.push("code");
  if (typeof defiDisponible === "function" && defiDisponible()) boutons.push("defi");
  return boutons;
}
function geometrieBoutonsMenu() {
  const nombre = boutonsMenu().length;
  if (nombre <= 3) return [230, 238];
  if (nombre === 4) return [180, 193];
  return [150, 160];
}
function rectangleBoutonMenu(cle) {
  const boutons = boutonsMenu();
  const rang = boutons.indexOf(cle);
  if (rang < 0) return null;
  const [largeur, pas] = geometrieBoutonsMenu();
  return [14 + rang * pas, 566, largeur, 34];
}
function rectangleBoutonLibre() { return rectangleBoutonMenu("libre") || [-1, -1, 0, 0]; }
function rectangleBoutonFavoris() { return rectangleBoutonMenu("favoris") || [-1, -1, 0, 0]; }
function rectangleBoutonCode() { return rectangleBoutonMenu("code") || [-1, -1, 0, 0]; }
function rectangleBoutonMondes() { return rectangleBoutonMenu("mondes") || [-1, -1, 0, 0]; }
function rectangleBoutonEffacer() {
  const [largeur] = geometrieBoutonsMenu();
  return [LARGEUR_FENETRE - 14 - largeur, 566, largeur, 34];
}
function rectangleNiveau(numero) {
  const ligne = Math.floor((numero - 1) / COLONNES_MENU);
  const colonne = (numero - 1) % COLONNES_MENU;
  const largeurTotale = COLONNES_MENU * TAILLE_CASE_MENU + (COLONNES_MENU - 1) * ECART_COLONNES_MENU;
  const x0 = Math.floor((LARGEUR_FENETRE - largeurTotale) / 2);
  const x = x0 + colonne * (TAILLE_CASE_MENU + ECART_COLONNES_MENU);
  const y = Y_PREMIERE_LIGNE_MENU + ligne * (TAILLE_CASE_MENU + ECART_LIGNES_MENU);
  return [x, y, TAILLE_CASE_MENU, TAILLE_CASE_MENU];
}
function descriptionMonstre(delai) {
  if (delai === null) return "pas de monstre";
  if (delai >= 1000) return "monstre très lent";
  if (delai < 200) return "monstre très rapide";
  const ecart = DELAI_MONSTRE_INIT - DELAI_MONSTRE_MIN;
  if (ecart <= 0) return "monstre moyen";
  const rapport = (delai - DELAI_MONSTRE_MIN) / ecart;
  if (rapport >= 0.66) return "monstre lent";
  if (rapport >= 0.33) return "monstre moyen";
  return "monstre rapide";
}

function dessinerCadenas(cx, cy) {
  const couleur = [110, 110, 125];
  rectPlein(contexteEcran, cx - 11, cy - 4, 22, 16, couleur, 3);
  contexteEcran.strokeStyle = css(couleur);
  contexteEcran.lineWidth = 3;
  contexteEcran.beginPath();
  contexteEcran.arc(cx, cy - 4, 7, Math.PI, 2 * Math.PI);
  contexteEcran.stroke();
}
function dessinerCoche(cx, cy) {
  segment(contexteEcran, cx - 12, cy, cx - 4, cy + 9, VERT, 4);
  segment(contexteEcran, cx - 4, cy + 9, cx + 12, cy - 9, VERT, 4);
}
function dessinerCoeur(cx, cy, taille, couleur, rempli = true) {
  const r = Math.floor(taille / 2);
  if (rempli) {
    cerclePlein(contexteEcran, cx - r, cy - r / 2, r, couleur);
    cerclePlein(contexteEcran, cx + r, cy - r / 2, r, couleur);
    contexteEcran.fillStyle = css(couleur);
    contexteEcran.beginPath();
    contexteEcran.moveTo(cx - 2 * r, cy - r / 2 + 2);
    contexteEcran.lineTo(cx + 2 * r, cy - r / 2 + 2);
    contexteEcran.lineTo(cx, cy + taille);
    contexteEcran.closePath();
    contexteEcran.fill();
  } else {
    cercleContour(contexteEcran, cx - r, cy - r / 2, r, couleur, 2);
    cercleContour(contexteEcran, cx + r, cy - r / 2, r, couleur, 2);
    contexteEcran.strokeStyle = css(couleur);
    contexteEcran.lineWidth = 2;
    contexteEcran.beginPath();
    contexteEcran.moveTo(cx - 2 * r, cy - r / 2 + 2);
    contexteEcran.lineTo(cx + 2 * r, cy - r / 2 + 2);
    contexteEcran.lineTo(cx, cy + taille);
    contexteEcran.closePath();
    contexteEcran.stroke();
  }
}

function rectanglesConfirmation() {
  const panneau = [Math.floor((LARGEUR_FENETRE - 600) / 2), Math.floor((HAUTEUR_FENETRE - 250) / 2), 600, 250];
  const boutonNon = [panneau[0] + 50, panneau[1] + 150, 220, 44];
  const boutonOui = [panneau[0] + 600 - 50 - 220, panneau[1] + 150, 220, 44];
  return [panneau, boutonNon, boutonOui];
}
function dessinerConfirmation(choix) {
  contexteEcran.fillStyle = "rgba(0, 0, 0, 0.745)";
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);

  const [panneau, boutonNon, boutonOui] = rectanglesConfirmation();
  rectPlein(contexteEcran, panneau[0], panneau[1], panneau[2], panneau[3], [30, 32, 50], 14);
  rectContour(contexteEcran, panneau[0], panneau[1], panneau[2], panneau[3], ROUGE_ALERTE, 3, 14);

  dessinerTexte("Effacer la progression ?", panneau[0] + panneau[2] / 2, panneau[1] + 42,
                POLICES.moyenne, BLANC, true, true);
  const lignes = ["Niveaux terminés, records, étoiles et favoris seront perdus.", "Cette action est définitive."];
  for (let i = 0; i < 2; i++) {
    dessinerTexte(lignes[i], panneau[0] + panneau[2] / 2, panneau[1] + 92 + 24 * i,
                  POLICES.normale, i === 1 ? BLANC : GRIS_CLAIR, true, true);
  }
  for (const [rect, nom, fond, cle] of [[boutonNon, "Non, garder", BLEU_NIVEAU, "non"],
                                        [boutonOui, "Oui, effacer", [140, 30, 40], "oui"]]) {
    rectPlein(contexteEcran, rect[0], rect[1], rect[2], rect[3], fond, 10);
    if (choix === cle) rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], OR, 4, 10);
    dessinerTexte(nom, rect[0] + rect[2] / 2, rect[1] + rect[3] / 2, POLICES.normale, BLANC, true, true);
  }
  dessinerTexte("O : oui   |   N ou Échap : non   |   flèches : choisir, Entrée : valider",
                panneau[0] + panneau[2] / 2, panneau[1] + panneau[3] - 22, POLICES.petite, GRIS_CLAIR, true, true);
}

function dessinerMenu(progression, selection, refus, confirmation = null, message = null) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const termines = terminesDuMonde();
  const records = recordsDuMonde();
  const debloque = niveauDebloqueMax(termines);
  const milieu = LARGEUR_FENETRE / 2;

  const titre = estMondeClassique() ? "LABYRINTHE" : "LABYRINTHE — " + MONDE.nom.toUpperCase();
  dessinerTexte(titre, milieu, 60, POLICES.titre, BLANC, true, true);

  for (let numero = 1; numero <= nbNiveaux(); numero++) {
    const rect = rectangleNiveau(numero);
    const nomSection = titreDeSection(numero);
    if (nomSection !== null) {
      dessinerTexte(nomSection, rect[0], rect[1] - 26, POLICES.normale, GRIS_CLAIR);
    }
    const verrouille = numero > debloque;
    const fait = termines.has(numero);
    const fond = verrouille ? GRIS_VERROU : BLEU_NIVEAU;
    const couleurNumero = verrouille ? [90, 90, 105] : BLANC;

    rectPlein(contexteEcran, rect[0], rect[1], rect[2], rect[3], fond, 10);
    if (numero === selection) rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], OR, 4, 10);

    let hauteurChiffre;
    if (verrouille) hauteurChiffre = rect[1] + 28;
    else if (records[numero]) hauteurChiffre = rect[1] + 26;
    else if (fait) hauteurChiffre = rect[1] + 30;
    else hauteurChiffre = rect[1] + 50;
    dessinerTexte(String(numero), rect[0] + rect[2] / 2, hauteurChiffre, POLICES.numero, couleurNumero, true, true);

    if (verrouille) dessinerCadenas(rect[0] + rect[2] / 2, rect[1] + 72);
    else if (records[numero]) {
      dessinerEtoiles(rect[0] + rect[2] / 2, rect[1] + 62, 10, 26, records[numero].etoiles);
      const tempsTxt = formaterTemps(records[numero].temps);
      dessinerTexte(tempsTxt, rect[0] + rect[2] / 2, rect[1] + 86, POLICES.petite, GRIS_CLAIR, true, true);
    } else if (fait) {
      dessinerCoche(rect[0] + rect[2] / 2, rect[1] + 74);
    }
  }

  let info, couleurInfo;
  if (selection > debloque) {
    info = "Niveau " + selection + " verrouillé : termine d'abord le niveau " + (selection - 1) + ".";
    couleurInfo = refus ? ROUGE_ALERTE : GRIS_CLAIR;
  } else {
    const [largeur, hauteur, delai] = parametresNiveau(selection);
    info = "Niveau " + selection + " : labyrinthe " + largeur + " x " + hauteur + ", " + descriptionMonstre(delai);
    if (records[selection]) info += "   |   Meilleur : " + formaterTemps(records[selection].temps);
    couleurInfo = BLANC;
  }
  dessinerTexte(message !== null ? message[0] : info, milieu, 542, POLICES.normale,
                message !== null ? message[1] : couleurInfo, true, true);

  dessinerTexte("Niveaux terminés : " + termines.size + " / " + nbNiveaux(), milieu, 620,
                POLICES.normale, GRIS_CLAIR, true, true);

  let aide = "Clic ou Entrée : jouer";
  if (MONDE.aCodes) aide += "   |   C : un numéro";
  if (MONDE.aFavoris) aide += "   |   F : favoris";
  if (MONDE.aLibre) aide += "   |   L : mode libre";
  if (typeof defiDisponible === "function" && defiDisponible()) aide += "   |   D : défi à deux";
  aide += "   |   Suppr : effacer   |   M : mondes";
  dessinerTexte(aide, milieu, HAUTEUR_FENETRE - 12, POLICES.petite, GRIS_CLAIR, true, true);

  const mondes = rectangleBoutonMondes();
  rectPlein(contexteEcran, mondes[0], mondes[1], mondes[2], mondes[3], [40, 58, 110], 8);
  rectContour(contexteEcran, mondes[0], mondes[1], mondes[2], mondes[3], [196, 160, 84], 2, 8);
  dessinerTexte("Mondes", mondes[0] + mondes[2] / 2, mondes[1] + mondes[3] / 2, POLICES.normale, BLANC, true, true);

  const libre = rectangleBoutonLibre();
  if (MONDE.aLibre) {
    rectPlein(contexteEcran, libre[0], libre[1], libre[2], libre[3], [40, 58, 110], 8);
    rectContour(contexteEcran, libre[0], libre[1], libre[2], libre[3], [84, 112, 196], 2, 8);
    dessinerTexte("Mode libre", libre[0] + libre[2] / 2, libre[1] + libre[3] / 2, POLICES.normale, BLANC, true, true);
  }

  if (MONDE.aFavoris) {
    const favoris = rectangleBoutonFavoris();
    rectPlein(contexteEcran, favoris[0], favoris[1], favoris[2], favoris[3], [40, 58, 110], 8);
    rectContour(contexteEcran, favoris[0], favoris[1], favoris[2], favoris[3], COULEUR_COEUR, 2, 8);
    const nbFavoris = Object.keys(progression.favoris || {}).length;
    const texteFavoris = "Favoris (" + nbFavoris + ")";
    const largeurFavoris = largeurTexte(texteFavoris, POLICES.normale);
    dessinerTexte(texteFavoris, favoris[0] + favoris[2] / 2, favoris[1] + favoris[3] / 2, POLICES.normale, BLANC, true, true);
    dessinerCoeur(favoris[0] + favoris[2] / 2 - largeurFavoris / 2 - 18, favoris[1] + favoris[3] / 2, 12, COULEUR_COEUR);
  }

  if (MONDE.aCodes) {
    const boutonCode = rectangleBoutonCode();
    rectPlein(contexteEcran, boutonCode[0], boutonCode[1], boutonCode[2], boutonCode[3], [40, 58, 110], 8);
    rectContour(contexteEcran, boutonCode[0], boutonCode[1], boutonCode[2], boutonCode[3], [84, 112, 196], 2, 8);
    dessinerTexte("Entrer un numéro", boutonCode[0] + boutonCode[2] / 2, boutonCode[1] + boutonCode[3] / 2,
                  POLICES.normale, BLANC, true, true);
  }

  if (boutonsMenu().indexOf("defi") >= 0) {
    const boutonDefi = rectangleBoutonMenu("defi");
    rectPlein(contexteEcran, boutonDefi[0], boutonDefi[1], boutonDefi[2], boutonDefi[3], [40, 58, 110], 8);
    rectContour(contexteEcran, boutonDefi[0], boutonDefi[1], boutonDefi[2], boutonDefi[3], COULEUR_ADVERSAIRE, 2, 8);
    dessinerTexte("Défi à deux", boutonDefi[0] + boutonDefi[2] / 2, boutonDefi[1] + boutonDefi[3] / 2,
                  POLICES.normale, BLANC, true, true);
  }

  const bouton = rectangleBoutonEffacer();
  rectPlein(contexteEcran, bouton[0], bouton[1], bouton[2], bouton[3], [42, 42, 54], 8);
  rectContour(contexteEcran, bouton[0], bouton[1], bouton[2], bouton[3], [84, 84, 100], 2, 8);
  dessinerTexte("Effacer la progression", bouton[0] + bouton[2] / 2, bouton[1] + bouton[3] / 2,
                POLICES.normale, GRIS_CLAIR, true, true);

  if (confirmation !== null) dessinerConfirmation(confirmation);
}

// ----------------------------------------------------------------------
// ENTRER UN NUMÉRO, FAVORIS, COPIER UN NUMÉRO
// ----------------------------------------------------------------------
function dessinerSaisie(saisie, maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("Jouer un labyrinthe dont tu connais le numéro", milieu, 120, POLICES.moyenne, BLANC, true, true);
  dessinerTexte("Un ami peut te communiquer le numéro d'un de ses labyrinthes préférés.",
                milieu, 158, POLICES.normale, GRIS_CLAIR, true, true);

  const texte = saisie.texte + (Math.floor(maintenant / 500) % 2 === 0 ? "_" : "");
  dessinerTexte(texte.trim() === "" ? "_" : texte, milieu, 250, POLICES.grand, BLANC, true, true);
  segment(contexteEcran, milieu - 260, 300, milieu + 260, 300, GRIS_CLAIR, 2);

  const decode = decoderCode(saisie.texte);
  if (decode !== null) {
    const info = decode.libre
      ? ("Mode libre " + decode.largeur + " x " + decode.hauteur + " — Entrée pour jouer")
      : ("Niveau " + decode.niveau + " — Entrée pour jouer");
    dessinerTexte(info, milieu, 340, POLICES.normale, VERT, true, true);
  } else if (saisie.erreur !== null) {
    dessinerTexte(saisie.erreur, milieu, 340, POLICES.normale, ROUGE_ALERTE, true, true);
  }

  dessinerTexte("Exemples : 17-483920 (un niveau)   ou   L61x41-483920 (mode libre)",
                milieu, 400, POLICES.petite, GRIS_CLAIR, true, true);
  dessinerTexte("Chiffres, L et X : taper   |   Ctrl+V : coller   |   Retour arrière : corriger"
              + "   |   Entrée : jouer   |   M : annuler", milieu, HAUTEUR_FENETRE - 40,
                POLICES.normale, GRIS_CLAIR, true, true);
}

// Les aperçus des favoris : miniature 1 px/case, damier, versions détaillées
function miniatureLabyrinthe(code) {
  const decode = decoderCode(code);
  const grille = grilleDepuisCode(decode);
  const hauteur = grille.length, largeur = grille[0].length;
  const miniature = document.createElement("canvas");
  miniature.width = largeur; miniature.height = hauteur;
  const ctx = miniature.getContext("2d");
  const image = ctx.createImageData(largeur, hauteur);
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const i = (y * largeur + x) * 4;
      const couleur = grille[y][x] === COULOIR ? [150, 152, 140] : [30, 34, 54];
      image.data[i] = couleur[0]; image.data[i + 1] = couleur[1];
      image.data[i + 2] = couleur[2]; image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.fillStyle = css(COULEUR_SORTIE);
  ctx.fillRect(largeur - 2, hauteur - 2, 1, 1);
  return miniature;
}
function imageDetaillee(miniature, taille, monstre = null) {
  const largeur = miniature.width, hauteur = miniature.height;
  const echelle = Math.min(taille[0] / largeur, taille[1] / hauteur);
  const detaillee = document.createElement("canvas");
  detaillee.width = Math.max(1, Math.floor(largeur * echelle));
  detaillee.height = Math.max(1, Math.floor(hauteur * echelle));
  const ctx = detaillee.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(miniature, 0, 0, detaillee.width, detaillee.height);
  if (monstre !== null && echelle >= 3) {
    cerclePlein(ctx, monstre[0] * echelle + echelle / 2, monstre[1] * echelle + echelle / 2,
                Math.max(2, Math.floor(echelle / 2)), TRACE_MONSTRE);
  }
  return detaillee;
}
function damierApercu(miniature) {
  const largeur = miniature.width, hauteur = miniature.height;
  const unite = Math.max(3, Math.round(Math.max(largeur, hauteur) / UNITES_APERCU));
  const voilee = document.createElement("canvas");
  voilee.width = largeur; voilee.height = hauteur;
  const ctx = voilee.getContext("2d");
  const image = miniature.getContext("2d").getImageData(0, 0, largeur, hauteur);
  const donnees = image.data;
  for (let y = 0; y < hauteur; y++) {
    for (let x = 0; x < largeur; x++) {
      const onde = Math.sin(Math.PI * (x + 0.5) / unite) * Math.sin(Math.PI * (y + 0.5) / unite);
      const facteur = 0.62 + 0.38 * onde;
      const i = (y * largeur + x) * 4;
      donnees[i] = Math.floor(donnees[i] * facteur);
      donnees[i + 1] = Math.floor(donnees[i + 1] * facteur);
      donnees[i + 2] = Math.floor(donnees[i + 2] * facteur);
    }
  }
  ctx.putImageData(image, 0, 0);
  return voilee;
}
function fabriqueApercu(code, taille = [132, 80], monstre = null) {
  const miniature = miniatureLabyrinthe(code);
  const largeur = miniature.width, hauteur = miniature.height;
  const floue = document.createElement("canvas");
  floue.width = taille[0]; floue.height = taille[1];
  const ctx = floue.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(damierApercu(miniature), 0, 0, taille[0], taille[1]);
  cerclePlein(ctx, Math.floor((largeur - 1.5) * taille[0] / largeur),
              Math.floor((hauteur - 1.5) * taille[1] / hauteur),
              Math.max(2, Math.floor(taille[0] / 44)), COULEUR_SORTIE);
  const detaillee = imageDetaillee(miniature, taille, monstre);
  return [floue, detaillee];
}
function fabriqueGrandApercu(code, taille = [460, 280], monstre = null) {
  return imageDetaillee(miniatureLabyrinthe(code), taille, monstre);
}

function rectangleItemFavoris(indice, premier) {
  return [60, 84 + (indice - premier) * LIGNE_FAVORIS, LARGEUR_FENETRE - 120, LIGNE_FAVORIS - 10];
}
function dessinerConfirmationRetirer(choix) {
  contexteEcran.fillStyle = "rgba(0, 0, 0, 0.745)";
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);

  const [panneau, boutonNon, boutonOui] = rectanglesConfirmation();
  rectPlein(contexteEcran, panneau[0], panneau[1], panneau[2], panneau[3], [30, 32, 50], 14);
  rectContour(contexteEcran, panneau[0], panneau[1], panneau[2], panneau[3], COULEUR_COEUR, 3, 14);

  dessinerTexte("Retirer ce labyrinthe de tes favoris ?", panneau[0] + panneau[2] / 2, panneau[1] + 42,
                POLICES.moyenne, BLANC, true, true);
  const lignes = ["Le cœur, le meilleur temps et la difficulté notée seront perdus.", "Cette action est définitive."];
  for (let i = 0; i < 2; i++) {
    dessinerTexte(lignes[i], panneau[0] + panneau[2] / 2, panneau[1] + 92 + 24 * i,
                  POLICES.normale, i === 1 ? BLANC : GRIS_CLAIR, true, true);
  }
  for (const [rect, nom, fond, cle] of [[boutonNon, "Non, garder", BLEU_NIVEAU, "non"],
                                        [boutonOui, "Oui, retirer", [140, 30, 40], "oui"]]) {
    rectPlein(contexteEcran, rect[0], rect[1], rect[2], rect[3], fond, 10);
    if (choix === cle) rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], OR, 4, 10);
    dessinerTexte(nom, rect[0] + rect[2] / 2, rect[1] + rect[3] / 2, POLICES.normale, BLANC, true, true);
  }
  dessinerTexte("O : oui   |   N ou Échap : non   |   flèches : choisir, Entrée : valider",
                panneau[0] + panneau[2] / 2, panneau[1] + panneau[3] - 22, POLICES.petite, GRIS_CLAIR, true, true);
}
function dessinerFavoris(progression, favorisUi, confirmationRetirer, maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  const items = itemsFavoris(progression);
  dessinerTexte("Tes labyrinthes favoris (" + items.length + ")", milieu, 40, POLICES.moyenne, BLANC, true, true);
  const devoile = items.length > 0 && touchesAppuyees.has("v");

  if (items.length === 0) {
    favorisUi.index = 0; favorisUi.premier = 0;
    dessinerTexte("Aucun favori pour l'instant : à la fin d'un niveau (gagné ou perdu), appuie sur J.",
                  milieu, 300, POLICES.normale, GRIS_CLAIR, true, true);
  } else {
    favorisUi.index = Math.min(favorisUi.index, items.length - 1);
    if (favorisUi.index < favorisUi.premier) favorisUi.premier = favorisUi.index;
    if (favorisUi.index >= favorisUi.premier + NB_FAVORIS_VISIBLES) {
      favorisUi.premier = favorisUi.index - NB_FAVORIS_VISIBLES + 1;
    }
    for (let i = favorisUi.premier; i < Math.min(items.length, favorisUi.premier + NB_FAVORIS_VISIBLES); i++) {
      const [code, favori] = items[i];
      const rect = rectangleItemFavoris(i, favorisUi.premier);
      rectPlein(contexteEcran, rect[0], rect[1], rect[2], rect[3], [24, 26, 40], 10);
      if (i === favorisUi.index) rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], OR, 3, 10);

      let apercu = favorisUi.apercus[code];
      if (apercu === undefined) {
        apercu = fabriqueApercu(code, [132, 80], favori.monstre);
        favorisUi.apercus[code] = apercu;
      }
      const zone = [rect[0] + 8, rect[1] + 4, 132, rect[3] - 8];
      const image = (devoile && i === favorisUi.index) ? apercu[1] : apercu[0];
      contexteEcran.drawImage(image, zone[0] + zone[2] / 2 - image.width / 2,
                              zone[1] + zone[3] / 2 - image.height / 2);

      const tx = zone[0] + zone[2] + 16;
      dessinerTexte(code, tx, rect[1] + 10, POLICES.normale, BLANC);
      const hauteurCode = 19;
      segment(contexteEcran, tx, rect[1] + 10 + hauteurCode, tx + largeurTexte(code, POLICES.normale),
              rect[1] + 10 + hauteurCode, GRIS_CLAIR, 1);
      const decode = decoderCode(code);
      const origine = decode.libre ? ("Mode libre " + decode.largeur + " x " + decode.hauteur)
                                   : ("Niveau " + decode.niveau);
      const morceaux = [origine, "meilleur : " + (favori.temps ? formaterTemps(favori.temps) : "pas encore terminé")];
      if (favori.etoiles && !decode.libre) {
        morceaux.splice(1, 0, favori.etoiles + " étoile" + (favori.etoiles > 1 ? "s" : ""));
      }
      dessinerTexte(morceaux.join("   |   "), tx, rect[1] + 40, POLICES.petite, GRIS_CLAIR);
      if (favori.difficulte) {
        dessinerTexte("Difficulté ressentie : " + NOMS_DIFFICULTE[favori.difficulte - 1] + " (D pour changer)",
                      tx, rect[1] + 60, POLICES.petite, COULEURS_DIFFICULTE[favori.difficulte - 1]);
      } else {
        dessinerTexte("Difficulté non notée (D pour noter)", tx, rect[1] + 60, POLICES.petite, GRIS_CLAIR);
      }
      dessinerCoeur(rect[0] + rect[2] - 30, rect[1] + 28, 16, COULEUR_COEUR);
    }
  }

  if (devoile) {
    const [code, favori] = items[favorisUi.index];
    let grande = favorisUi.grands[code];
    if (grande === undefined) {
      grande = fabriqueGrandApercu(code, [460, 280], favori.monstre);
      favorisUi.grands[code] = grande;
    }
    contexteEcran.fillStyle = "rgba(0, 0, 0, 0.706)";
    contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
    contexteEcran.drawImage(grande, milieu - grande.width / 2, 290 - grande.height / 2);
    const legende = code + "   |   relâche V pour revenir à la liste";
    dessinerTexte(legende, milieu, 290 + grande.height / 2 + 26, POLICES.petite, BLANC, true, true);
  }

  const etatVision = devoile ? "labyrinthe choisi dévoilé (relâche V pour re-flouter)"
                             : "V (maintenir) : dévoiler le labyrinthe choisi en grand";
  dessinerTexte(etatVision, milieu, HAUTEUR_FENETRE - 62, POLICES.petite, GRIS_CLAIR, true, true);
  dessinerTexte("Haut / bas ou clic : choisir   |   Entrée : jouer   |   D : difficulté ressentie"
              + "   |   J ou Suppr : retirer   |   M : menu", milieu, HAUTEUR_FENETRE - 30,
                POLICES.normale, GRIS_CLAIR, true, true);

  if (confirmationRetirer !== null) dessinerConfirmationRetirer(confirmationRetirer);
}

function ouvrirNotation(code, favori, etat = null) {
  const existe = favori !== null && favori !== undefined;
  const options = (existe ? ["Retirer le cœur"] : []).concat(NOMS_DIFFICULTE);
  let choix;
  if (existe && favori.difficulte) choix = favori.difficulte;
  else choix = options.length - 3;
  return { options: options, choix: choix, code: code, etat: etat, existant: existe };
}
function rectanglesNotation(notation) {
  const panneau = [Math.floor((LARGEUR_FENETRE - 700) / 2), Math.floor((HAUTEUR_FENETRE - 260) / 2), 700, 260];
  const n = notation.options.length;
  const largeurBouton = 104, ecart = 8;
  const x0 = panneau[0] + panneau[2] / 2 - Math.floor((n * largeurBouton + (n - 1) * ecart) / 2);
  const boutons = [];
  for (let i = 0; i < n; i++) boutons.push([x0 + i * (largeurBouton + ecart), panneau[1] + 130, largeurBouton, 46]);
  return [panneau, boutons];
}
function dessinerNotation(notation) {
  contexteEcran.fillStyle = "rgba(0, 0, 0, 0.745)";
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);

  const [panneau, boutons] = rectanglesNotation(notation);
  rectPlein(contexteEcran, panneau[0], panneau[1], panneau[2], panneau[3], [30, 32, 50], 14);
  rectContour(contexteEcran, panneau[0], panneau[1], panneau[2], panneau[3], COULEUR_COEUR, 3, 14);

  const titre = "Quelle difficulté as-tu ressentie ?";
  dessinerTexte(titre, panneau[0] + panneau[2] / 2, panneau[1] + 42, POLICES.moyenne, BLANC, true, true);
  dessinerCoeur(panneau[0] + panneau[2] / 2 - largeurTexte(titre, POLICES.moyenne) / 2 - 26, panneau[1] + 46, 14, COULEUR_COEUR);
  const sous = notation.existant ? "Ce labyrinthe est déjà dans tes favoris."
                                 : "Il sera ajouté à tes favoris, avec son meilleur temps.";
  dessinerTexte(sous, panneau[0] + panneau[2] / 2, panneau[1] + 86, POLICES.normale, GRIS_CLAIR, true, true);

  for (let i = 0; i < boutons.length; i++) {
    const rect = boutons[i];
    const nom = notation.options[i];
    const couleur = (i === 0 && notation.existant) ? ROUGE_ALERTE
      : COULEURS_DIFFICULTE[i - (notation.existant ? 1 : 0)];
    rectPlein(contexteEcran, rect[0], rect[1], rect[2], rect[3], [44, 46, 66], 10);
    rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], couleur, 2, 10);
    if (i === notation.choix) rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], OR, 3, 10);
    dessinerTexte(nom, rect[0] + rect[2] / 2, rect[1] + rect[3] / 2, POLICES.petite, BLANC, true, true);
  }
  dessinerTexte("flèches ou clic : choisir   |   1 à 5 : difficulté   |   Entrée : valider   |   Échap : annuler",
                panneau[0] + panneau[2] / 2, panneau[1] + panneau[3] - 22, POLICES.petite, GRIS_CLAIR, true, true);
}
function validerNotation(notation, progression) {
  if (notation.existant && notation.choix === 0) {
    retirerFavori(progression, notation.code);
    return;
  }
  const difficulte = notation.choix - (notation.existant ? 1 : 0) + 1;
  if (notation.etat !== null) enregistrerFavori(progression, notation.etat, difficulte);
  else noterFavori(progression, notation.code, difficulte);
}

function rectangleBoutonCopier() {
  return [LARGEUR_FENETRE / 2 - 110, 470, 220, 44];
}
function rectangleCodeCopie(police, code) {
  return rectangleLigneCentree(police, code, 0);
}
function dessinerCopie(copie, maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("Numéro du labyrinthe", milieu, 150, POLICES.moyenne, BLANC, true, true);
  dessinerTexte("Donne ce numéro à un ami : il pourra rejouer exactement ce labyrinthe.",
                milieu, 190, POLICES.normale, GRIS_CLAIR, true, true);

  const rect = rectangleCodeCopie(POLICES.grand, copie.code);
  if (copie.selectionne) {
    rectPlein(contexteEcran, rect[0] - 12, rect[1] - 6, rect[2] + 24, rect[3] + 12, [60, 80, 150], 8);
  }
  dessinerTexte(copie.code, milieu, 280, POLICES.grand, BLANC, true, true);
  segment(contexteEcran, milieu - 240, 340, milieu + 240, 340, GRIS_CLAIR, 2);

  const bouton = rectangleBoutonCopier();
  rectPlein(contexteEcran, bouton[0], bouton[1], bouton[2], bouton[3], BLEU_NIVEAU, 10);
  dessinerTexte("Copier (Ctrl+C)", bouton[0] + bouton[2] / 2, bouton[1] + bouton[3] / 2, POLICES.normale, BLANC, true, true);

  if (copie.message !== null && maintenant < copie.message[2]) {
    dessinerTexte(copie.message[0], milieu, 545, POLICES.normale, copie.message[1], true, true);
  }
  dessinerTexte("Clic ou Entrée : tout sélectionner   |   Ctrl+C ou bouton : copier"
              + "   |   Échap : revenir   |   M : menu", milieu, HAUTEUR_FENETRE - 40,
                POLICES.normale, GRIS_CLAIR, true, true);
}

// ----------------------------------------------------------------------
