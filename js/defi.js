"use strict";
// ----------------------------------------------------------------------
// 11) DÉFI À DEUX — couche spécifique au défi (WebRTC / PeerJS).
// Le noyau commun (js/constantes.js ... js/reglage.js, js/mondes.js,
// js/monde-classique.js) est chargé par defi.html avant ce fichier, et
// appelle les "hooks" ci-dessous quand ils existent :
//   defiDisponible, modeSaisieDefi, courseDefiActive, ouvrirEcranDefi,
//   traiterToucheDefi, traiterSourisDefi, dessinerEcranDefi, avancerDefi,
//   animerDefi, dessinerFantomeDefi, dessinerCompteDefi, ligneVictoireDefi.
// ----------------------------------------------------------------------

let reseau = null;           // { peer, conn, hote, codeSalon, etat, erreur }
let defi = null;             // état du défi (lobby, compte à rebours, course)
let saisieSalon = { texte: "", erreur: null };
let messageDefi = null;      // (texte, couleur) affiché sur l'écran d'accueil du défi

// ----------------------------------------------------------------------
// HOOKS appelés par le noyau commun
// ----------------------------------------------------------------------
function defiDisponible() { return true; }
function modeSaisieDefi() { return mode === "defi-rejoindre"; }
function courseDefiActive() { return defi === null || defi.phase === "course"; }
function ouvrirEcranDefi() {
  messageDefi = null;
  mode = "defi-accueil";
}

function traiterToucheDefi(touche, maintenant) {
  if (mode === "defi-accueil") {
    if (touche === "m") actionDemandee = ["menu", selection];
    else if (touche === "c") creerSalonDefi();
    else if (touche === "j") { saisieSalon = { texte: "", erreur: null }; mode = "defi-rejoindre"; }
    else return false;
    return true;
  }
  if (mode === "defi-rejoindre") {
    if (touche === "escape") mode = "defi-accueil";
    else if (touche === "backspace") { saisieSalon.texte = saisieSalon.texte.slice(0, -1); saisieSalon.erreur = null; }
    else if (touche === "enter") rejoindreSalonDefi();
    else if (touche.length === 1 && saisieSalon.texte.length < 6
             && ALPHABET_SALON.indexOf(touche.toUpperCase()) >= 0) {
      saisieSalon.texte += touche.toUpperCase();
      saisieSalon.erreur = null;
    }
    else return false;
    return true;
  }
  if (mode === "defi-attente") {
    if (touche === "m") annulerDefi();
    else return false;
    return true;
  }
  if (mode === "defi-salon") {
    if (touche === "m") annulerDefi();
    else if (touche === "enter") {
      defi.pretLocal = !defi.pretLocal;
      envoyerDefi({ type: "pret", pret: defi.pretLocal });
    }
    else if (reseau !== null && reseau.hote) {
      if (touche === "arrowright" && defi.niveau < nbNiveaux()) {
        defi.niveau += 1;
        envoyerDefi({ type: "niveau", niveau: defi.niveau });
      } else if (touche === "arrowleft" && defi.niveau > 1) {
        defi.niveau -= 1;
        envoyerDefi({ type: "niveau", niveau: defi.niveau });
      } else if (touche === " " && defi.pretLocal && defi.pretAdversaire) {
        lancerDefiHote();
      }
    }
    else return false;
    return true;
  }
  return false;
}

function traiterSourisDefi(type, x, y) {
  if (type !== "clic") return false;
  if (mode === "defi-accueil") {
    if (dansRect(x, y, rectangleDefiCreer())) creerSalonDefi();
    else if (dansRect(x, y, rectangleDefiRejoindre())) {
      saisieSalon = { texte: "", erreur: null };
      mode = "defi-rejoindre";
    }
    else return false;
    return true;
  }
  if (mode === "defi-rejoindre") {
    if (dansRect(x, y, rectangleDefiConnecter())) rejoindreSalonDefi();
    else return false;
    return true;
  }
  if (mode === "defi-attente") {
    if (reseau !== null && reseau.hote && dansRect(x, y, rectangleDefiSalonCode())) {
      copierCode(reseau.codeSalon);
    } else if (dansRect(x, y, rectangleDefiAnnuler())) annulerDefi();
    else return false;
    return true;
  }
  if (mode === "defi-salon") {
    if (dansRect(x, y, rectangleDefiAnnuler())) annulerDefi();
    else if (dansRect(x, y, rectangleDefiPret())) {
      defi.pretLocal = !defi.pretLocal;
      envoyerDefi({ type: "pret", pret: defi.pretLocal });
    }
    else if (reseau !== null && reseau.hote && dansRect(x, y, rectangleDefiLancer())
             && defi.pretLocal && defi.pretAdversaire) lancerDefiHote();
    else return false;
    return true;
  }
  return false;
}

