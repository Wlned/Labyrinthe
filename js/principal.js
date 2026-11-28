"use strict";
// 9) PROGRAMME PRINCIPAL
// ----------------------------------------------------------------------
const TOUCHES_DEPLACEMENT = {
  arrowup: [0, -1], z: [0, -1], w: [0, -1],
  arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], q: [-1, 0], a: [-1, 0],
  arrowright: [1, 0], d: [1, 0],
};
const touchesAppuyees = new Set();
let repetition = {};          // répétition « à la pygame » : premier délai 150 ms, puis 90 ms

let progression = null;
let reglagesLibres = null;
let etatReglage = { focus: 0, glisse: null };
let mode = "menu";            // "menu", "reglage", "jeu", "saisie", "favoris" ou "copie"
let selection = 1;
let refusJusqua = 0;
let confirmation = null;      // « Effacer la progression ? » : "non" / "oui" ou null
let messageMenu = null;       // (texte, couleur, heure de fin)
let etat = null;
let saisie = { texte: "", erreur: null };
let favorisUi = { index: 0, premier: 0, apercus: {}, grands: {} };
let confirmationRetirer = null;
let notation = null;
let copie = { code: "", retour: "menu", selectionne: false, message: null };
let fondu = { phase: "entree", debut: 0, action: null };
let actionDemandee = null;

function selectionAuRetour(etatPartie) {
  if (etatPartie.libre) return null;
  if (etatPartie.statut === "gagne") return Math.min(nbNiveaux(), etatPartie.niveau + 1);
  return etatPartie.niveau;
}

async function copierCode(code) {
  let ok = false;
  try {
    await navigator.clipboard.writeText(code);
    ok = true;
  } catch (e) { ok = false; }
  if (!ok) {
    try {
      const zone = document.createElement("textarea");
      zone.value = code;
      zone.style.position = "fixed";
      zone.style.opacity = "0";
      document.body.appendChild(zone);
      zone.select();
      ok = document.execCommand("copy");
      document.body.removeChild(zone);
    } catch (e) { ok = false; }
  }
  const maintenant = Math.round(performance.now());
  if (ok) copie.message = ["Copié dans le presse-papiers !", VERT, maintenant + 2500];
  else copie.message = ["Copie impossible ici : note le numéro à la main.", ROUGE_ALERTE, maintenant + 4000];
}

function faireEffacer(maintenant) {
  if (effacerProgression(progression)) messageMenu = ["Progression effacée.", VERT, maintenant + 2500];
  else messageMenu = ["Impossible d'enregistrer la progression.", ROUGE_ALERTE, maintenant + 4000];
  selection = 1;
  confirmation = null;
}

function quitterReglage(resultat) {
  progression.libre = Object.assign({}, reglagesLibres);
  sauvegarderProgression(progression);
  actionDemandee = resultat === "jouer" ? ["niveau", NIVEAU_LIBRE, null] : ["menu", null];
}

