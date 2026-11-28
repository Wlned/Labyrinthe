"use strict";
// ----------------------------------------------------------------------
// 8 ter) AUDIO — sons synthétisés en WebAudio, aucun fichier à charger.
// Le contexte est créé au premier geste du joueur (politique navigateurs).
// Touche X : couper/rétablir, mémorisé dans progression.sons.
// ----------------------------------------------------------------------
let contexteAudio = null;
let prochainBattement = 0;

function sonsActifs(progressionLocale) {
  const progressionRef = progressionLocale || (typeof progression !== "undefined" ? progression : null);
  return !progressionRef || progressionRef.sons !== false;
}

function activerAudio() {
  if (contexteAudio !== null) return;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) contexteAudio = new Ctor();
  } catch (e) { contexteAudio = null; }
}

function tonAudio(frequenceDebut, frequenceFin, duree, type, volume) {
  if (contexteAudio === null || !sonsActifs()) return;
  try {
    const maintenant = contexteAudio.currentTime;
    const oscillateur = contexteAudio.createOscillator();
    const gain = contexteAudio.createGain();
    oscillateur.type = type;
    oscillateur.frequency.setValueAtTime(frequenceDebut, maintenant);
    oscillateur.frequency.exponentialRampToValueAtTime(Math.max(1, frequenceFin), maintenant + duree);
    gain.gain.setValueAtTime(volume, maintenant);
    gain.gain.exponentialRampToValueAtTime(0.0001, maintenant + duree);
    oscillateur.connect(gain).connect(contexteAudio.destination);
    oscillateur.start(maintenant);
    oscillateur.stop(maintenant + duree + 0.02);
  } catch (e) {}
}

function jouerSonPiece() {
  tonAudio(880, 1420, 0.09, "sine", 0.16);
}
function jouerSonSecret() {
  tonAudio(240, 90, 0.28, "triangle", 0.2);
}
function programmerAudio(fonction, delai) {
  if (typeof setTimeout === "function") setTimeout(fonction, delai);
  else fonction();
}

function jouerSonVictoire() {
  tonAudio(523, 523, 0.12, "sine", 0.18);
  programmerAudio(() => tonAudio(659, 659, 0.12, "sine", 0.18), 110);
  programmerAudio(() => tonAudio(784, 784, 0.12, "sine", 0.18), 220);
  programmerAudio(() => tonAudio(1047, 1047, 0.25, "sine", 0.2), 330);
}
function jouerSonMort() {
  tonAudio(220, 60, 0.45, "sawtooth", 0.22);
}
function jouerSonBattement(intensite) {
  const force = 0.1 + 0.2 * intensite;
  tonAudio(90, 55, 0.11, "sine", force);
  programmerAudio(() => tonAudio(80, 50, 0.1, "sine", force * 0.7), 140);
}

// Appelé à chaque image en jeu : battements de plus en plus rapprochés
// quand le monstre approche.
function mettreAJourBattement(intensite, maintenant) {
  if (contexteAudio === null || !sonsActifs() || intensite < 0.25) return;
  if (maintenant < prochainBattement) return;
  jouerSonBattement(intensite);
  prochainBattement = maintenant + 900 - 560 * intensite;
}

function basculerSons(progressionLocale) {
  progressionLocale.sons = progressionLocale.sons === false;
  sauvegarderProgression(progressionLocale);
}