function dessinerEcranDefi(maintenant) {
  if (mode === "defi-accueil") { dessinerDefiAccueil(maintenant); return true; }
  if (mode === "defi-rejoindre") { dessinerDefiRejoindre(maintenant); return true; }
  if (mode === "defi-attente") {
    if (reseau !== null && reseau.etat === "ouvert" && defi !== null) mode = "defi-salon";
    dessinerDefiAttente(maintenant);
    return true;
  }
  if (mode === "defi-salon") { dessinerDefiSalon(maintenant); return true; }
  return false;
}

function avancerDefi(maintenant) {
  if (mode === "defi-salon" && reseau !== null && !reseau.hote && defi !== null
      && maintenant - defi.dernierPing >= 500) {
    defi.dernierPing = maintenant;
    envoyerDefi({ type: "ping", t0: maintenant });
  }
  if (mode === "jeu" && defi !== null && defi.phase === "compte" && maintenant >= defi.cibleLocale) {
    demarrerChrono(etat, defi.cibleLocale);   // le chrono démarre à la même seconde chez les deux joueurs
    defi.phase = "course";
  }
}


function dessinerFantomeDefi(etatPartie, visibles) {
  if (defi === null || defi.phase !== "course" || etatPartie.statut !== "en_cours") return;
  const adv = defi.adversaire;
  if (!visibles.has(cleCase(Math.round(adv.rx), Math.round(adv.ry)))) return;
  contexteMonde.globalAlpha = 0.8;
  cerclePlein(contexteMonde,
              adv.rx * TAILLE_CASE - Math.round(etatPartie.camera.x) + TAILLE_CASE / 2,
              adv.ry * TAILLE_CASE - Math.round(etatPartie.camera.y) + TAILLE_CASE / 2,
              TAILLE_CASE / 2 - 3, COULEUR_ADVERSAIRE);
  contexteMonde.globalAlpha = 1;
}

function dessinerCompteDefi(etatPartie, maintenant) {
  if (defi === null || defi.phase === "course") {
    if (defi !== null && defi.phase === "course" && maintenant - defi.cibleLocale < 700) {
      dessinerTexte("C'est parti !", LARGEUR_FENETRE / 2, HAUTEUR_FENETRE / 2, POLICES.moyenne, OR, true, true);
    }
    return;
  }
  const reste = Math.max(0, defi.cibleLocale - maintenant);
  contexteEcran.fillStyle = "rgba(0, 0, 0, 0.55)";
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  dessinerTexte("La course commence dans...", LARGEUR_FENETRE / 2, HAUTEUR_FENETRE / 2 - 44,
                POLICES.moyenne, BLANC, true, true);
  dessinerTexte(String(Math.max(1, Math.ceil(reste / 1000))), LARGEUR_FENETRE / 2, HAUTEUR_FENETRE / 2 + 44,
                POLICES.titre, OR, true, true);
}

function ligneVictoireDefi() {
  if (defi === null) return null;
  if (defi.finAdversaire === null) return ["Ton adversaire court encore...", GRIS_CLAIR];
  if (defi.finAdversaire.temps === null) return ["Ton adversaire s'est fait mangé !", GRIS_CLAIR];
  return ["Ton adversaire est sorti en " + formaterTemps(defi.finAdversaire.temps) + " !", OR];
}

// ----------------------------------------------------------------------
// DÉFI À DEUX — course synchrone reliée par WebRTC (PeerJS)
// ----------------------------------------------------------------------
const PREFIXE_SALON = "laby2-defi-";
const ALPHABET_SALON = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const DUREE_COMPTE_DEFIE = 3000;   // millisecondes entre « début » et le départ réel