function traiterTouche(touche, ctrl, maintenant) {
  if (touche === "x" && mode !== "saisie" && notation === null) {
    basculerSons(progression);
    return;
  }
  if (notation !== null) {
    // La fenêtre du ressenti est ouverte : elle prend toutes les touches
    const nb = notation.options.length;
    if (touche === "escape") notation = null;
    else if (touche === "arrowleft") notation.choix = (notation.choix + nb - 1) % nb;
    else if (touche === "arrowright") notation.choix = (notation.choix + 1) % nb;
    else if (touche >= "1" && touche <= "5") {
      const rang = parseInt(touche, 10);
      if (rang < nb - (notation.existant ? 1 : 0)) {
        notation.choix = rang + (notation.existant ? 1 : 0);
      }
    }
    else if (touche === "enter" || touche === " ") {
      validerNotation(notation, progression);
      notation = null;
    }
    return;
  }
  if (typeof traiterToucheDefi === "function" && traiterToucheDefi(touche, maintenant)) return;

  if (mode === "menu") {
    if (confirmation !== null) {
      // La fenêtre « Effacer la progression ? » est ouverte : elle prend toutes les touches
      let effacer = false;
      if (touche === "o") effacer = true;
      else if (touche === "n" || touche === "escape") confirmation = null;
      else if (touche === "arrowleft" || touche === "arrowright") {
        confirmation = confirmation === "non" ? "oui" : "non";
      }
      else if (touche === "enter" || touche === " ") {
        if (confirmation === "oui") effacer = true;
        else confirmation = null;
      }
      if (effacer) faireEffacer(maintenant);
    }
    else if (touche === "m") location.href = "index.html";   // retour au hub des mondes
    else if (touche === "d" && typeof defiDisponible === "function" && defiDisponible()) {
      actionDemandee = ["defi"];
    }
    else if (touche === "delete") confirmation = "non";
    else if (touche === "l" && MONDE.aLibre) actionDemandee = ["reglage"];
    else if (touche === "c" && MONDE.aCodes) actionDemandee = ["saisie"];
    else if (touche === "f" && MONDE.aFavoris) actionDemandee = ["favoris"];
    else if (touche === "arrowright") selection = Math.min(nbNiveaux(), selection + 1);
    else if (touche === "arrowleft") selection = Math.max(1, selection - 1);
    else if (touche === "arrowdown" && selection + COLONNES_MENU <= nbNiveaux()) selection += COLONNES_MENU;
    else if (touche === "arrowup" && selection - COLONNES_MENU >= 1) selection -= COLONNES_MENU;
    else if (touche === "enter" || touche === " ") actionDemandee = ["niveau", selection, null];
  }

  else if (mode === "reglage") {
    let resultat = null;
    if (touche === "m") resultat = "retour";
    else if (touche === "enter") resultat = "jouer";
    else if (touche === "arrowup") {
      etatReglage.focus = (etatReglage.focus + CURSEURS_REGLAGE.length - 1) % CURSEURS_REGLAGE.length;
    }
    else if (touche === "arrowdown" || touche === "tab") {
      etatReglage.focus = (etatReglage.focus + 1) % CURSEURS_REGLAGE.length;
    }
    else if (touche === "arrowleft") modifierReglage(reglagesLibres, etatReglage.focus, -1);
    else if (touche === "arrowright") modifierReglage(reglagesLibres, etatReglage.focus, +1);
    else if (touche === "d") reglagesLibres = Object.assign({}, REGLAGES_LIBRES_DEFAUT);
    if (resultat !== null) quitterReglage(resultat);
  }

  else if (mode === "saisie") {
    if (touche === "m") actionDemandee = ["menu", selection];
    else if (touche === "backspace") { saisie.texte = saisie.texte.slice(0, -1); saisie.erreur = null; }
    else if (touche === "enter") {
      const decode = decoderCode(saisie.texte);
      if (decode === null) {
        saisie.erreur = "Ce numéro ne ressemble pas à un numéro de labyrinthe (par exemple 17-483920).";
      } else if (decode.libre) {
        actionDemandee = ["niveau", NIVEAU_LIBRE, decode.graine, [decode.largeur, decode.hauteur], true];
      } else {
        actionDemandee = ["niveau", decode.niveau, decode.graine, null, true];
      }
    } else if (!ctrl && touche.length === 1 && saisie.texte.length < 16
               && "0123456789lx-".indexOf(touche) >= 0) {
      saisie.texte += touche;
      saisie.erreur = null;
    }
  }

  else if (mode === "favoris") {
    const items = itemsFavoris(progression);
    if (confirmationRetirer !== null) {
      let retirer = false;
      if (touche === "o") retirer = true;
      else if (touche === "n" || touche === "escape") confirmationRetirer = null;
      else if (touche === "arrowleft" || touche === "arrowright") {
        confirmationRetirer = confirmationRetirer === "non" ? "oui" : "non";
      }
      else if (touche === "enter" || touche === " ") {
        if (confirmationRetirer === "oui") retirer = true;
        else confirmationRetirer = null;
      }
      if (retirer) {
        const code = items[favorisUi.index][0];
        retirerFavori(progression, code);
        favorisUi.index = Math.min(favorisUi.index, items.length - 2);
        confirmationRetirer = null;
      }
    }
    else if (touche === "m") actionDemandee = ["menu", selection];
    else if (items.length > 0) {
      if (touche === "arrowup") favorisUi.index = Math.max(0, favorisUi.index - 1);
      else if (touche === "arrowdown") favorisUi.index = Math.min(items.length - 1, favorisUi.index + 1);
      else if (touche === "enter") {
        const decode = decoderCode(items[favorisUi.index][0]);
        if (decode.libre) {
          actionDemandee = ["niveau", NIVEAU_LIBRE, decode.graine, [decode.largeur, decode.hauteur], true];
        } else {
          actionDemandee = ["niveau", decode.niveau, decode.graine, null, true];
        }
      }
      else if (touche === "j" || touche === "delete") confirmationRetirer = "non";
      else if (touche === "d") {
        notation = ouvrirNotation(items[favorisUi.index][0], items[favorisUi.index][1], null);
      }
    }
  }

  else if (mode === "copie") {
    if (touche === "escape") {
      const retour = copie.retour;
      if (retour === "jeu" && etat !== null && etat.pauseChrono !== undefined) {
        // On était en pleine partie : on remet le chrono et le monstre exactement où ils étaient
        const decalage = maintenant - etat.pauseChrono;
        delete etat.pauseChrono;
        etat.debut += decalage;
        for (const m of etat.monstres) m.prochainPas += decalage;
        etat.messageJusqua += decalage;
        etat.secousseJusqua += decalage;
      }
      mode = retour;
    }
    else if (touche === "m") {
      if (etat !== null && etat.pauseChrono !== undefined) delete etat.pauseChrono;
      actionDemandee = ["menu", selection];
    }
    else if (touche === "enter") copie.selectionne = true;
    else if (touche === "c" && ctrl) copierCode(copie.code);
  }

  else if (mode === "jeu") {
    const enDefi = typeof defi !== "undefined" && defi !== null;
    const courseDefi = typeof courseDefiActive === "function" ? courseDefiActive() : true;
    const dansRejeu = etat.statut !== "en_cours" && etat.bilanAffiche && etat.bilanVue === "rejeu";
    if (touche === "j" && MONDE.aFavoris && !enDefi && etat.statut !== "en_cours") {
      // J : mettre (ou changer) le cœur de favori, avec la difficulté ressentie
      notation = ouvrirNotation(etat.code, progression.favoris[etat.code] || null, etat);
    }
    else if (touche === "m") {
      if (enDefi && typeof annulerDefi === "function") annulerDefi();   // pendant un défi, M quitte aussi la connexion
      else actionDemandee = ["menu", selectionAuRetour(etat)];
    }
    else if (etat.statut === "en_cours") {
      const deplacement = TOUCHES_DEPLACEMENT[touche];
      if (deplacement && courseDefi) {
        deplacerJoueur(etat, deplacement[0], deplacement[1]);
        repetition[touche] = maintenant + 150;
      }
    }
    else if (touche === "r" && !enDefi) actionDemandee = ["niveau", etat.niveau, null];
    else if (touche === "l" && !enDefi) actionDemandee = ["niveau", etat.niveau, etat.graine];
    else if (touche === "v") {
      etat.bilanAffiche = !etat.bilanAffiche;
      etat.bilanVue = "parcours";
    }
    else if (touche === "p" && etat.libre) actionDemandee = ["reglage"];
    else if (touche === "f") {
      if (etat.bilanAffiche && etat.bilanVue === "rejeu") etat.bilanVue = "parcours";
      else {
        etat.bilanAffiche = true;
        etat.bilanVue = "rejeu";
        demarrerRejeu(etat, maintenant);
      }
    }
    else if (dansRejeu && touche === "enter") basculerPauseRejeu(etat, maintenant);
    else if (dansRejeu && touche === "backspace") demarrerRejeu(etat, maintenant);
    else if (dansRejeu && touche === "arrowright") changerVitesseRejeu(etat, 1.25);
    else if (dansRejeu && touche === "arrowleft") changerVitesseRejeu(etat, 0.8);
    else if (etat.statut === "gagne" && touche === " " && !enDefi && etat.niveau < nbNiveaux()) {
      actionDemandee = ["niveau", etat.niveau + 1, null];
    }
  }
}

