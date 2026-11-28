"use strict";
// ----------------------------------------------------------------------
// SAUVEGARDE (localStorage — même clé et même format que la version pygbag)
// ----------------------------------------------------------------------
function chargerProgression() {
  const progression = { termines: new Set(), records: {}, favoris: {}, mondes: {}, sons: true,
                        libre: Object.assign({}, REGLAGES_LIBRES_DEFAUT) };
  let donnees = null;
  try {
    const brut = localStorage.getItem(CLE_STOCKAGE);
    if (brut) donnees = JSON.parse(brut);
  } catch (e) { donnees = null; }
  if (!donnees || typeof donnees !== "object") return progression;

  progression.sons = donnees.sons !== false;
  progression.libre = reglagesValides(donnees.libre);
  const decalage = donnees.version === null || donnees.version === undefined ? NB_NIVEAUX_FACILES : 0;
  if (Array.isArray(donnees.niveaux_termines)) {
    for (const n of donnees.niveaux_termines) {
      if (Number.isInteger(n) && n >= 1 && n + decalage <= NB_NIVEAUX) progression.termines.add(n + decalage);
    }
  }
  if (donnees.records && typeof donnees.records === "object") {
    for (const cle of Object.keys(donnees.records)) {
      const valeur = donnees.records[cle];
      const n = Number.isInteger(+cle) ? +cle : NaN;
      const temps = valeur && typeof valeur.temps === "number" ? valeur.temps : NaN;
      const etoiles = valeur && Number.isInteger(valeur.etoiles) ? valeur.etoiles : NaN;
      if (!Number.isInteger(n) || !isFinite(temps) || !Number.isInteger(etoiles)) continue;
      const niveau = n + decalage;
      if (n >= 1 && niveau <= NB_NIVEAUX && temps > 0 && etoiles >= 1 && etoiles <= 3) {
        progression.records[niveau] = { temps: temps, etoiles: etoiles };
        progression.termines.add(niveau);
      }
    }
  }
  if (donnees.favoris && typeof donnees.favoris === "object") {
    for (const code of Object.keys(donnees.favoris)) {
      const valeur = donnees.favoris[code];
      if (typeof code !== "string" || !valeur || typeof valeur !== "object") continue;
      const favori = { temps: null, etoiles: null, difficulte: null, monstre: null };
      if (typeof valeur.temps === "number" && valeur.temps > 0) favori.temps = valeur.temps;
      if (Number.isInteger(valeur.etoiles) && valeur.etoiles >= 1 && valeur.etoiles <= 3) favori.etoiles = valeur.etoiles;
      if (Number.isInteger(valeur.difficulte) && valeur.difficulte >= 1 && valeur.difficulte <= NOMS_DIFFICULTE.length) {
        favori.difficulte = valeur.difficulte;
      }
      if (Array.isArray(valeur.monstre) && valeur.monstre.length === 2
          && Number.isInteger(valeur.monstre[0]) && Number.isInteger(valeur.monstre[1])) {
        favori.monstre = valeur.monstre.slice();
      }
      if (decoderCode(code) !== null) progression.favoris[code] = favori;
    }
  }
  if (donnees.mondes && typeof donnees.mondes === "object") {
    for (const id of Object.keys(donnees.mondes)) {
      const brut = donnees.mondes[id];
      if (!brut || typeof brut !== "object") continue;
      const monde = { termines: new Set(), records: {} };
      if (Array.isArray(brut.termines)) {
        for (const n of brut.termines) {
          if (Number.isInteger(n) && n >= 1) monde.termines.add(n);
        }
      }
      if (brut.records && typeof brut.records === "object") {
        for (const cle of Object.keys(brut.records)) {
          const valeur = brut.records[cle];
          const temps = valeur && typeof valeur.temps === "number" ? valeur.temps : NaN;
          const etoiles = valeur && Number.isInteger(valeur.etoiles) ? valeur.etoiles : NaN;
          if (isFinite(temps) && temps > 0 && etoiles >= 1 && etoiles <= 3) {
            monde.records[cle] = { temps: temps, etoiles: etoiles };
            monde.termines.add(Number.isInteger(+cle) ? +cle : cle);
          }
        }
      }
      progression.mondes[id] = monde;
    }
  }
  return progression;
}