function rectangleDefiCreer() { return [LARGEUR_FENETRE / 2 - 270, 420, 260, 48]; }
function rectangleDefiRejoindre() { return [LARGEUR_FENETRE / 2 + 10, 420, 260, 48]; }
function rectangleDefiConnecter() { return [LARGEUR_FENETRE / 2 - 130, 440, 260, 48]; }
function rectangleDefiSalonCode() { return [LARGEUR_FENETRE / 2 - 220, 220, 440, 60]; }
function rectangleDefiPret() { return [LARGEUR_FENETRE / 2 - 270, 460, 260, 48]; }
function rectangleDefiLancer() { return [LARGEUR_FENETRE / 2 + 10, 460, 260, 48]; }
function rectangleDefiAnnuler() { return [LARGEUR_FENETRE / 2 - 130, 560, 260, 44]; }

function genererCodeSalon() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ALPHABET_SALON[Math.floor(Math.random() * ALPHABET_SALON.length)];
  }
  return code;
}

function envoyerDefi(msg) {
  if (reseau === null || reseau.conn === null) return false;
  try {
    if (reseau.conn.open) { reseau.conn.send(msg); return true; }
  } catch (e) { /* la connexion vient de tomber : on ne fait rien */ }
  return false;
}

function ouvrirReseau(hote, codeSalon) {
  if (typeof Peer === "undefined") {
    reseau = { peer: null, conn: null, hote: hote, codeSalon: codeSalon, etat: "erreur",
               erreur: "Le défi demande une connexion internet : recharge la page en ligne." };
    return;
  }
  const peer = new Peer(PREFIXE_SALON + codeSalon, { debug: 0 });
  reseau = { peer: peer, conn: null, hote: hote, codeSalon: codeSalon, etat: "connexion", erreur: null };
  peer.on("open", () => {
    if (reseau === null || reseau.peer !== peer) return;
    if (hote) reseau.etat = "attente";
    else brancherConnexion(peer.connect(PREFIXE_SALON + codeSalon, { reliable: true }), false);
  });
  if (hote) {
    peer.on("connection", (conn) => {
      if (reseau === null || reseau.conn !== null) return;
      brancherConnexion(conn, true);
    });
  }
  peer.on("error", (err) => {
    if (reseau === null || reseau.peer !== peer) return;
    const type = err && err.type ? err.type : "erreur";
    if (type === "unavailable-id" && hote) {
      // Code de salon déjà pris : on en tire un autre tout seul
      try { peer.destroy(); } catch (e) {}
      ouvrirReseau(true, genererCodeSalon());
      return;
    }
    if (type === "peer-unavailable" && !hote) reseau.erreur = "Aucun salon avec ce code.";
    else reseau.erreur = "Connexion impossible (" + type + ").";
    reseau.etat = "erreur";
  });
}

function brancherConnexion(conn, hote) {
  reseau.conn = conn;
  reseau.etat = "connecte";
  conn.on("open", () => {
    if (reseau === null || reseau.conn !== conn) return;
    reseau.etat = "ouvert";
    defi = { phase: "salon", niveau: hote ? Math.min(nbNiveaux(), Math.max(1, selection)) : 1,
             pretLocal: false, pretAdversaire: false,
             adversaire: { x: 1, y: 1, rx: 1, ry: 1 },
             finEnvoyee: false, finAdversaire: null,
             dernierPing: 0, dernierEnvoi: 0, dernierX: 1, dernierY: 1,
             offsets: [], rtts: [] };
    if (hote) envoyerDefi({ type: "niveau", niveau: defi.niveau });
  });
  conn.on("data", (msg) => traiterMessageDefi(msg));
  conn.on("close", () => { if (reseau !== null && reseau.conn === conn) deconnexionDefi(); });
  conn.on("error", () => { if (reseau !== null && reseau.conn === conn) deconnexionDefi(); });
}

function creerSalonDefi() {
  ouvrirReseau(true, genererCodeSalon());
  mode = "defi-attente";
}

function rejoindreSalonDefi() {
  const code = saisieSalon.texte.trim().toUpperCase();
  if (code.length !== 6) {
    saisieSalon.erreur = "Un code de salon contient 6 lettres ou chiffres.";
    return;
  }
  ouvrirReseau(false, code);
  mode = "defi-attente";
}