function gererSourisRejeu(etatPartie, type, x, y, maintenant) {
  const rejeu = etatPartie.rejeu;
  if (rejeu === null) return;
  const zones = rectanglesRejeu();
  const curseur = creerCurseur(zones.curseur, VITESSE_REJEU_MIN, VITESSE_REJEU_MAX,
                               rejeu.vitesse, true);
  const suivre = (px) => {
    if (rejeu.glisse === "vitesse") rejeu.vitesse = valeurDuCurseurEn(curseur, px);
    else if (rejeu.glisse === "temps") {
      const barre = zones.barre;
      allerAInstantRejeu(etatPartie, (px - barre[0]) / barre[2]);
    }
  };
  if (type === "clic") {
    if (dansRect(x, y, zones.pause)) basculerPauseRejeu(etatPartie, maintenant);
    else if (dansRect(x, y, zones.debut)) demarrerRejeu(etatPartie, maintenant);
    else if (dansRect(x, y, zones.curseur)) { rejeu.glisse = "vitesse"; suivre(x); }
    else if (dansRect(x, y, zones.barre)) { rejeu.glisse = "temps"; suivre(x); }
  } else if (type === "mouvement") {
    if (rejeu.glisse !== null) suivre(x);
  } else if (type === "relache") {
    rejeu.glisse = null;
  }
}