function sauvegarderProgression(progression) {
  const records = {};
  for (const n of Object.keys(progression.records)) records[n] = progression.records[n];
  const mondes = {};
  for (const id of Object.keys(progression.mondes || {})) {
    const monde = progression.mondes[id];
    const recordsMonde = {};
    for (const n of Object.keys(monde.records)) recordsMonde[n] = monde.records[n];
    mondes[id] = { termines: Array.from(monde.termines), records: recordsMonde };
  }
  const donnees = {
    version: VERSION_SAUVEGARDE,
    niveaux_termines: Array.from(progression.termines).sort((a, b) => a - b),
    records: records,
    favoris: progression.favoris,
    mondes: mondes,
    sons: progression.sons !== false,
    libre: progression.libre,
  };
  try {
    localStorage.setItem(CLE_STOCKAGE, JSON.stringify(donnees));
    return true;
  } catch (e) {
    return false;
  }
}

function effacerProgression(progression) {
  progression.termines.clear();
  progression.records = {};
  progression.favoris = {};
  progression.mondes = {};
  return sauvegarderProgression(progression);
}

function enregistrerVictoire(etat, progression) {
  if (etat.statut !== "gagne" || etat.victoireEnregistree) return;
  etat.victoireEnregistree = true;

  // Un défi n'écrit jamais dans la progression : ni records, ni terminés, ni favoris
  if (typeof defi !== "undefined" && defi !== null) {
    const temps = tempsEcoule(etat, etat.fin);
    etat.resultat = { temps: temps, etoiles: calculerEtoiles(temps, etat.cheminMin),
                      record: false, meilleur: null, dejaJoue: true, ecart: null,
                      favori: null, recordFavori: false };
    return;
  }

  const niveau = etat.niveau;
  const temps = tempsEcoule(etat, etat.fin);

  if (etat.libre) {
    etat.resultat = { temps: temps, etoiles: null, record: false, meilleur: null,
                      dejaJoue: etat.dejaJoue, ecart: null, libre: true, favori: null, recordFavori: false };
    majFavoriApresVictoire(etat, progression, temps, null);
    return;
  }

  const etoiles = calculerEtoiles(temps, etat.cheminMin);
  const espace = espaceMonde(progression);
  const ancien = espace.records[niveau] || null;

  if (etat.dejaJoue) {
    if (!etat.parCode) espace.termines.add(niveau);
    sauvegarderProgression(progression);
    etat.resultat = { temps: temps, etoiles: etoiles, record: false,
                      meilleur: ancien ? ancien.temps : null, dejaJoue: true,
                      ecart: ancien ? (temps - ancien.temps) : null, favori: null, recordFavori: false };
    majFavoriApresVictoire(etat, progression, temps, etoiles);
    return;
  }

  const recordBattu = ancien === null || temps < ancien.temps;
  const meilleurTemps = recordBattu ? temps : ancien.temps;
  const meilleuresEtoiles = ancien ? Math.max(etoiles, ancien.etoiles) : etoiles;

  espace.records[niveau] = { temps: Math.round(meilleurTemps * 100) / 100, etoiles: meilleuresEtoiles };
  espace.termines.add(niveau);
  sauvegarderProgression(progression);

  etat.resultat = { temps: temps, etoiles: etoiles, record: recordBattu, meilleur: meilleurTemps,
                    dejaJoue: false, ecart: null, favori: null, recordFavori: false };
  majFavoriApresVictoire(etat, progression, temps, etoiles);
}