function annulerDefi() {
  if (reseau !== null) {
    envoyerDefi({ type: "bye" });
    try { reseau.peer.destroy(); } catch (e) {}
  }
  reseau = null;
  defi = null;
  actionDemandee = ["menu", selection];
}

function deconnexionDefi() {
  const etaitOuvert = reseau !== null && reseau.etat === "ouvert";
  if (reseau !== null) { try { reseau.peer.destroy(); } catch (e) {} }
  reseau = null;
  if (defi !== null) {
    if (mode === "jeu" && etat !== null) {
      // La course continue en solo, sans toucher au chrono déjà commencé
      if (etat.statut === "en_cours" && !etat.chronoActif) {
        demarrerChrono(etat, Math.round(performance.now()));
      }
      etat.bulle = "Ton adversaire a quitté le défi.";
      etat.messageJusqua = Math.round(performance.now()) + 3000;
    }
    defi = null;
  }
  if (mode === "defi-attente" || mode === "defi-salon") {
    mode = "defi-accueil";
    if (etaitOuvert) messageDefi = ["Ton adversaire a quitté le salon.", ROUGE_ALERTE];
  }
}

function lancerDefiHote() {
  const graine = Math.floor(Math.random() * NB_GRAINES);
  const cible = Math.round(performance.now()) + DUREE_COMPTE_DEFIE;
  envoyerDefi({ type: "debut", niveau: defi.niveau, graine: graine, cible: cible });
  lancerCourseDefi(defi.niveau, graine, cible);
}

function lancerCourseDefi(niveau, graine, cibleLocale) {
  defi.phase = "compte";
  defi.niveau = niveau;
  defi.cibleLocale = cibleLocale;
  defi.finEnvoyee = false;
  defi.finAdversaire = null;
  defi.dernierEnvoi = 0;
  defi.adversaire = { x: 1, y: 1, rx: 1, ry: 1 };
  defi.dernierX = 1;
  defi.dernierY = 1;
  etat = creerNiveau(niveau, graine, true, null, null, true);
  mode = "jeu";
}

function offsetDefi() {
  const liste = defi !== null ? defi.offsets.slice().sort((a, b) => a - b) : [];
  if (liste.length === 0) return 0;
  return liste[Math.floor(liste.length / 2)];
}

function enregistrerOffsetDefi(msg) {
  if (defi === null) return;
  const arrivee = Math.round(performance.now());
  const rtt = arrivee - msg.t0;
  defi.rtts.push(rtt);
  if (defi.rtts.length > 9) defi.rtts.shift();
  defi.offsets.push(msg.t1 + rtt / 2 - arrivee);
  if (defi.offsets.length > 9) defi.offsets.shift();
}

function traiterMessageDefi(msg) {
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "ping") {
    envoyerDefi({ type: "pong", t0: msg.t0, t1: Math.round(performance.now()) });
  } else if (msg.type === "pong") {
    enregistrerOffsetDefi(msg);
  } else if (msg.type === "pret") {
    if (defi !== null) defi.pretAdversaire = !!msg.pret;
  } else if (msg.type === "niveau") {
    if (defi !== null && reseau !== null && !reseau.hote && defi.phase === "salon") {
      defi.niveau = Math.max(1, Math.min(nbNiveaux(), Math.floor(msg.niveau) || 1));
    }
  } else if (msg.type === "debut") {
    if (reseau !== null && !reseau.hote) {
      lancerCourseDefi(Math.max(1, Math.min(nbNiveaux(), Math.floor(msg.niveau) || 1)),
                       Math.floor(msg.graine) || 0, Math.round(msg.cible) - offsetDefi());
    }
  } else if (msg.type === "pos") {
    if (defi !== null && defi.adversaire) {
      defi.adversaire.x = Math.floor(msg.x);
      defi.adversaire.y = Math.floor(msg.y);
    }
  } else if (msg.type === "fin") {
    if (defi !== null) {
      defi.finAdversaire = { temps: typeof msg.temps === "number" ? msg.temps : null };
      if (etat !== null && etat.statut === "en_cours") {
        etat.bulle = msg.temps === null
          ? "Ton adversaire s'est fait manger !"
          : "Ton adversaire est sorti en " + formaterTemps(msg.temps) + " !";
        etat.messageJusqua = Math.round(performance.now()) + 3000;
      }
    }
  } else if (msg.type === "bye") {
    deconnexionDefi();
  }
}