function traiterSouris(type, x, y, maintenant) {
  if (notation !== null) {
    if (type === "clic") {
      const [, boutons] = rectanglesNotation(notation);
      for (let i = 0; i < boutons.length; i++) {
        if (dansRect(x, y, boutons[i])) {
          if (i === notation.choix) {
            validerNotation(notation, progression);
            notation = null;
          } else {
            notation.choix = i;
          }
          break;
        }
      }
    }
    return;
  }
  if (typeof traiterSourisDefi === "function" && traiterSourisDefi(type, x, y)) return;

  if (mode === "menu") {
    if (type !== "clic") return;
    if (confirmation !== null) {
      const [, boutonNon, boutonOui] = rectanglesConfirmation();
      let effacer = false;
      if (dansRect(x, y, boutonOui)) effacer = true;
      else if (dansRect(x, y, boutonNon)) confirmation = null;
      if (effacer) faireEffacer(maintenant);
    } else {
      if (dansRect(x, y, rectangleBoutonEffacer())) confirmation = "non";
      if (dansRect(x, y, rectangleBoutonMondes())) actionDemandee = ["mondes"];
      if (MONDE.aLibre && dansRect(x, y, rectangleBoutonLibre())) actionDemandee = ["reglage"];
      if (MONDE.aFavoris && dansRect(x, y, rectangleBoutonFavoris())) actionDemandee = ["favoris"];
      if (MONDE.aCodes && dansRect(x, y, rectangleBoutonCode())) actionDemandee = ["saisie"];
      if (typeof defiDisponible === "function" && defiDisponible()
          && dansRect(x, y, rectangleBoutonMenu("defi"))) actionDemandee = ["defi"];
      for (let numero = 1; numero <= nbNiveaux(); numero++) {
        if (dansRect(x, y, rectangleNiveau(numero))) {
          selection = numero;
          actionDemandee = ["niveau", numero, null];
        }
      }
    }
  }

  else if (mode === "reglage") {
    const zones = zonesReglage();
    if (type === "clic") {
      let resultat = null;
      for (let i = 0; i < zones.curseurs.length; i++) {
        if (dansRect(x, y, zones.curseurs[i])) {
          etatReglage.focus = i;
          etatReglage.glisse = i;
          appliquerPositionReglage(reglagesLibres, i, x);
        }
      }
      if (dansRect(x, y, zones.jouer)) resultat = "jouer";
      if (dansRect(x, y, zones.retour)) resultat = "retour";
      if (dansRect(x, y, zones.defaut)) reglagesLibres = Object.assign({}, REGLAGES_LIBRES_DEFAUT);
      if (resultat !== null) quitterReglage(resultat);
    } else if (type === "mouvement") {
      if (etatReglage.glisse !== null) appliquerPositionReglage(reglagesLibres, etatReglage.glisse, x);
    } else if (type === "relache") {
      etatReglage.glisse = null;
    }
  }

  else if (mode === "favoris") {
    if (type !== "clic") return;
    const items = itemsFavoris(progression);
    if (confirmationRetirer !== null) {
      const [, boutonNon, boutonOui] = rectanglesConfirmation();
      let retirer = false;
      if (dansRect(x, y, boutonOui)) retirer = true;
      else if (dansRect(x, y, boutonNon)) confirmationRetirer = null;
      if (retirer) {
        const code = items[favorisUi.index][0];
        retirerFavori(progression, code);
        favorisUi.index = Math.min(favorisUi.index, items.length - 2);
        confirmationRetirer = null;
      }
    } else if (items.length > 0) {
      for (let i = favorisUi.premier; i < Math.min(items.length, favorisUi.premier + NB_FAVORIS_VISIBLES); i++) {
        const rect = rectangleItemFavoris(i, favorisUi.premier);
        if (dansRect(x, y, rect)) {
          favorisUi.index = i;
          const code = items[i][0];
          const xCode = rect[0] + 8 + 132 + 16;
          const rectCode = [xCode, rect[1] + 10, largeurTexte(code, POLICES.normale) + 4, 20];
          if (dansRect(x, y, rectCode)) actionDemandee = ["copie", code, "favoris"];
          break;
        }
      }
    }
  }

  else if (mode === "copie") {
    if (type !== "clic") return;
    if (dansRect(x, y, rectangleBoutonCopier())) copierCode(copie.code);
    else if (dansRect(x, y, rectangleCodeCopie(POLICES.grand, copie.code))) copie.selectionne = true;
  }

  else if (mode === "jeu") {
    if (type === "clic" && !etat.bilanAffiche) {
      // Un clic sur le numéro du labyrinthe (bandeau ou écran de fin) ouvre l'écran de copie
      const rectCode = !MONDE.aCodes ? [-1, -1, 0, 0]
        : (etat.statut === "en_cours"
        ? rectangleCodeBandeau(etat)
        : rectangleLigneCentree(POLICES.normale, "Labyrinthe n° " + etat.code,
                                etat.statut === "gagne" ? 114 : 25));
      if (dansRect(x, y, rectCode)) {
        const enDefi = typeof defi !== "undefined" && defi !== null;
        if (etat.statut === "en_cours" && !enDefi) etat.pauseChrono = maintenant;
        if (etat.statut !== "en_cours" || !enDefi) actionDemandee = ["copie", etat.code, "jeu"];
      }
    }
    if (etat.statut !== "en_cours" && etat.bilanAffiche && etat.bilanVue === "rejeu") {
      gererSourisRejeu(etat, type, x, y, maintenant);
    }
  }
}

