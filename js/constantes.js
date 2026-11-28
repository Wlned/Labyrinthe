"use strict";
/* ======================================================================
   LABYRINTHE 2 — le même jeu que laby4.py, réécrit en JavaScript.
   Fichier unique, sans dépendance : double-clique dessus pour jouer.
   Les numéros de labyrinthes sont COMPATIBLES avec la version Python :
   « 14-733602 » donne exactement le même labyrinthe partout.
   ====================================================================== */

// ----------------------------------------------------------------------
// RÉGLAGES (identiques à laby4.py)
// ----------------------------------------------------------------------
const TAILLE_CASE = 28;
const SOUS_DIVISION = 4;
const VUE_COLONNES = 35;
const VUE_LIGNES = 21;
const HAUTEUR_BANDEAU = 66;

const NB_NIVEAUX_FACILES = 8;
const NB_NIVEAUX_CLASSIQUES = 8;
const NB_NIVEAUX_EXTREMES = 8;
const NB_NIVEAUX = NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES + NB_NIVEAUX_EXTREMES;
const TAILLES_NIVEAUX_EXTREMES = [[61, 41], [71, 47], [81, 53], [91, 59],
                                  [101, 65], [111, 71], [121, 77], [131, 81]];
const DELAIS_NIVEAUX_FACILES = [null, null, 1200, 1100, 1000, 900, 800, 700];
const LARGEUR_INIT = 21;
const HAUTEUR_INIT = 15;
const LARGEUR_MAX = 61;
const HAUTEUR_MAX = 39;
const RAYON_VISION = 5;
const CASES_PAR_TROU = 30;
const CASES_PAR_TROU_EXTREMES = 100;
const NB_GRAINES = 1000000;

const NIVEAU_LIBRE = NB_NIVEAUX + 1;
const TAILLE_LIBRE_MIN = [LARGEUR_INIT, HAUTEUR_INIT];
const TAILLE_LIBRE_MAX = [393, 243];
const VISION_LIBRE_MIN = 2;
const VISION_LIBRE_MAX = 20;
const DELAIS_LIBRES = [null, 1500, 1200, 1000, 800, 650, 550, 450, 370, 300, 250, 200, 160, 130, 100];
const MEMOIRES_LIBRES = [0, 25, 50, 100, 200, 400, 800, 1600, 3200, 6400, null];
const REGLAGES_LIBRES_DEFAUT = { taille: 0.23, monstre: 8, vision: RAYON_VISION, memoire: 0 };
const SEUIL_CELLULES_CHAMP = 40000;
const SEUIL_CHAMP_PROCHE = 40;
const AGE_MAX_CHAMP = 10;
const MEMOIRE_DU_LABYRINTHE = false;
const VITESSE_CAMERA = 0.15;

const DELAI_MONSTRE_INIT = 550;
const DELAI_MONSTRE_MIN = 250;
const PAUSE_DEPART = 2000;
const DISTANCE_MIN_DEPART = 12;
const DISTANCE_ALERTE = 10;

const DUREE_FONDU = 350;
const DUREE_SECOUSSE_FIN = 450;
const VITESSE_REJEU_MIN = 0.5;
const VITESSE_REJEU_MAX = 200.0;
const DUREE_REJEU_CIBLE = 20;

const SECONDES_PAR_CASE_3_ETOILES = 0.5;
const SECONDES_PAR_CASE_2_ETOILES = 1.0;

const COLONNES_MENU = 8;

const LARGEUR_VUE_PX = VUE_COLONNES * TAILLE_CASE;
const HAUTEUR_VUE_PX = VUE_LIGNES * TAILLE_CASE;
const LARGEUR_FENETRE = LARGEUR_VUE_PX;
const HAUTEUR_FENETRE = HAUTEUR_VUE_PX + HAUTEUR_BANDEAU;

const VERSION_SAUVEGARDE = 3;
// Même clé que la version pygbag : la progression est partagée entre les deux.
const CLE_STOCKAGE = "labyrinthe_progression";

const MUR = 1;
const COULOIR = 0;

const NOIR = [8, 8, 14];
const MUR_VISIBLE = [70, 80, 120];
const MUR_MEMOIRE = [32, 36, 55];
const SOL_VISIBLE = [190, 190, 170];
const SOL_MEMOIRE = [50, 50, 55];
const COULEUR_JOUEUR = [60, 200, 90];
const COULEUR_MONSTRE = [220, 50, 50];
const COULEUR_SORTIE = [240, 200, 40];
const BLANC = [240, 240, 240];
const GRIS_CLAIR = [160, 160, 175];
const BLEU_NIVEAU = [50, 70, 130];
const GRIS_VERROU = [40, 40, 52];
const VERT = [60, 200, 90];
const ORANGE = [240, 150, 50];
const ROUGE_ALERTE = [230, 70, 70];
const OR = [250, 205, 50];
const GRIS_ETOILE = [95, 95, 110];

const COULEUR_COEUR = [235, 80, 130];
const COULEUR_ADVERSAIRE = [70, 130, 245];
const NOMS_DIFFICULTE = ["Très facile", "Facile", "Moyenne", "Difficile", "Épuisante"];
const COULEURS_DIFFICULTE = [[90, 200, 120], [150, 200, 90], [240, 190, 60],
                             [240, 150, 50], [230, 70, 70]];
const LIGNE_FAVORIS = 96;
const NB_FAVORIS_VISIBLES = Math.floor((HAUTEUR_VUE_PX - 100) / LIGNE_FAVORIS);
const UNITES_APERCU = 20;

const MUR_BILAN = [28, 30, 48];
const SOL_BILAN = [92, 92, 104];
const TRACE_JOUEUR = [60, 200, 90];
const TRACE_COURT = [250, 205, 50];
const TRACE_MONSTRE = [150, 20, 45];
const COULEURS_MONSTRES = [TRACE_MONSTRE, [230, 120, 40], [120, 60, 170],
                           [200, 160, 30], [90, 110, 180], [40, 180, 170]];

const DIRECTIONS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

const POLICES = {
  petite: "14px Arial, sans-serif",
  numero: "bold 40px Arial, sans-serif",
  normale: "16px Arial, sans-serif",
  moyenne: "bold 26px Arial, sans-serif",
  grand: "bold 44px Arial, sans-serif",
  titre: "bold 56px Arial, sans-serif",
};

// Clé numérique d'une case : y * 512 + x (les labyrinthes font au plus 393 x 243)
function cleCase(x, y) { return y * 512 + x; }
function xDeCle(cle) { return cle % 512; }
function yDeCle(cle) { return Math.floor(cle / 512); }