function animerDefi(etatPartie, maintenant, course) {
  if (defi === null || defi.adversaire === null) return;
  const adv = defi.adversaire;
  if (!course) return;
  adv.rx += (adv.x - adv.rx) * 0.35;
  adv.ry += (adv.y - adv.ry) * 0.35;
  if (Math.abs(adv.rx - adv.x) < 0.01) adv.rx = adv.x;
  if (Math.abs(adv.ry - adv.y) < 0.01) adv.ry = adv.y;
  if (defi.dernierX !== etatPartie.joueur.x || defi.dernierY !== etatPartie.joueur.y
      || maintenant - defi.dernierEnvoi >= 500) {
    defi.dernierX = etatPartie.joueur.x;
    defi.dernierY = etatPartie.joueur.y;
    defi.dernierEnvoi = maintenant;
    envoyerDefi({ type: "pos", x: etatPartie.joueur.x, y: etatPartie.joueur.y });
  }
  if (etatPartie.statut !== "en_cours" && !defi.finEnvoyee) {
    defi.finEnvoyee = true;
    envoyerDefi({ type: "fin",
                  temps: etatPartie.statut === "gagne"
                    ? Math.round(tempsEcoule(etatPartie, etatPartie.fin) * 100) / 100 : null });
  }
}

function dessinerBoutonDefi(rect, texte, fond, contour) {
  rectPlein(contexteEcran, rect[0], rect[1], rect[2], rect[3], fond, 10);
  rectContour(contexteEcran, rect[0], rect[1], rect[2], rect[3], contour, 2, 10);
  dessinerTexte(texte, rect[0] + rect[2] / 2, rect[1] + rect[3] / 2, POLICES.normale, BLANC, true, true);
}

function dessinerDefiAccueil(maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("DÉFI À DEUX", milieu, 120, POLICES.titre, BLANC, true, true);
  dessinerTexte("Une course synchrone : le même labyrinthe, le même monstre, un seul gagnant.",
                milieu, 185, POLICES.normale, GRIS_CLAIR, true, true);
  dessinerTexte("Ton adversaire apparaît en bleu quand il entre dans ta lumière.",
                milieu, 215, POLICES.normale, GRIS_CLAIR, true, true);
  if (messageDefi !== null) {
    dessinerTexte(messageDefi[0], milieu, 300, POLICES.normale, messageDefi[1], true, true);
  }
  dessinerBoutonDefi(rectangleDefiCreer(), "Créer un salon  (C)", [40, 58, 110], COULEUR_ADVERSAIRE);
  dessinerBoutonDefi(rectangleDefiRejoindre(), "Rejoindre un salon  (J)", [40, 58, 110], [84, 112, 196]);
  dessinerTexte("La connexion passe par internet (WebRTC).", milieu, 530, POLICES.petite, GRIS_CLAIR, true, true);
  dessinerTexte("M : retour au menu", milieu, HAUTEUR_FENETRE - 12, POLICES.petite, GRIS_CLAIR, true, true);
}

function dessinerDefiRejoindre(maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("Rejoindre un salon", milieu, 130, POLICES.moyenne, BLANC, true, true);
  dessinerTexte("Demande le code du salon à ton adversaire (6 lettres ou chiffres).",
                milieu, 172, POLICES.normale, GRIS_CLAIR, true, true);
  const texte = saisieSalon.texte + (Math.floor(maintenant / 500) % 2 === 0 ? "_" : "");
  dessinerTexte(texte, milieu, 280, POLICES.grand, BLANC, true, true);
  if (saisieSalon.erreur !== null) {
    dessinerTexte(saisieSalon.erreur, milieu, 350, POLICES.normale, ROUGE_ALERTE, true, true);
  }
  dessinerBoutonDefi(rectangleDefiConnecter(), "Se connecter  (Entrée)", [40, 58, 110], [84, 112, 196]);
  dessinerTexte("Échap : retour   |   M : menu", milieu, HAUTEUR_FENETRE - 12, POLICES.petite, GRIS_CLAIR, true, true);
}