function dessinerFondu(opacite) {
  if (opacite > 0) {
    const adouci = opacite * opacite * (3 - 2 * opacite);   // démarre et finit en douceur
    contexteEcran.fillStyle = "rgba(0, 0, 0, " + adouci + ")";
    contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  }
}

function dessinerJeu(etatPartie, visibles, maintenant) {
  const enDefi = typeof defi !== "undefined" && defi !== null;
  // Écran de bilan (touche V) : tout le labyrinthe et les parcours
  if (etatPartie.statut !== "en_cours" && etatPartie.bilanAffiche) {
    dessinerBilan(POLICES.petite, etatPartie);
    return;
  }

  dessinerMonde(contexteMonde, etatPartie, visibles, maintenant);
  if (typeof dessinerFantomeDefi === "function") dessinerFantomeDefi(etatPartie, visibles);
  if (etatPartie.intensiteAlerte > 0) dessinerAlerte(contexteMonde, etatPartie, maintenant);

  // On pose la vue du jeu sur l'écran, éventuellement décalée (tremblement)
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  let decalageX = 0, decalageY = 0;
  const amplitude = Math.round(amplitudeSecousse(etatPartie, maintenant));
  if (amplitude > 0) {
    decalageX = Math.round(Math.random() * 2 * amplitude) - amplitude;
    decalageY = Math.round(Math.random() * 2 * amplitude) - amplitude;
  }
  contexteEcran.drawImage(monde, decalageX, decalageY);
  dessinerVignette(contexteEcran);

  if (etatPartie.statut === "gagne" && !etatPartie.bilanAffiche) {
    if (etatPartie.confettis === null) etatPartie.confettis = creerConfettis();
    dessinerConfettis(etatPartie.confettis, maintenant);
  }

  dessinerBandeau(etatPartie, maintenant);

  // Compte à rebours du défi, avant que la course ne démarre
  if (typeof dessinerCompteDefi === "function") dessinerCompteDefi(etatPartie, maintenant);

  // Grand message temporaire (monstre approche, pièces manquantes...)
  if (etatPartie.statut === "en_cours" && maintenant < etatPartie.messageJusqua && etatPartie.bulle) {
    afficherBulle(etatPartie.bulle);
  }

  // Messages de fin
  if (etatPartie.statut === "perdu") {
    afficherMessage(POLICES.moyenne, "\\`,_,`/ - Tu t'es fait mangé - \\`,_,`/",
      [["Labyrinthe n° " + etatPartie.code, GRIS_CLAIR],
       "R : nouveau labyrinthe   |   L : même labyrinthe   |   M : menu"
         + (etatPartie.libre ? "   |   P : paramètres" : ""),
       "V : voir le parcours   |   F : rejeu animé",
       etatPartie.favoriExistant
         ? ("Déjà dans tes favoris : J pour changer"
            + (MONDE.aCodes && !enDefi ? "   |   clic sur le numéro : copier" : ""))
         : (MONDE.aFavoris ? "J : mettre un cœur (ajouter à tes favoris)" : "")]);
    // Le numéro du labyrinthe est souligné : on peut cliquer dessus pour le copier
    const rectCode = rectangleLigneCentree(POLICES.normale, "Labyrinthe n° " + etatPartie.code, 25);
    segment(contexteEcran, rectCode[0], rectCode[1] + rectCode[3],
            rectCode[0] + rectCode[2], rectCode[1] + rectCode[3], GRIS_CLAIR, 1);
  } else if (etatPartie.statut === "gagne" && etatPartie.resultat !== null) {
    afficherVictoire(etatPartie);
  }
}