// ----------------------------------------------------------------------
// 3 bis) FAVORIS ET NUMÉROS DE LABYRINTHE
// ----------------------------------------------------------------------
function decoderCode(texte) {
  texte = String(texte).trim().replace(/ /g, "").toUpperCase();
  if (!texte) return null;
  const libre = texte.startsWith("L");
  let niveau = null, graine = NaN, largeur = null, hauteur = null;
  if (libre) {
    const corps = texte.slice(1);
    const tiret = corps.indexOf("-");
    if (tiret < 0) return null;
    const tailleTxt = corps.slice(0, tiret), graineTxt = corps.slice(tiret + 1);
    const morceaux = tailleTxt.split("X");
    if (morceaux.length !== 2) return null;
    if (!/^\d+$/.test(morceaux[0]) || !/^\d+$/.test(morceaux[1]) || !/^\d+$/.test(graineTxt)) return null;
    largeur = parseInt(morceaux[0], 10); hauteur = parseInt(morceaux[1], 10); graine = parseInt(graineTxt, 10);
    if (!(largeur >= 3 && largeur <= TAILLE_LIBRE_MAX[0] && hauteur >= 3 && hauteur <= TAILLE_LIBRE_MAX[1])) return null;
    if (largeur % 2 === 0 || hauteur % 2 === 0) return null;
  } else {
    const tiret = texte.indexOf("-");
    if (tiret < 0) return null;
    const niveauTxt = texte.slice(0, tiret), graineTxt = texte.slice(tiret + 1);
    if (!/^\d+$/.test(niveauTxt) || !/^\d+$/.test(graineTxt)) return null;
    niveau = parseInt(niveauTxt, 10); graine = parseInt(graineTxt, 10);
    if (!(niveau >= 1 && niveau <= NB_NIVEAUX)) return null;
  }
  if (!(graine >= 0 && graine < NB_GRAINES)) return null;
  return { libre: libre, niveau: niveau, graine: graine, largeur: largeur, hauteur: hauteur };
}

function grilleDepuisCode(decode) {
  let largeur, hauteur, grand;
  if (decode.libre) {
    largeur = decode.largeur; hauteur = decode.hauteur;
    grand = largeur * hauteur > LARGEUR_MAX * HAUTEUR_MAX;
  } else {
    [largeur, hauteur] = parametresNiveau(decode.niveau);
    grand = decode.niveau > NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES;
  }
  const casesParTrou = grand ? CASES_PAR_TROU_EXTREMES : CASES_PAR_TROU;
  return genererLabyrinthe(largeur, hauteur, casesParTrou, new Aleatoire(decode.graine));
}

function retirerFavori(progression, code) {
  if (progression.favoris[code] !== undefined) {
    delete progression.favoris[code];
    sauvegarderProgression(progression);
  }
}

function enregistrerFavori(progression, etat, difficulte) {
  const code = etat.code;
  let temps = null, etoiles = null;
  if (etat.statut === "gagne" && etat.fin !== null) {
    temps = Math.round(tempsEcoule(etat, etat.fin) * 100) / 100;
    if (!etat.libre) etoiles = calculerEtoiles(temps, etat.cheminMin);
  }
  let favori = progression.favoris[code];
  if (favori === undefined) {
    favori = { temps: temps, etoiles: etoiles, difficulte: difficulte,
               monstre: etat.monstre === null ? null : [etat.monstre.x, etat.monstre.y] };
    progression.favoris[code] = favori;
  } else {
    if (temps !== null && (favori.temps === null || temps < favori.temps)) favori.temps = temps;
    if (etoiles !== null && (favori.etoiles === null || etoiles > favori.etoiles)) favori.etoiles = etoiles;
    favori.difficulte = difficulte;
  }
  sauvegarderProgression(progression);
}

function noterFavori(progression, code, difficulte) {
  let favori = progression.favoris[code];
  if (favori === undefined) {
    favori = { temps: null, etoiles: null, difficulte: difficulte, monstre: null };
    progression.favoris[code] = favori;
  } else {
    favori.difficulte = difficulte;
  }
  sauvegarderProgression(progression);
}

function majFavoriApresVictoire(etat, progression, temps, etoiles) {
  if (!MONDE.aFavoris) {
    etat.resultat.favori = null;
    etat.resultat.recordFavori = false;
    return;
  }
  const favori = progression.favoris[etat.code];
  if (favori === undefined) {
    etat.resultat.favori = null;
    etat.resultat.recordFavori = false;
    return;
  }
  const record = favori.temps === null || temps < favori.temps;
  if (record) {
    favori.temps = Math.round(temps * 100) / 100;
    if (etoiles !== null) favori.etoiles = favori.etoiles === null ? etoiles : Math.max(etoiles, favori.etoiles);
  } else if (etoiles !== null && (favori.etoiles === null || etoiles > favori.etoiles)) {
    favori.etoiles = etoiles;
  }
  sauvegarderProgression(progression);
  etat.resultat.favori = favori;
  etat.resultat.recordFavori = record;
}

function itemsFavoris(progression) {
  return Object.entries(progression.favoris || {}).reverse();
}