function dessinerDefiAttente(maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("DÉFI À DEUX", milieu, 110, POLICES.titre, BLANC, true, true);
  if (reseau === null) return;
  if (reseau.etat === "erreur") {
    dessinerTexte(reseau.erreur, milieu, 280, POLICES.normale, ROUGE_ALERTE, true, true);
  } else if (reseau.hote) {
    dessinerTexte("Ton salon :", milieu, 200, POLICES.normale, GRIS_CLAIR, true, true);
    const rectCode = rectangleDefiSalonCode();
    rectPlein(contexteEcran, rectCode[0], rectCode[1], rectCode[2], rectCode[3], [30, 32, 50], 12);
    rectContour(contexteEcran, rectCode[0], rectCode[1], rectCode[2], rectCode[3], COULEUR_ADVERSAIRE, 2, 12);
    dessinerTexte(reseau.codeSalon, milieu, rectCode[1] + 42, POLICES.grand, OR, true, true);
    dessinerTexte("Clic sur le code : le copier   |   Communique-le à ton adversaire.",
                  milieu, rectCode[1] + 100, POLICES.normale, GRIS_CLAIR, true, true);
    dessinerTexte(reseau.etat === "ouvert" ? "Ton adversaire arrive..."
                  : "En attente d'un adversaire...", milieu, 400, POLICES.normale, BLANC, true, true);
  } else {
    dessinerTexte("Connexion au salon " + reseau.codeSalon + " ...",
                  milieu, 280, POLICES.moyenne, BLANC, true, true);
  }
  if (copie.message !== null && maintenant < copie.message[2]) {
    dessinerTexte(copie.message[0], milieu, 470, POLICES.normale, copie.message[1], true, true);
  }
  dessinerBoutonDefi(rectangleDefiAnnuler(), "Annuler  (M)", [42, 42, 54], [84, 84, 100]);
}

function dessinerDefiSalon(maintenant) {
  contexteEcran.fillStyle = css(NOIR);
  contexteEcran.fillRect(0, 0, LARGEUR_FENETRE, HAUTEUR_FENETRE);
  const milieu = LARGEUR_FENETRE / 2;
  dessinerTexte("Salon " + reseau.codeSalon, milieu, 100, POLICES.moyenne, BLANC, true, true);
  dessinerTexte("Ton adversaire est connecté.", milieu, 148, POLICES.normale, VERT, true, true);

  const [l, h, dl] = parametresNiveau(defi.niveau);
  dessinerTexte(reseau.hote
                ? "Niveau : " + defi.niveau + "   (flèches pour changer)"
                : "Niveau choisi par l'hôte : " + defi.niveau,
                milieu, 230, POLICES.normale, BLANC, true, true);
  dessinerTexte("Labyrinthe " + l + " x " + h + ", " + descriptionMonstre(dl),
                milieu, 262, POLICES.normale, GRIS_CLAIR, true, true);

  dessinerTexte("Toi : " + (defi.pretLocal ? "prêt" : "pas prêt") + "   (Entrée pour changer)",
                milieu, 330, POLICES.normale, defi.pretLocal ? VERT : GRIS_CLAIR, true, true);
  dessinerTexte("Adversaire : " + (defi.pretAdversaire ? "prêt" : "pas prêt"),
                milieu, 362, POLICES.normale, defi.pretAdversaire ? VERT : GRIS_CLAIR, true, true);

  dessinerBoutonDefi(rectangleDefiPret(), defi.pretLocal ? "Pas prêt  (Entrée)" : "Prêt  (Entrée)",
                     defi.pretLocal ? [50, 110, 60] : [40, 58, 110],
                     defi.pretLocal ? [90, 160, 100] : [84, 112, 196]);
  if (reseau.hote) {
    const pretLancer = defi.pretLocal && defi.pretAdversaire;
    dessinerBoutonDefi(rectangleDefiLancer(),
                       pretLancer ? "Lancer la course  (Espace)" : "Lancer la course",
                       pretLancer ? [40, 58, 110] : [42, 42, 54],
                       pretLancer ? COULEUR_ADVERSAIRE : [84, 84, 100]);
  }
  dessinerTexte("M : quitter le salon", milieu, HAUTEUR_FENETRE - 12, POLICES.petite, GRIS_CLAIR, true, true);
}

// La page du défi s'ouvre directement sur l'écran « Défi à deux » :
// le menu Classique reste accessible avec M depuis cet écran.
mode = "defi-accueil";