function boucle(horodatage) {
  const maintenant = Math.round(horodatage);

  // Répétition des touches de déplacement, « à la pygame » (150 ms puis 90 ms)
  if (mode === "jeu" && etat !== null && etat.statut === "en_cours"
      && fondu === null && notation === null
      && (typeof courseDefiActive !== "function" || courseDefiActive())) {
    for (const cle of Array.from(touchesAppuyees)) {
      const deplacement = TOUCHES_DEPLACEMENT[cle];
      if (deplacement === undefined) continue;
      const prochain = repetition[cle];
      if (prochain === undefined) { repetition[cle] = maintenant + 150; continue; }
      if (maintenant >= prochain) {
        deplacerJoueur(etat, deplacement[0], deplacement[1]);
        repetition[cle] = prochain + 90;
      }
    }
  }

  // Lancement d'un fondu au noir pour changer d'écran
  if (actionDemandee !== null && fondu === null) {
    // Les niveaux verrouillés sont refusés... sauf quand on joue un numéro précis
    if (actionDemandee[0] === "niveau" && actionDemandee.length === 3
        && actionDemandee[1] !== NIVEAU_LIBRE
        && actionDemandee[1] > niveauDebloqueMax(terminesDuMonde())) {
      refusJusqua = maintenant + 1200;   // niveau verrouillé : on refuse
    } else {
      fondu = { phase: "sortie", debut: maintenant, action: actionDemandee };
    }
    actionDemandee = null;
  }

  // Avancement du fondu
  if (fondu !== null && maintenant - fondu.debut >= DUREE_FONDU) {
    if (fondu.phase === "sortie") {
      // L'écran est tout noir : on change de scène, puis on rouvre
      const action = fondu.action;
      if (action[0] === "niveau") {
        etat = creerNiveau(action[1], action[2], action[2] !== null, reglagesLibres,
                           action.length > 3 ? action[3] : null,
                           action.length > 4 ? action[4] : false);
        mode = "jeu";
      } else if (action[0] === "reglage") {
        etatReglage = { focus: 0, glisse: null };
        mode = "reglage";
      } else if (action[0] === "saisie") {
        saisie = { texte: "", erreur: null };
        mode = "saisie";
      } else if (action[0] === "favoris") {
        favorisUi = { index: 0, premier: 0, apercus: {}, grands: {} };
        confirmationRetirer = null;
        mode = "favoris";
      } else if (action[0] === "copie") {
        copie = { code: action[1], retour: action[2], selectionne: false, message: null };
        mode = "copie";
      } else if (action[0] === "defi" && typeof ouvrirEcranDefi === "function") {
        ouvrirEcranDefi();
      } else if (action[0] === "mondes") {
        location.href = "index.html";
      } else {
        if (action[1] !== null && action[1] !== undefined) selection = action[1];
        mode = "menu";
      }
      fondu = { phase: "entree", debut: maintenant, action: null };
    } else {
      fondu = null;
      if (mode === "jeu") demarrerChrono(etat, maintenant);   // la partie commence vraiment
    }
  }

  // Entretien du défi à deux (pings, fin du compte à rebours), chaque image
  if (typeof avancerDefi === "function") avancerDefi(maintenant);

  // Mise à jour et affichage
  if (mode === "jeu") {
    const courseDefi = typeof courseDefiActive === "function" ? courseDefiActive() : true;
    etat.favoriExistant = MONDE.aFavoris
      && Object.prototype.hasOwnProperty.call(progression.favoris, etat.code);
    if (fondu === null && courseDefi) mettreAJourMonstre(etat, maintenant);
    const joueur = etat.joueur;
    const visibles = casesVisibles(etat.grille, joueur.x, joueur.y, etat.rayon);
    memoriserCases(etat, visibles);
    if (fondu === null && courseDefi) mettreAJourAlerte(etat, visibles, maintenant);
    if (fondu === null) mettreAJourBattement(etat.intensiteAlerte, maintenant);
    // positions lissées pour un mouvement fluide
    etat.animJoueur.x += (etat.joueur.x - etat.animJoueur.x) * 0.55;
    etat.animJoueur.y += (etat.joueur.y - etat.animJoueur.y) * 0.55;
    for (const m of etat.monstres) {
      m.rx += (m.x - m.rx) * 0.3;
      m.ry += (m.y - m.ry) * 0.3;
    }
    enregistrerVictoire(etat, progression);
    if (etat.statut !== "en_cours" && etat.bilanAffiche && etat.bilanVue === "rejeu") {
      avancerRejeu(etat, maintenant);
    }
    mettreAJourCamera(etat);
    dessinerJeu(etat, visibles, maintenant);
    if (typeof animerDefi === "function") animerDefi(etat, maintenant, courseDefi);
  } else if (typeof dessinerEcranDefi === "function" && dessinerEcranDefi(maintenant)) {
    // écrans du défi à deux (accueil, salon, attente...)
  } else if (mode === "reglage") {
    dessinerReglage(reglagesLibres, etatReglage.focus);
  } else if (mode === "saisie") {
    dessinerSaisie(saisie, maintenant);
  } else if (mode === "favoris") {
    dessinerFavoris(progression, favorisUi, confirmationRetirer, maintenant);
  } else if (mode === "copie") {
    dessinerCopie(copie, maintenant);
  } else {
    const message = messageMenu !== null && maintenant < messageMenu[2]
      ? [messageMenu[0], messageMenu[1]] : null;
    dessinerMenu(progression, selection, maintenant < refusJusqua, confirmation, message);
  }

  if (notation !== null) dessinerNotation(notation);

  dessinerFondu(opaciteFondu(fondu, maintenant));
  requestAnimationFrame(boucle);
}

function demarrer() {
  canvas = document.getElementById("jeu");
  contexteEcran = canvas.getContext("2d");
  monde = document.createElement("canvas");
  monde.width = LARGEUR_VUE_PX;
  monde.height = HAUTEUR_VUE_PX;
  contexteMonde = monde.getContext("2d");

  progression = chargerProgression();   // niveaux réussis, records, étoiles et réglages du mode libre
  reglagesLibres = Object.assign({}, progression.libre);
  selection = niveauDebloqueMax(terminesDuMonde());
  fondu = { phase: "entree", debut: Math.round(performance.now()), action: null };

  const coordonneesSouris = (e) => {
    const rect = canvas.getBoundingClientRect();
    const echelleX = rect.width > 0 ? canvas.width / rect.width : 1;
    const echelleY = rect.height > 0 ? canvas.height / rect.height : 1;
    return [Math.round((e.clientX - rect.left) * echelleX),
            Math.round((e.clientY - rect.top) * echelleY)];
  };

  window.addEventListener("keydown", (e) => {
    const cle = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "backspace", "tab"].indexOf(cle) >= 0) {
      e.preventDefault();
    }
    if (e.repeat) return;   // la répétition est gérée nous-mêmes (150 ms puis 90 ms)
    touchesAppuyees.add(cle);
    if (fondu !== null) return;   // pendant un fondu au noir, on ignore les touches
    traiterTouche(cle, e.ctrlKey || e.metaKey, Math.round(performance.now()));
  });
  window.addEventListener("keyup", (e) => {
    const cle = e.key.toLowerCase();
    touchesAppuyees.delete(cle);
    delete repetition[cle];
  });
  window.addEventListener("blur", () => {
    touchesAppuyees.clear();
    repetition = {};
  });
  window.addEventListener("keydown", activerAudio, { once: true });
  window.addEventListener("mousedown", activerAudio, { once: true });
  if (typeof envoyerDefi === "function") {
    window.addEventListener("beforeunload", () => { envoyerDefi({ type: "bye" }); });
  }
  window.addEventListener("paste", (e) => {
    if (fondu !== null || notation !== null || mode !== "saisie") return;
    e.preventDefault();
    const brut = e.clipboardData ? e.clipboardData.getData("text") : "";
    const propre = String(brut).toUpperCase().split("")
      .filter((c) => "0123456789LX-".indexOf(c) >= 0).join("").slice(0, 16);
    if (propre) { saisie.texte = propre; saisie.erreur = null; }
    else saisie.erreur = "Presse-papiers vide, ou sans numéro de labyrinthe dedans.";
  });
  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || fondu !== null) return;
    const [x, y] = coordonneesSouris(e);
    traiterSouris("clic", x, y, Math.round(performance.now()));
  });
  window.addEventListener("mousemove", (e) => {
    if (fondu !== null) return;
    const [x, y] = coordonneesSouris(e);
    traiterSouris("mouvement", x, y, Math.round(performance.now()));
  });
  window.addEventListener("mouseup", (e) => {
    if (fondu !== null) return;
    const [x, y] = coordonneesSouris(e);
    traiterSouris("relache", x, y, Math.round(performance.now()));
  });

  requestAnimationFrame(boucle);
}

if (typeof document !== "undefined") {
  demarrer();
}
