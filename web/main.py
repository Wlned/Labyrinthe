"""
LABYRINTHE 2 — jeu en Python avec pygame

Ce que contient le jeu :
  1. Un labyrinthe classique vu de dessus, généré au hasard à chaque partie
  2. Un monstre qui te poursuit (il connaît toujours le plus court chemin)
  3. Un brouillard de guerre avec une LUMIÈRE DÉGRADÉE : la lueur s'estompe
     doucement avec la distance et vacille, comme une lampe torche.
     Par défaut, tu ne vois QUE ce qui est éclairé : les zones que tu quittes
     retombent dans le noir et c'est à toi de mémoriser le plan (réglage
     MEMOIRE_DU_LABYRINTHE pour changer ça)
  4. Une alerte quand le monstre est tout près sans que tu le voies (bord rouge
     qui pulse, puis TREMBLEMENT de l'écran), sans jamais indiquer la direction
  5. Au départ, il y a toujours une bifurcation entre le monstre et toi
  6. Un menu de niveaux qui se débloquent un par un
  7. Un CHRONO : meilleur temps par niveau et note de 1 à 3 étoiles (sauvegardés)
  8. Une CAMÉRA qui suit le joueur : les labyrinthes sont plus grands que l'écran
  9. Des FONDUS au noir entre le menu et les niveaux
 10. 24 niveaux : les niveaux 1 à 8 sont FACILES (labyrinthe de la taille du niveau 1 ;
     niveaux 1 et 2 sans monstre, puis monstres très lents à lents), les niveaux
     9 à 16 sont les niveaux classiques (labyrinthes de plus en plus grands) et les
     niveaux 17 à 24 sont EXTRÊMES (labyrinthes gigantesques, monstre jamais plus
     rapide qu'au niveau 16)
 11. Un BILAN de parcours à la fin de chaque niveau (touche V) : tout le labyrinthe,
     ton chemin, le plus court chemin et le chemin parcouru par le monstre (son point
     de départ est marqué d'une grande croix)
 12. Chaque labyrinthe a un NUMÉRO (par exemple 17-483920, affiché pendant la partie et à
     la fin de chaque niveau). La touche L rejoue exactement le même labyrinthe (mais le
     record de temps n'est alors pas enregistré : le jeu dit seulement de combien tu le bats)
 13. Un bouton (ou la touche Suppr) pour EFFACER ta progression, avec confirmation
 14. Un REJEU ANIMÉ (touche F) : tes déplacements et ceux du monstre rejoués en accéléré,
     avec un curseur pour régler la vitesse, une pause et une barre de temps
 15. Un MODE LIBRE (bouton en bas à gauche du menu) : un écran de réglage permet de choisir
     la taille du labyrinthe (jusqu'à environ 3 fois le niveau 24), la vitesse du monstre
     (ou pas de monstre), la portée de vue et la mémoire du labyrinthe, de « aucun souvenir »
     à « tout est enregistré ». Pas de records ni d'étoiles dans ce mode.
 16. Le numéro d'un labyrinthe est COPIABLE : clique dessus (dans le bandeau, sur les
     écrans de fin ou dans les favoris) pour l'afficher en grand, le sélectionner et le
     copier (Ctrl+C ou bouton « Copier »), pour le donner à un ami
 17. Entrer le NUMÉRO d'un labyrinthe (touche C ou le bouton « Entrer un numéro » du
     menu) pour le rejouer, même si le niveau est verrouillé chez toi ; Ctrl+V y colle
     un numéro copié
 18. Des FAVORIS (touche J à la fin d'un niveau) : tu mets un cœur sur les labyrinthes
     que tu veux refaire, en notant la difficulté que tu as ressentie (de « très facile »
     à « épuisante »). La liste des favoris (touche F du menu) montre un APERÇU EN
     DAMIER de chaque labyrinthe (une unité sur deux, la forme générale sans les
     trajets) ; maintiens V pour dévoiler EN GRAND celui qui est choisi

Installation :   pip install pygame
Lancement   :    python labyrinthe.py

Version WEB : ce fichier est adapté pour tourner dans le navigateur (build pygbag,
dossier web/ de ce dépôt) : la sauvegarde passe par le localStorage du navigateur et
le presse-papiers par les API JavaScript. La version de bureau est inchangée.

Commandes :
  Dans le menu :  flèches (ou souris) pour choisir, Entrée / Espace / clic pour jouer,
                  C (ou le bouton « Entrer un numéro ») pour rejouer un labyrinthe dont
                  tu connais le numéro, F (ou le bouton « Favoris ») pour tes favoris,
                  L (ou le bouton « Mode libre ») pour le mode libre,
                  Suppr (ou le bouton en bas à droite) pour effacer ta progression,
                  Échap pour quitter
  Favoris :       haut / bas (ou clic) pour choisir, Entrée pour jouer, D pour changer
                  la difficulté ressentie, J ou Suppr pour retirer le cœur, V (maintenu)
                  pour dévoiler en grand le labyrinthe choisi, M pour revenir au menu
  Réglage du mode libre : haut / bas pour choisir un réglage, gauche / droite pour le
                  modifier (ou la souris), Entrée pour jouer, D pour les valeurs par défaut,
                  M pour revenir au menu
  Pendant le jeu: flèches ou Z/Q/S/D pour se déplacer, M pour revenir au menu,
                  clic sur le numéro du labyrinthe (en bas) : l'afficher en grand pour
                  le copier (le temps et le monstre sont alors mis en pause)
  À la fin d'un niveau (victoire OU défaite) :
      R pour un NOUVEAU labyrinthe du même niveau, L pour rejouer EXACTEMENT le même
      labyrinthe, M pour le menu
      J pour mettre un CŒUR sur ce labyrinthe (favori) et noter la difficulté que tu
      as ressentie, clic sur le numéro du labyrinthe pour l'afficher et le copier
      V pour voir le parcours (le tien, le plus court chemin et celui du monstre)
      F pour voir le rejeu animé (Entrée : pause, flèches : vitesse, Retour arrière : début)
      P (mode libre seulement) pour revenir aux réglages
      (et Espace pour passer au niveau suivant après une victoire)
"""

import bisect
import asyncio
import json
import math
import os
import random
import sys
import time
from collections import OrderedDict, deque

import pygame

# Détection du navigateur (build pygbag/WebAssembly) : dans ce cas la sauvegarde
# passe par le localStorage et le presse-papiers par les API JavaScript.
try:
    from js import localStorage as STOCKAGE_WEB
    SUR_WEB = True
except ImportError:
    STOCKAGE_WEB = None
    SUR_WEB = False

if SUR_WEB:
    # pygbag démarre en mode « reproductible » : le hasard repart du même point
    # à chaque chargement de la page, et les premiers niveaux seraient toujours
    # les mêmes labyrinthes. On ré-amorce le hasard avec l'heure réelle.
    random.seed(time.time_ns())

# ----------------------------------------------------------------------
# RÉGLAGES (tu peux les modifier pour changer le jeu)
# ----------------------------------------------------------------------
TAILLE_CASE = 28           # taille d'une case en pixels (doit être divisible par SOUS_DIVISION)
SOUS_DIVISION = 4          # chaque case éclairée est dessinée en 4 x 4 petits blocs (lumière douce)
VUE_COLONNES = 35          # nombre de cases visibles en largeur à l'écran (fenêtre de 980 pixels)
VUE_LIGNES = 21            # nombre de cases visibles en hauteur à l'écran (fenêtre de 654 pixels avec le bandeau)
HAUTEUR_BANDEAU = 66       # zone de texte en bas de la fenêtre (3 lignes dans l'écran de bilan)

NB_NIVEAUX_FACILES = 8     # niveaux 1 à 8 : faciles (labyrinthe de la taille du niveau 1)
NB_NIVEAUX_CLASSIQUES = 8  # niveaux 9 à 16 : labyrinthes de plus en plus grands, monstre de plus en plus rapide
NB_NIVEAUX_EXTREMES = 8    # niveaux 17 à 24 : labyrinthes GIGANTESQUES
NB_NIVEAUX = NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES + NB_NIVEAUX_EXTREMES   # niveaux proposés dans le menu
# Taille (largeur, hauteur) du labyrinthe de chaque niveau extrême : des nombres IMPAIRS.
# Pour comparaison, le niveau 16 mesure 49 x 29 et l'écran de jeu affiche 35 x 21 cases.
TAILLES_NIVEAUX_EXTREMES = [(61, 41), (71, 47), (81, 53), (91, 59),
                            (101, 65), (111, 71), (121, 77), (131, 81)]
# Vitesse du monstre dans chaque niveau facile : millisecondes entre deux pas.
# Plus le nombre est GRAND, plus le monstre est lent. None = pas de monstre du tout.
DELAIS_NIVEAUX_FACILES = [None, None, 1200, 1100, 1000, 900, 800, 700]
LARGEUR_INIT = 21          # largeur du labyrinthe au niveau 1 (nombre IMPAIR)
HAUTEUR_INIT = 15          # hauteur du labyrinthe au niveau 1 (nombre IMPAIR)
LARGEUR_MAX = 61           # le labyrinthe grandit à chaque niveau, jusqu'à cette limite
HAUTEUR_MAX = 39
RAYON_VISION = 5           # distance de vue du joueur, en cases
CASES_PAR_TROU = 30        # niveaux 1 à 16 : 1 mur percé pour 30 cases (boucles et raccourcis)
CASES_PAR_TROU_EXTREMES = 100   # niveaux 17 à 24 : bien moins de raccourcis, donc des chemins très tortueux
NB_GRAINES = 1_000_000     # un labyrinthe est identifié par son niveau et une « graine » de 0 à 999 999

# ---- Mode libre ----
NIVEAU_LIBRE = NB_NIVEAUX + 1                 # le « niveau » 25 : le mode libre
TAILLE_LIBRE_MIN = (LARGEUR_INIT, HAUTEUR_INIT)   # taille minimale : celle du niveau 1 (21 x 15)
TAILLE_LIBRE_MAX = (393, 243)                 # taille maximale : environ 3 fois celle du niveau 24
VISION_LIBRE_MIN = 2                          # portée de vue minimale, en cases
VISION_LIBRE_MAX = 20                         # portée de vue maximale
# Vitesse du monstre : millisecondes entre deux pas (plus c'est petit, plus il est rapide)
# None = pas de monstre. Le curseur parcourt cette liste de gauche à droite.
DELAIS_LIBRES = [None, 1500, 1200, 1000, 800, 650, 550, 450, 370, 300, 250, 200, 160, 130, 100]
# Mémoire : nombre de cases qu'on se rappelle EN PLUS de celles qu'on voit.
# 0 = aucun souvenir (vision normale) ; None = tout est enregistré.
MEMOIRES_LIBRES = [0, 25, 50, 100, 200, 400, 800, 1600, 3200, 6400, None]
# Réglages proposés la première fois (taille : de 0 = minimale à 1 = maximale)
REGLAGES_LIBRES_DEFAUT = {"taille": 0.23, "monstre": 8, "vision": RAYON_VISION, "memoire": 0}
# Calcul du chemin du monstre dans les très grands labyrinthes (voir pas_monstre_rapide)
SEUIL_CELLULES_CHAMP = 40000   # à partir de cette taille (en cases), le monstre économise ses calculs
SEUIL_CHAMP_PROCHE = 40        # à moins de 40 cases (en ligne droite), calcul toujours exact
AGE_MAX_CHAMP = 10             # sinon, on refait le calcul au plus tous les 10 pas du monstre
MEMOIRE_DU_LABYRINTHE = False   # False : seules les cases éclairées sont visibles (tu dois mémoriser)
                                # True  : les cases déjà vues restent affichées en sombre
VITESSE_CAMERA = 0.15      # 0 = la caméra ne bouge pas, 1 = elle colle au joueur d'un coup

DELAI_MONSTRE_INIT = 550   # millisecondes entre deux pas du monstre (niveau 9, le 1er niveau classique)
DELAI_MONSTRE_MIN = 250    # le monstre ne sera jamais plus rapide que ça
PAUSE_DEPART = 2000        # le monstre attend un peu au début (millisecondes)
DISTANCE_MIN_DEPART = 12   # au départ, le monstre est à au moins 12 pas du joueur
DISTANCE_ALERTE = 10       # à moins de 10 pas (par les couloirs), on sent sa présence

DUREE_FONDU = 350          # durée de chaque fondu au noir (millisecondes)
DUREE_SECOUSSE_FIN = 450   # durée du tremblement quand le monstre t'attrape
VITESSE_REJEU_MIN = 0.5    # rejeu animé : vitesse la plus lente (1 = vitesse réelle)
VITESSE_REJEU_MAX = 200.0  # rejeu animé : vitesse la plus rapide
DUREE_REJEU_CIBLE = 20     # rejeu animé : durée visée (en secondes) avec la vitesse proposée au départ

# Étoiles : on compare ton temps à la longueur du plus court chemin du labyrinthe
SECONDES_PAR_CASE_3_ETOILES = 0.5   # 3 étoiles si temps <= 0,5 s x longueur du plus court chemin
SECONDES_PAR_CASE_2_ETOILES = 1.0   # 2 étoiles si temps <= 1,0 s x longueur du plus court chemin

COLONNES_MENU = 8          # nombre de niveaux par ligne dans le menu

# Tailles déduites des réglages ci-dessus (ne pas modifier)
LARGEUR_VUE_PX = VUE_COLONNES * TAILLE_CASE
HAUTEUR_VUE_PX = VUE_LIGNES * TAILLE_CASE
LARGEUR_FENETRE = LARGEUR_VUE_PX
HAUTEUR_FENETRE = HAUTEUR_VUE_PX + HAUTEUR_BANDEAU

# Fichier de sauvegarde (créé automatiquement à côté de ce programme)
# Version 2 = numérotation à 16 niveaux. Une sauvegarde plus ancienne (sans numéro de
# version) est convertie automatiquement : ses niveaux 1 à 8 deviennent les niveaux 9 à 16.
VERSION_SAUVEGARDE = 3
FICHIER_SAUVEGARDE = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                  "sauvegarde_labyrinthe.json")
CLE_STOCKAGE = "labyrinthe_progression"   # clé du localStorage (build web/pygbag)
REPERTOIRE_POLICES = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts")

MUR = 1
COULOIR = 0

# Couleurs (rouge, vert, bleu)
NOIR = (8, 8, 14)
MUR_VISIBLE = (70, 80, 120)
MUR_MEMOIRE = (32, 36, 55)
SOL_VISIBLE = (190, 190, 170)
SOL_MEMOIRE = (50, 50, 55)
COULEUR_JOUEUR = (60, 200, 90)
COULEUR_MONSTRE = (220, 50, 50)
COULEUR_SORTIE = (240, 200, 40)
BLANC = (240, 240, 240)
GRIS_CLAIR = (160, 160, 175)
BLEU_NIVEAU = (50, 70, 130)
GRIS_VERROU = (40, 40, 52)
VERT = (60, 200, 90)
ORANGE = (240, 150, 50)
ROUGE_ALERTE = (230, 70, 70)
OR = (250, 205, 50)
GRIS_ETOILE = (95, 95, 110)

# Favoris : le cœur et la difficulté ressentie (de « très facile » à « épuisante »)
COULEUR_COEUR = (235, 80, 130)
NOMS_DIFFICULTE = ["Très facile", "Facile", "Moyenne", "Difficile", "Épuisante"]
COULEURS_DIFFICULTE = [(90, 200, 120), (150, 200, 90), (240, 190, 60),
                       (240, 150, 50), (230, 70, 70)]
LIGNE_FAVORIS = 96            # hauteur d'une ligne de la liste des favoris, en pixels
NB_FAVORIS_VISIBLES = (HAUTEUR_VUE_PX - 100) // LIGNE_FAVORIS   # lignes visibles à l'écran
UNITES_APERCU = 20            # aperçu des favoris : le damier vise ~20 unités sur le grand côté

# Couleurs du bilan de parcours
MUR_BILAN = (28, 30, 48)
SOL_BILAN = (92, 92, 104)
TRACE_JOUEUR = (60, 200, 90)       # ton parcours
TRACE_COURT = (250, 205, 50)       # le plus court chemin
TRACE_MONSTRE = (150, 20, 45)      # le parcours du monstre : rouge sombre (bordeaux)

DIRECTIONS = [(0, -1), (0, 1), (-1, 0), (1, 0)]


# ----------------------------------------------------------------------
# COULEURS : mélanges et palettes pour la lumière dégradée
# ----------------------------------------------------------------------
def melanger_couleurs(couleur1, couleur2, t):
    """Mélange deux couleurs : t = 0 donne couleur1, t = 1 donne couleur2."""
    return tuple(int(couleur1[i] + (couleur2[i] - couleur1[i]) * t) for i in range(3))


def assombrir(couleur, facteur):
    """Multiplie une couleur par 'facteur' (entre 0 et 1) : plus petit = plus sombre."""
    return tuple(int(c * facteur) for c in couleur)


# Une palette = 17 couleurs allant de "dans l'ombre" à "en pleine lumière".
# Avec de la mémoire, "l'ombre" est la couleur du souvenir ; sans mémoire, la lumière
# se fond directement dans le noir du fond.
NB_PALIERS = 16


def fabriquer_palette(ombre, lumiere):
    return [melanger_couleurs(ombre, lumiere, i / NB_PALIERS) for i in range(NB_PALIERS + 1)]


PALETTE_MUR_SANS = fabriquer_palette(NOIR, MUR_VISIBLE)
PALETTE_SOL_SANS = fabriquer_palette(NOIR, SOL_VISIBLE)
PALETTE_MUR_AVEC = fabriquer_palette(MUR_MEMOIRE, MUR_VISIBLE)
PALETTE_SOL_AVEC = fabriquer_palette(SOL_MEMOIRE, SOL_VISIBLE)
# Palettes des niveaux 1 à 24 (selon le réglage MEMOIRE_DU_LABYRINTHE)
PALETTE_MUR = PALETTE_MUR_AVEC if MEMOIRE_DU_LABYRINTHE else PALETTE_MUR_SANS
PALETTE_SOL = PALETTE_SOL_AVEC if MEMOIRE_DU_LABYRINTHE else PALETTE_SOL_SANS


# ----------------------------------------------------------------------
# 1) GÉNÉRATION DU LABYRINTHE
# ----------------------------------------------------------------------
def entier_aleatoire(rng, n):
    """Un entier au hasard entre 0 et n - 1.
    On n'utilise que rng.random() : pour une même graine, le résultat est identique
    sur toutes les versions de Python (c'est ce qui permet de retrouver un labyrinthe
    à partir de son numéro)."""
    return min(n - 1, int(rng.random() * n))


def choisir(rng, liste):
    """Un élément de la liste, tiré au hasard."""
    return liste[entier_aleatoire(rng, len(liste))]


def melanger(rng, liste):
    """Mélange la liste sur place (méthode de Fisher-Yates)."""
    for i in range(len(liste) - 1, 0, -1):
        j = entier_aleatoire(rng, i + 1)
        liste[i], liste[j] = liste[j], liste[i]


def code_labyrinthe(niveau, graine):
    """Numéro d'un labyrinthe, à noter ou à partager : par exemple « 17-483920 »."""
    return f"{niveau}-{graine:06d}"


def generer_labyrinthe(largeur, hauteur, cases_par_trou=CASES_PAR_TROU, rng=random):
    """Crée un labyrinthe sous forme de liste de listes.
    grille[y][x] vaut MUR (1) ou COULOIR (0).

    Méthode : on part d'une grille pleine de murs, puis on "creuse" des
    couloirs en avançant au hasard et en revenant en arrière quand on est
    bloqué (algorithme du « parcours en profondeur »).
    'rng' est le générateur de hasard : avec la même graine, on obtient le même labyrinthe.
    """
    grille = [[MUR for _ in range(largeur)] for _ in range(hauteur)]

    x, y = 1, 1
    grille[y][x] = COULOIR
    pile = [(x, y)]  # les cases par lesquelles on est passé

    while pile:
        x, y = pile[-1]
        # Voisins situés 2 cases plus loin, encore pleins de murs
        voisins = []
        for dx, dy in DIRECTIONS:
            nx, ny = x + dx * 2, y + dy * 2
            if 1 <= nx < largeur - 1 and 1 <= ny < hauteur - 1 and grille[ny][nx] == MUR:
                voisins.append((nx, ny, dx, dy))

        if voisins:
            nx, ny, dx, dy = choisir(rng, voisins)
            grille[y + dy][x + dx] = COULOIR  # on casse le mur entre les deux
            grille[ny][nx] = COULOIR
            pile.append((nx, ny))
        else:
            pile.pop()  # cul-de-sac : on revient en arrière

    # On perce quelques murs au hasard pour créer des boucles.
    # Sans ça, il n'y aurait qu'un seul chemin entre deux points : pas moyen
    # de contourner le monstre.
    nb_trous = (largeur * hauteur) // cases_par_trou
    essais = 0
    while nb_trous > 0 and essais < 4000:
        essais += 1
        x = 1 + entier_aleatoire(rng, largeur - 2)
        y = 1 + entier_aleatoire(rng, hauteur - 2)
        if grille[y][x] == MUR:
            # On ne perce que si le mur sépare deux couloirs en ligne droite
            horizontal = grille[y][x - 1] == COULOIR and grille[y][x + 1] == COULOIR
            vertical = grille[y - 1][x] == COULOIR and grille[y + 1][x] == COULOIR
            if horizontal or vertical:
                grille[y][x] = COULOIR
                nb_trous -= 1

    return grille


# ----------------------------------------------------------------------
# 2) OUTILS : DISTANCES, CHEMINS, VISION
# ----------------------------------------------------------------------
def calculer_distances(grille, depart, arret=None):
    """Renvoie un dictionnaire {(x, y): nombre de pas depuis 'depart'}.
    C'est un parcours en largeur (BFS) : on explore cercle après cercle.
    Si 'arret' est donné, on s'arrête dès que cette case est atteinte (plus rapide)."""
    distances = {depart: 0}
    file = deque([depart])
    while file:
        x, y = file.popleft()
        for dx, dy in DIRECTIONS:
            voisin = (x + dx, y + dy)
            if voisin not in distances and grille[voisin[1]][voisin[0]] == COULOIR:
                distances[voisin] = distances[(x, y)] + 1
                if voisin == arret:
                    return distances
                file.append(voisin)
    return distances


def distance_chemin(grille, depart, arrivee, limite):
    """Nombre de pas pour aller de 'depart' à 'arrivee' par les couloirs.
    Renvoie None si c'est plus loin que 'limite' (on s'arrête alors de chercher,
    ce qui rend le calcul très rapide)."""
    if depart == arrivee:
        return 0
    vus = {depart: 0}
    file = deque([depart])
    while file:
        courant = file.popleft()
        if vus[courant] >= limite:
            continue
        for dx, dy in DIRECTIONS:
            voisin = (courant[0] + dx, courant[1] + dy)
            if voisin not in vus and grille[voisin[1]][voisin[0]] == COULOIR:
                vus[voisin] = vus[courant] + 1
                if voisin == arrivee:
                    return vus[voisin]
                file.append(voisin)
    return None


def trouver_chemin(distances, cible):
    """Reconstruit le plus court chemin entre le point de départ des 'distances'
    (distance 0) et 'cible'. Renvoie la liste des cases, départ en premier."""
    chemin = [cible]
    courant = cible
    while distances[courant] > 0:
        for dx, dy in DIRECTIONS:
            voisin = (courant[0] + dx, courant[1] + dy)
            if distances.get(voisin, -1) == distances[courant] - 1:
                courant = voisin
                break
        chemin.append(courant)
    chemin.reverse()
    return chemin


def a_une_issue_de_secours(grille, chemin, taille_suffisante=12):
    """Vérifie qu'on peut s'échapper sur le chemin joueur -> monstre.

    Il faut une BIFURCATION que le joueur atteint avant le monstre (donc dans
    la première moitié du chemin), et dont la branche de côté n'est pas un
    simple petit cul-de-sac : soit elle forme une boucle qui permet de
    contourner, soit elle mène vers une zone d'au moins 'taille_suffisante' cases.
    """
    n = len(chemin) - 1
    sur_le_chemin = set(chemin)
    for i in range(1, n):
        if 2 * i >= n:   # au-delà de la moitié, le monstre y serait avant le joueur
            break
        fx, fy = chemin[i]
        precedent, suivant = chemin[i - 1], chemin[i + 1]
        for dx, dy in DIRECTIONS:
            depart = (fx + dx, fy + dy)
            # La branche de côté : un couloir voisin qui n'est pas sur le chemin
            if grille[depart[1]][depart[0]] != COULOIR or depart in (precedent, suivant):
                continue
            # On explore cette branche, sans repasser par la bifurcation
            vues = {(fx, fy), depart}
            file = deque([depart])
            while file:
                x, y = file.popleft()
                for ddx, ddy in DIRECTIONS:
                    voisin = (x + ddx, y + ddy)
                    if grille[voisin[1]][voisin[0]] == COULOIR and voisin not in vues:
                        if voisin in sur_le_chemin:
                            return True   # la branche rejoint le chemin : c'est une boucle
                        vues.add(voisin)
                        if len(vues) - 1 >= taille_suffisante:
                            return True   # zone assez grande : inutile de chercher plus loin
                        file.append(voisin)
    return False


def prochain_pas_monstre(grille, monstre, joueur):
    """Renvoie la case où le monstre doit aller pour se rapprocher du joueur.
    On calcule les distances depuis le JOUEUR (en s'arrêtant dès qu'on atteint le
    monstre, ce qui suffit), puis le monstre choisit le voisin qui a la plus petite distance."""
    distances = calculer_distances(grille, joueur, arret=(monstre["x"], monstre["y"]))
    meilleur = (monstre["x"], monstre["y"])
    meilleure_distance = distances.get(meilleur, 10**9)
    for dx, dy in DIRECTIONS:
        voisin = (monstre["x"] + dx, monstre["y"] + dy)
        if voisin in distances and distances[voisin] < meilleure_distance:
            meilleur = voisin
            meilleure_distance = distances[voisin]
    return meilleur


def ligne_de_vue_degagee(grille, x0, y0, x1, y1):
    """Vrai si aucun mur ne se trouve entre (x0, y0) et (x1, y1)."""
    pas = max(abs(x1 - x0), abs(y1 - y0))
    if pas == 0:
        return True
    for i in range(1, pas):
        x = round(x0 + (x1 - x0) * i / pas)
        y = round(y0 + (y1 - y0) * i / pas)
        if grille[y][x] == MUR:
            return False
    return True


def cases_visibles(grille, cx, cy, rayon):
    """Renvoie l'ensemble des cases visibles depuis (cx, cy).
    Une case est visible si elle est assez proche ET si aucun mur ne la cache
    (les murs eux-mêmes sont visibles quand on les "touche" du regard)."""
    hauteur = len(grille)
    largeur = len(grille[0])
    visibles = set()
    for y in range(max(0, cy - rayon), min(hauteur, cy + rayon + 1)):
        for x in range(max(0, cx - rayon), min(largeur, cx + rayon + 1)):
            if (x - cx) ** 2 + (y - cy) ** 2 <= rayon ** 2:
                if ligne_de_vue_degagee(grille, cx, cy, x, y):
                    visibles.add((x, y))
    return visibles


def intensite_lumiere(x, y, centre_x, centre_y, scintillement, rayon=RAYON_VISION):
    """Quantité de lumière (entre 0 et 1) reçue au point (x, y), en unités de cases.
    Au centre c'est 1 ; ça diminue peu à peu et ça tombe à 0 au bord du rayon de vue."""
    distance = math.hypot(x - centre_x, y - centre_y)
    t = distance / (rayon + 0.5)
    if t >= 1:
        return 0.0
    return min(1.0, (1 - t * t) * scintillement)


# ----------------------------------------------------------------------
# 3) NIVEAUX, CHRONO ET PROGRESSION
# ----------------------------------------------------------------------
def delai_niveau_classique(rang):
    """Délai du monstre (en ms) pour le niveau classique de rang 1 à 8 (niveaux 9 à 16)."""
    return max(DELAI_MONSTRE_MIN, DELAI_MONSTRE_INIT - 40 * (rang - 1))


def parametres_niveau(niveau):
    """Taille du labyrinthe et vitesse du monstre pour un niveau donné.
    Renvoie (largeur, hauteur, délai du monstre) ; le délai vaut None s'il n'y a pas de monstre."""
    if niveau <= NB_NIVEAUX_FACILES:
        # Niveaux faciles : toujours la taille du niveau 1
        return LARGEUR_INIT, HAUTEUR_INIT, DELAIS_NIVEAUX_FACILES[niveau - 1]

    if niveau <= NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES:
        # Niveaux classiques : le niveau 9 est le "rang 1", le niveau 10 le "rang 2", etc.
        rang = niveau - NB_NIVEAUX_FACILES
        largeur = min(LARGEUR_INIT + 4 * (rang - 1), LARGEUR_MAX)
        hauteur = min(HAUTEUR_INIT + 2 * (rang - 1), HAUTEUR_MAX)
        return largeur, hauteur, delai_niveau_classique(rang)

    # Niveaux extrêmes : labyrinthe gigantesque, et un monstre qui va exactement
    # aussi vite que celui du dernier niveau classique (jamais plus vite).
    rang = niveau - NB_NIVEAUX_FACILES - NB_NIVEAUX_CLASSIQUES
    largeur, hauteur = TAILLES_NIVEAUX_EXTREMES[rang - 1]
    return largeur, hauteur, delai_niveau_classique(NB_NIVEAUX_CLASSIQUES)


def impair_le_plus_proche(valeur):
    """Le nombre impair le plus proche de 'valeur' (les labyrinthes ont des dimensions impaires)."""
    return 2 * round((valeur - 1) / 2) + 1


def taille_libre(fraction):
    """Taille (largeur, hauteur) du labyrinthe pour un réglage de 0 (taille du niveau 1)
    à 1 (taille maximale). L'échelle est logarithmique : chaque déplacement du curseur
    multiplie la taille par le même facteur."""
    fraction = max(0.0, min(1.0, fraction))
    largeur_min, hauteur_min = TAILLE_LIBRE_MIN
    largeur_max, hauteur_max = TAILLE_LIBRE_MAX
    largeur = impair_le_plus_proche(largeur_min * (largeur_max / largeur_min) ** fraction)
    hauteur = impair_le_plus_proche(hauteur_min * (hauteur_max / hauteur_min) ** fraction)
    return largeur, hauteur


def reglages_valides(brut):
    """Réglages du mode libre sûrs, à partir de données lues dans la sauvegarde :
    tout ce qui est absent ou invalide est remplacé par la valeur par défaut."""
    reglages = dict(REGLAGES_LIBRES_DEFAUT)
    if not isinstance(brut, dict):
        return reglages

    def entier(valeur, minimum, maximum):
        if isinstance(valeur, int) and not isinstance(valeur, bool) and minimum <= valeur <= maximum:
            return valeur
        return None

    taille = brut.get("taille")
    if isinstance(taille, (int, float)) and not isinstance(taille, bool) and math.isfinite(taille):
        reglages["taille"] = max(0.0, min(1.0, float(taille)))
    for cle, minimum, maximum in (("monstre", 0, len(DELAIS_LIBRES) - 1),
                                  ("vision", VISION_LIBRE_MIN, VISION_LIBRE_MAX),
                                  ("memoire", 0, len(MEMOIRES_LIBRES) - 1)):
        valeur = entier(brut.get(cle), minimum, maximum)
        if valeur is not None:
            reglages[cle] = valeur
    return reglages


def parametres_libres(reglages):
    """(largeur, hauteur, délai du monstre, portée de vue, mémoire) du mode libre."""
    largeur, hauteur = taille_libre(reglages["taille"])
    return (largeur, hauteur, DELAIS_LIBRES[reglages["monstre"]],
            reglages["vision"], MEMOIRES_LIBRES[reglages["memoire"]])


def creer_niveau(niveau, graine=None, deja_joue=False, reglages=None,
                 taille=None, par_code=False):
    """Prépare tout ce qu'il faut pour un niveau, dans un dictionnaire.
    Sans 'graine', on tire un nouveau labyrinthe au hasard ; avec une graine, on retrouve
    EXACTEMENT le même labyrinthe (même murs, même place du monstre).
    'deja_joue' vaut True quand on rejoue un labyrinthe qu'on connaît déjà : les records
    ne sont alors pas enregistrés.
    Pour le mode libre (niveau == NIVEAU_LIBRE), 'reglages' donne le monstre, la portée
    de vue et la mémoire ; 'taille' permet d'imposer une taille précise (quand on rejoue
    un labyrinthe libre d'après son numéro).
    'par_code' vaut True quand la partie a été lancée d'après un numéro : gagner ne
    débloque alors pas le niveau suivant."""
    if graine is None:
        graine = random.randrange(NB_GRAINES)
    rng = random.Random(graine)   # le hasard de CE niveau seulement
    libre = niveau == NIVEAU_LIBRE
    if libre:
        reglages = reglages_valides(reglages)
        largeur, hauteur, delai, rayon, memoire = parametres_libres(reglages)
        if taille is not None:   # taille imposée : on rejoue un numéro précis
            largeur, hauteur = taille
        # Comme dans les niveaux du jeu : les grands labyrinthes ont moins de raccourcis
        grand = largeur * hauteur > LARGEUR_MAX * HAUTEUR_MAX
    else:
        largeur, hauteur, delai = parametres_niveau(niveau)
        rayon = RAYON_VISION
        memoire = None if MEMOIRE_DU_LABYRINTHE else 0   # None = tout est mémorisé
        grand = niveau > NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES
    # Les niveaux extrêmes ont beaucoup moins de raccourcis que les autres
    cases_par_trou = CASES_PAR_TROU_EXTREMES if grand else CASES_PAR_TROU
    depart = (1, 1)
    sortie = (largeur - 2, hauteur - 2)

    if delai is None:
        # Niveau sans monstre : n'importe quel labyrinthe fait l'affaire
        grille = generer_labyrinthe(largeur, hauteur, cases_par_trou, rng)
        distances = calculer_distances(grille, depart)
        pos_monstre = None
    else:
        # On génère des labyrinthes jusqu'à en trouver un où le monstre peut être
        # placé loin du joueur AVEC une bifurcation d'échappatoire entre eux.
        for _ in range(200):
            grille = generer_labyrinthe(largeur, hauteur, cases_par_trou, rng)
            distances = calculer_distances(grille, depart)
            distance_min = max(DISTANCE_MIN_DEPART, max(distances.values()) // 2)
            candidats = [case for case, d in distances.items()
                         if d >= distance_min and case != sortie]
            melanger(rng, candidats)

            pos_monstre = None
            for case in candidats:
                chemin = trouver_chemin(distances, case)
                if a_une_issue_de_secours(grille, chemin):
                    pos_monstre = case
                    break
            if pos_monstre is not None:
                break
        else:
            # Cas quasi impossible : on prend la case la plus éloignée du joueur
            pos_monstre = max(distances, key=distances.get)

    maintenant = pygame.time.get_ticks()
    etat = {
        "niveau": niveau,
        "graine": graine,
        "code": (f"L{largeur}x{hauteur}-{graine:06d}" if libre   # par exemple "L61x41-483920"
                 else code_labyrinthe(niveau, graine)),         # par exemple "17-483920"
        "libre": libre,            # True dans le mode libre (ni record ni étoiles)
        "reglages": dict(reglages) if libre else None,
        "rayon": rayon,            # portée de vue, en cases
        "memoire": memoire,        # 0 = aucun souvenir, un nombre = cases mémorisées, None = tout
        "grille": grille,
        "cases_libres": bytearray(1 - valeur for ligne in grille for valeur in ligne),   # grille « à plat » (calcul rapide du monstre)
        "champ_monstre": None,     # calcul de chemin du monstre gardé en réserve (très grands labyrinthes)
        "reutiliser_champ": largeur * hauteur >= SEUIL_CELLULES_CHAMP,
        "largeur": largeur,
        "hauteur": hauteur,
        "joueur": {"x": depart[0], "y": depart[1]},
        "monstre": (None if pos_monstre is None   # None = niveau sans monstre
                    else {"x": pos_monstre[0], "y": pos_monstre[1]}),
        "sortie": sortie,
        "chemin_min": distances[sortie],   # longueur du plus court chemin vers la sortie
        "explorees": OrderedDict(),   # cases dont on se souvient, de la plus ancienne à la plus récente
        "camera": {"x": 0.0, "y": 0.0},   # coin haut-gauche de la vue, en pixels
        "delai_monstre": delai,
        "prochain_pas_monstre": maintenant + PAUSE_DEPART,
        "statut": "en_cours",      # "en_cours", "gagne" ou "perdu"
        "chrono_actif": False,     # le chrono démarre à la fin du fondu d'entrée
        "debut": maintenant,
        "fin": None,
        "intensite_alerte": 0.0,   # 0 = rien, 1 = le monstre est juste à côté
        "alerte_annoncee": False,  # a-t-on déjà affiché le grand message d'alerte ?
        "message_jusqua": 0,       # le grand message reste affiché jusqu'à cette heure
        "secousse_jusqua": 0,      # l'écran tremble jusqu'à cette heure (défaite)
        "surface_alerte": None,    # image du bord rouge (créée au premier besoin)
        "victoire_enregistree": False,
        "resultat": None,          # temps, étoiles et record après une victoire
        # Pour le bilan de fin de niveau :
        "trace_joueur": [depart],  # toutes les cases où le joueur est passé, dans l'ordre
        "trace_monstre": [] if pos_monstre is None else [pos_monstre],   # idem pour le monstre
        "temps_joueur": [0],       # à quel moment (en ms depuis le début) il est passé sur chaque case
        "temps_monstre": [] if pos_monstre is None else [0],
        "rejeu": None,             # état du rejeu animé, créé au premier besoin
        "deja_joue": deja_joue,    # True si on rejoue un labyrinthe déjà joué : pas de record
        "par_code": par_code,      # True si lancé d'après son numéro (ou depuis les favoris)
        "favori_existant": False,  # mis à jour à chaque image par la boucle principale
        "chemin_court": trouver_chemin(distances, sortie),   # le plus court chemin départ -> sortie
        "bilan_affiche": False,    # est-ce qu'on montre le bilan ?
        "bilan_vue": "parcours",   # quelle vue : "parcours" (touche V) ou "rejeu" (touche F)
        "surfaces_bilan": {},      # images du bilan, créées au premier besoin (une par vue)
    }
    mettre_a_jour_camera(etat, instantane=True)
    return etat


def demarrer_chrono(etat, maintenant):
    """Appelé quand le fondu d'entrée est terminé : la partie commence vraiment."""
    etat["chrono_actif"] = True
    etat["debut"] = maintenant
    etat["prochain_pas_monstre"] = maintenant + PAUSE_DEPART


def temps_ecoule(etat, maintenant):
    """Temps de jeu écoulé, en secondes (il s'arrête quand la partie est finie)."""
    if not etat["chrono_actif"]:
        return 0.0
    fin = etat["fin"] if etat["fin"] is not None else maintenant
    return max(0.0, (fin - etat["debut"]) / 1000)


def formater_temps(secondes):
    """Transforme 72.34 en '1:12.3'."""
    dixiemes = int(round(secondes * 10))
    minutes = dixiemes // 600
    reste = (dixiemes % 600) / 10
    return f"{minutes}:{reste:04.1f}"


def calculer_etoiles(temps, chemin_min):
    if temps <= chemin_min * SECONDES_PAR_CASE_3_ETOILES:
        return 3
    if temps <= chemin_min * SECONDES_PAR_CASE_2_ETOILES:
        return 2
    return 1


def niveau_debloque_max(termines):
    """Plus haut niveau jouable : celui qui suit le dernier niveau terminé.
    'termines' est l'ensemble des numéros de niveaux déjà réussis."""
    if termines:
        return min(NB_NIVEAUX, max(termines) + 1)
    return 1


def charger_progression():
    """Lit le fichier de sauvegarde. Renvoie un dictionnaire :
        {"termines": {1, 2, ...}, "records": {1: {"temps": 31.0, "etoiles": 3}, ...},
         "libre": {réglages du mode libre}}"""
    progression = {"termines": set(), "records": {}, "favoris": {},
                   "libre": dict(REGLAGES_LIBRES_DEFAUT)}
    try:
        if SUR_WEB:
            texte = str(STOCKAGE_WEB.getItem(CLE_STOCKAGE) or "")
            donnees = json.loads(texte) if texte else None
        else:
            with open(FICHIER_SAUVEGARDE, "r", encoding="utf-8") as fichier:
                donnees = json.load(fichier)
        if not donnees:
            return progression

        progression["libre"] = reglages_valides(donnees.get("libre"))

        # Une sauvegarde sans numéro de version date d'avant les niveaux faciles :
        # ses niveaux 1 à 8 sont devenus les niveaux 9 à 16, donc on les décale.
        # (Les favoris, eux, contiennent des numéros explicites : jamais décalés.)
        decalage = 0 if donnees.get("version") is not None else NB_NIVEAUX_FACILES

        for n in donnees.get("niveaux_termines", []):
            if isinstance(n, int) and n >= 1 and n + decalage <= NB_NIVEAUX:
                progression["termines"].add(n + decalage)
        for cle, valeur in donnees.get("records", {}).items():
            try:
                n = int(cle)
                temps = float(valeur["temps"])
                etoiles = int(valeur["etoiles"])
            except (ValueError, TypeError, KeyError):
                continue   # un record abîmé : on l'ignore
            niveau = n + decalage
            if n >= 1 and niveau <= NB_NIVEAUX and temps > 0 and 1 <= etoiles <= 3:
                progression["records"][niveau] = {"temps": temps, "etoiles": etoiles}
                progression["termines"].add(niveau)
        # Les favoris : numéro du labyrinthe, meilleur temps, étoiles, difficulté
        # ressentie et point de départ du monstre (la grille, elle, est recalculée
        # à partir de la graine : inutile de la stocker)
        for code, valeur in donnees.get("favoris", {}).items():
            if not isinstance(code, str) or not isinstance(valeur, dict):
                continue
            favori = {"temps": None, "etoiles": None, "difficulte": None, "monstre": None}
            temps_favori = valeur.get("temps")
            if isinstance(temps_favori, (int, float)) and temps_favori > 0:
                favori["temps"] = float(temps_favori)
            etoiles_favori = valeur.get("etoiles")
            if isinstance(etoiles_favori, int) and 1 <= etoiles_favori <= 3:
                favori["etoiles"] = etoiles_favori
            difficulte = valeur.get("difficulte")
            if isinstance(difficulte, int) and 1 <= difficulte <= len(NOMS_DIFFICULTE):
                favori["difficulte"] = difficulte
            monstre = valeur.get("monstre")
            if (isinstance(monstre, list) and len(monstre) == 2
                    and all(isinstance(v, int) for v in monstre)):
                favori["monstre"] = list(monstre)
            if decoder_code(code) is not None:
                progression["favoris"][code] = favori
    except (OSError, ValueError, AttributeError, TypeError, KeyError):
        pass   # pas de sauvegarde (ou illisible) : on garde ce qu'on a lu
    return progression


def sauvegarder_progression(progression):
    donnees = {
        "version": VERSION_SAUVEGARDE,
        "niveaux_termines": sorted(progression["termines"]),
        "records": {str(n): rec for n, rec in progression["records"].items()},
        "favoris": progression.get("favoris", {}),
        "libre": progression.get("libre", REGLAGES_LIBRES_DEFAUT),   # réglages du mode libre
    }
    if SUR_WEB:
        try:
            STOCKAGE_WEB.setItem(CLE_STOCKAGE, json.dumps(donnees))
            return True
        except Exception:
            return False   # impossible d'écrire : ce n'est pas grave, le jeu continue
    try:
        with open(FICHIER_SAUVEGARDE, "w", encoding="utf-8") as fichier:
            json.dump(donnees, fichier)
        return True
    except OSError:
        return False   # impossible d'écrire : ce n'est pas grave, le jeu continue


def effacer_progression(progression):
    """Efface tous les niveaux terminés, les records, les étoiles et les favoris, en
    mémoire ET dans le fichier de sauvegarde. Renvoie False si le fichier n'a pas pu
    être réécrit."""
    progression["termines"].clear()
    progression["records"].clear()
    progression["favoris"].clear()
    return sauvegarder_progression(progression)


def enregistrer_victoire(etat, progression):
    """Calcule le temps et les étoiles, puis met à jour les records et sauvegarde.

    Sur un labyrinthe DÉJÀ JOUÉ (touche L), on ne change ni le record de temps ni les
    étoiles : ce serait trop facile, puisqu'on connaît déjà le labyrinthe. Le niveau
    compte quand même comme terminé, et on compare simplement le temps au record."""
    if etat["statut"] != "gagne" or etat["victoire_enregistree"]:
        return
    etat["victoire_enregistree"] = True

    niveau = etat["niveau"]
    temps = temps_ecoule(etat, etat["fin"])

    if etat["libre"]:
        # Mode libre : ni record, ni étoiles, ni niveau terminé (rien n'est sauvegardé)
        etat["resultat"] = {"temps": temps, "etoiles": None, "record": False, "meilleur": None,
                            "deja_joue": etat["deja_joue"], "ecart": None, "libre": True}
        maj_favori_apres_victoire(etat, progression, temps, None)
        return

    etoiles = calculer_etoiles(temps, etat["chemin_min"])
    ancien = progression["records"].get(niveau)

    if etat["deja_joue"]:
        if not etat["par_code"]:
            progression["termines"].add(niveau)
        sauvegarder_progression(progression)
        etat["resultat"] = {"temps": temps, "etoiles": etoiles, "record": False,
                            "meilleur": ancien["temps"] if ancien else None,
                            "deja_joue": True,
                            "ecart": (temps - ancien["temps"]) if ancien else None}
        maj_favori_apres_victoire(etat, progression, temps, etoiles)
        return

    record_battu = ancien is None or temps < ancien["temps"]
    meilleur_temps = temps if record_battu else ancien["temps"]
    meilleures_etoiles = max(etoiles, ancien["etoiles"]) if ancien else etoiles

    progression["records"][niveau] = {"temps": round(meilleur_temps, 2),
                                      "etoiles": meilleures_etoiles}
    progression["termines"].add(niveau)
    sauvegarder_progression(progression)

    etat["resultat"] = {"temps": temps, "etoiles": etoiles,
                        "record": record_battu, "meilleur": meilleur_temps,
                        "deja_joue": False, "ecart": None}
    maj_favori_apres_victoire(etat, progression, temps, etoiles)


# ----------------------------------------------------------------------
# 3 bis) FAVORIS ET NUMÉROS DE LABYRINTHE
# ----------------------------------------------------------------------
def decoder_code(texte):
    """Lit un numéro de labyrinthe, par exemple « 17-483920 » (un niveau du jeu) ou
    « L61x41-483920 » (un labyrinthe du mode libre). Renvoie un dictionnaire, ou None
    si le texte ne correspond à rien."""
    texte = texte.strip().replace(" ", "").upper()
    if not texte:
        return None
    libre = texte.startswith("L")
    if libre:
        taille_txt, tiret, graine_txt = texte[1:].partition("-")
        morceaux = taille_txt.split("X")
        if not tiret or len(morceaux) != 2:
            return None
        try:
            largeur, hauteur, graine = int(morceaux[0]), int(morceaux[1]), int(graine_txt)
        except ValueError:
            return None
        if not (3 <= largeur <= TAILLE_LIBRE_MAX[0]
                and 3 <= hauteur <= TAILLE_LIBRE_MAX[1]):
            return None
        if largeur % 2 == 0 or hauteur % 2 == 0:
            return None
        niveau = None
    else:
        niveau_txt, tiret, graine_txt = texte.partition("-")
        if not tiret:
            return None
        try:
            niveau, graine = int(niveau_txt), int(graine_txt)
        except ValueError:
            return None
        if not 1 <= niveau <= NB_NIVEAUX:
            return None
        largeur = hauteur = None
    if not 0 <= graine < NB_GRAINES:
        return None
    return {"libre": libre, "niveau": niveau, "graine": graine,
            "largeur": largeur, "hauteur": hauteur}


def grille_depuis_code(decode):
    """Régénère la grille d'un labyrinthe connu par son numéro (identique à celle de la
    partie d'origine : la génération ne dépend que de la graine)."""
    if decode["libre"]:
        largeur, hauteur = decode["largeur"], decode["hauteur"]
        grand = largeur * hauteur > LARGEUR_MAX * HAUTEUR_MAX
    else:
        largeur, hauteur, _ = parametres_niveau(decode["niveau"])
        grand = decode["niveau"] > NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES
    cases_par_trou = CASES_PAR_TROU_EXTREMES if grand else CASES_PAR_TROU
    return generer_labyrinthe(largeur, hauteur, cases_par_trou, random.Random(decode["graine"]))


def miniature_labyrinthe(code):
    """La miniature « 1 pixel par case » d'un labyrinthe connu par son numéro :
    couloirs en clair, murs en bleu nuit, sortie en jaune."""
    grille = grille_depuis_code(decoder_code(code))
    hauteur, largeur = len(grille), len(grille[0])
    miniature = pygame.Surface((largeur, hauteur))
    miniature.fill((30, 34, 54))
    for y in range(hauteur):
        for x in range(largeur):
            if grille[y][x] == COULOIR:
                miniature.set_at((x, y), (150, 152, 140))
    miniature.set_at((largeur - 2, hauteur - 2), COULEUR_SORTIE)
    return miniature


def image_detaillee(miniature, taille, monstre=None):
    """Agrandit (ou réduit) une miniature au plus juste pour REMPLIR la zone 'taille' :
    l'image occupe toute la place disponible (elle ne rétrécit jamais plus que nécessaire)
    et les couloirs restent nets (agrandissement au plus proche, pas lissé)."""
    largeur, hauteur = miniature.get_size()
    echelle = min(taille[0] / largeur, taille[1] / hauteur)
    detaillee = pygame.transform.scale(
        miniature, (max(1, int(largeur * echelle)), max(1, int(hauteur * echelle))))
    if monstre is not None and echelle >= 3:
        pygame.draw.circle(detaillee, TRACE_MONSTRE,
                           (int(monstre[0] * echelle + echelle / 2),
                            int(monstre[1] * echelle + echelle / 2)),
                           max(2, int(echelle / 2)))
    return detaillee


def damier_apercu(miniature):
    """Voile une unité sur deux de la miniature, en damier : l'unité grandit avec le
    labyrinthe (on vise UNITES_APERCU unités sur le plus grand côté). Le contraste entre
    les cases révélées et les cases voilées est PROGRESSIF — une onde douce module la
    luminosité au lieu d'un masque binaire — pour que l'œil lise la forme générale sans
    pouvoir suivre le moindre couloir."""
    largeur, hauteur = miniature.get_size()
    unite = max(3, round(max(largeur, hauteur) / UNITES_APERCU))
    voilee = miniature.copy()
    for y in range(hauteur):
        for x in range(largeur):
            onde = (math.sin(math.pi * (x + 0.5) / unite)
                    * math.sin(math.pi * (y + 0.5) / unite))
            facteur = 0.62 + 0.38 * onde   # de 1 (case révélée) à 0.24 (case voilée)
            r, g, b, _ = miniature.get_at((x, y))
            voilee.set_at((x, y), (int(r * facteur), int(g * facteur), int(b * facteur)))
    return voilee


def fabrique_apercu(code, taille=(132, 80), monstre=None):
    """Deux images d'un labyrinthe connu par son numéro : une version EN DAMIER (une
    unité sur deux est voilée, avec une transition douce : la forme générale se lit,
    mais aucun trajet ne peut être suivi d'une case à l'autre ; la taille d'une unité
    grandit avec le labyrinthe, et l'agrandissement se fait en carrés nets — un lissage
    noierait le damier dans le flou) et une version DÉTAILLÉE (murs, couloirs, sortie
    et départ du monstre), qui remplit toute la zone donnée. Le damier garde aussi un
    point jaune à la sortie."""
    miniature = miniature_labyrinthe(code)
    largeur, hauteur = miniature.get_size()
    floue = pygame.transform.scale(damier_apercu(miniature), taille)   # carrés nets, pas de lissage
    pygame.draw.circle(floue, COULEUR_SORTIE,
                       (int((largeur - 1.5) * floue.get_width() / largeur),
                        int((hauteur - 1.5) * floue.get_height() / hauteur)),
                       max(2, floue.get_width() // 44))
    detaillee = image_detaillee(miniature, taille, monstre)
    return floue, detaillee


def fabrique_grand_apercu(code, taille=(460, 280), monstre=None):
    """La GRANDE version détaillée d'un labyrinthe, affichée au centre de l'écran des
    favoris tant qu'on tient la touche V."""
    return image_detaillee(miniature_labyrinthe(code), taille, monstre)


def retirer_favori(progression, code):
    """Enlève un labyrinthe des favoris, en mémoire ET dans le fichier de sauvegarde."""
    if progression.get("favoris", {}).pop(code, None) is not None:
        sauvegarder_progression(progression)


def enregistrer_favori(progression, etat, difficulte):
    """Ajoute (ou met à jour) le labyrinthe de la partie qui vient de finir dans les
    favoris, avec la difficulté ressentie ; on en profite pour noter le temps et les
    étoiles du coup qui vient de se terminer."""
    code = etat["code"]
    temps = etoiles = None
    if etat["statut"] == "gagne" and etat["fin"] is not None:
        temps = round(temps_ecoule(etat, etat["fin"]), 2)
        if not etat["libre"]:
            etoiles = calculer_etoiles(temps, etat["chemin_min"])
    favori = progression.setdefault("favoris", {}).get(code)
    if favori is None:
        favori = {"temps": temps, "etoiles": etoiles, "difficulte": difficulte,
                  "monstre": (None if etat["monstre"] is None
                              else [etat["monstre"]["x"], etat["monstre"]["y"]])}
        progression["favoris"][code] = favori
    else:
        if temps is not None and (favori["temps"] is None or temps < favori["temps"]):
            favori["temps"] = temps
        if etoiles is not None and (favori["etoiles"] is None or etoiles > favori["etoiles"]):
            favori["etoiles"] = etoiles
        favori["difficulte"] = difficulte
    sauvegarder_progression(progression)


def noter_favori(progression, code, difficulte):
    """Change seulement la difficulté ressentie d'un favori (depuis la liste)."""
    favori = progression.setdefault("favoris", {}).get(code)
    if favori is None:
        favori = {"temps": None, "etoiles": None, "difficulte": difficulte, "monstre": None}
        progression["favoris"][code] = favori
    else:
        favori["difficulte"] = difficulte
    sauvegarder_progression(progression)


def maj_favori_apres_victoire(etat, progression, temps, etoiles):
    """Si le labyrinthe qu'on vient de finir est dans les favoris, on y met à jour le
    meilleur temps et les étoiles (indépendamment des records des niveaux)."""
    favori = progression.get("favoris", {}).get(etat["code"])
    if favori is None:
        etat["resultat"]["favori"] = None
        etat["resultat"]["record_favori"] = False
        return
    record = favori["temps"] is None or temps < favori["temps"]
    if record:
        favori["temps"] = round(temps, 2)
        if etoiles is not None:
            favori["etoiles"] = etoiles if favori["etoiles"] is None else max(etoiles, favori["etoiles"])
    elif etoiles is not None and (favori["etoiles"] is None or etoiles > favori["etoiles"]):
        favori["etoiles"] = etoiles
    sauvegarder_progression(progression)
    etat["resultat"]["favori"] = favori
    etat["resultat"]["record_favori"] = record


def copier_dans_presse_papiers(texte):
    """Copie un texte dans le presse-papiers. Dans le navigateur, via l'API JavaScript ;
    sinon essaie pygame.scrap, puis tkinter (souvent plus fiable, notamment sous Windows).
    Renvoie False si aucune méthode ne marche."""
    if SUR_WEB:
        try:
            from js import navigator
            navigator.clipboard.writeText(texte)   # appel lancé, pas attendu
            return True
        except Exception:
            return False
    try:
        pygame.scrap.init()
        if pygame.scrap.put_text(texte):
            return True
    except Exception:
        pass
    try:
        import tkinter
        fenetre = tkinter.Tk()
        fenetre.withdraw()
        fenetre.clipboard_clear()
        fenetre.clipboard_append(texte)
        fenetre.update()   # sans ça, le texte serait perdu à la fermeture de la fenêtre
        fenetre.destroy()
        return True
    except Exception:
        pass
    return False


def lire_presse_papiers():
    """Renvoie le texte du presse-papiers (pour coller un numéro), ou None si la
    plateforme refuse. Dans le navigateur la lecture est ASYNCHRONE : passer par
    coller_du_presse_papiers_web. Sinon, essaie pygame.scrap (sous ses différents
    noms), puis tkinter."""
    if SUR_WEB:
        return None
    try:
        pygame.scrap.init()
        texte = getattr(pygame.scrap, "get_text", lambda: None)()
        if texte:
            return texte.decode("utf-8", "ignore") if isinstance(texte, bytes) else texte
        for mime in ("text/plain", "TEXT", "UTF8_STRING", "STRING", "COMPOUND_TEXT"):
            donnees = pygame.scrap.get(mime)
            if donnees:
                return donnees.decode("utf-8", "ignore") if isinstance(donnees, bytes) else donnees
    except Exception:
        pass
    try:
        import tkinter
        fenetre = tkinter.Tk()
        fenetre.withdraw()
        texte = fenetre.clipboard_get()
        fenetre.destroy()
        return texte
    except Exception:
        return None
    return None


async def demander_numero_web(saisie):
    """Dans le navigateur, la transmission du clavier à pygame n'est pas fiable
    (les caractères tapés n'arrivent pas toujours). On utilise donc la boîte de
    saisie native du navigateur : elle marche partout, y compris sur mobile."""
    texte = ""
    try:
        from js import prompt
        texte = str(prompt("Numéro de labyrinthe (par exemple 17-483920) :",
                           saisie["texte"]) or "")
    except Exception:
        return
    propre = "".join(c for c in texte.upper() if c in "0123456789LX-")[:16]
    if propre:
        saisie["texte"] = propre
        saisie["erreur"] = None


async def coller_du_presse_papiers_web(cible):
    """Coller un numéro dans le navigateur : la lecture du presse-papiers y est
    asynchrone, on la lance en tâche de fond et on remplit 'cible' (le dictionnaire
    de l'écran de saisie) quand elle aboutit."""
    texte = ""
    try:
        from js import navigator
        texte = str(await navigator.clipboard.readText())
    except Exception:
        pass
    propre = "".join(c for c in texte.upper() if c in "0123456789LX-")[:16]
    if propre:
        cible["texte"] = propre
        cible["erreur"] = None
    else:
        cible["erreur"] = ("Presse-papiers vide, ou sans numéro de "
                           "labyrinthe dedans.")


# ----------------------------------------------------------------------
# 4) LOGIQUE DU JEU
# ----------------------------------------------------------------------
def deplacer_joueur(etat, dx, dy):
    joueur = etat["joueur"]
    nx, ny = joueur["x"] + dx, joueur["y"] + dy
    if etat["grille"][ny][nx] == COULOIR:
        joueur["x"], joueur["y"] = nx, ny
        etat["trace_joueur"].append((nx, ny))   # on note le chemin pour le bilan...
        etat["temps_joueur"].append(pygame.time.get_ticks() - etat["debut"])   # ...et l'heure du pas
    verifier_fin(etat)


def memoriser_cases(etat, visibles):
    """Met à jour les cases dont on se souvient. Selon le réglage de mémoire :
    0 = aucun souvenir ; un nombre = on garde les cases vues le plus récemment
    (en plus de celles qu'on voit) ; None = on garde tout."""
    capacite = etat["memoire"]
    if capacite == 0:
        return
    vues = etat["explorees"]
    for case in visibles:
        if case in vues:
            vues.move_to_end(case)   # revue à l'instant : c'est de nouveau la plus récente
        else:
            vues[case] = True
    if capacite is not None:
        while len(vues) > len(visibles) + capacite:
            vues.popitem(last=False)   # on oublie la case la plus ancienne


def distances_a_plat(libre, largeur, source, arret):
    """Comme calculer_distances, mais sur la grille « à plat » (un nombre par case), ce qui
    est bien plus rapide. Renvoie une liste : distance depuis 'source', ou -1 si inconnue.
    On s'arrête dès que la case 'arret' est atteinte."""
    distances = [-1] * len(libre)
    distances[source] = 0
    if source == arret:
        return distances
    file = [source]
    k = 0
    while k < len(file):
        i = file[k]
        k += 1
        d = distances[i] + 1
        for voisin in (i - 1, i + 1, i - largeur, i + largeur):
            if libre[voisin] and distances[voisin] < 0:
                distances[voisin] = d
                if voisin == arret:
                    return distances
                file.append(voisin)
    return distances


def meilleur_voisin(libre, largeur, courant, distances):
    """Parmi les 4 cases voisines de 'courant', celle qui est la plus proche de la cible
    (dans le même ordre de priorité que prochain_pas_monstre : haut, bas, gauche, droite)."""
    meilleur = courant
    meilleure = distances[courant] if distances[courant] >= 0 else 10**9
    for voisin in (courant - largeur, courant + largeur, courant - 1, courant + 1):
        d = distances[voisin]
        if libre[voisin] and 0 <= d < meilleure:
            meilleur, meilleure = voisin, d
    return meilleur


def pas_monstre_rapide(libre, largeur, monstre, joueur, champ=None, reutiliser=False):
    """Version rapide de prochain_pas_monstre : renvoie ((x, y) de la prochaine case, champ).
    Le résultat est EXACTEMENT le même, sauf si 'reutiliser' est vrai (très grands labyrinthes) :
    tant que le monstre est loin du joueur (plus de SEUIL_CHAMP_PROCHE cases), on garde pendant
    quelques pas le calcul de chemin déjà fait au lieu de tout recalculer à chaque pas."""
    courant = monstre[1] * largeur + monstre[0]
    cible = joueur[1] * largeur + joueur[0]
    distances = None
    if reutiliser and champ is not None and champ["distances"][courant] >= 0:
        loin = abs(monstre[0] - joueur[0]) + abs(monstre[1] - joueur[1]) > SEUIL_CHAMP_PROCHE
        if champ["cible"] == cible or (loin and champ["age"] < AGE_MAX_CHAMP):
            champ["age"] += 1
            case = meilleur_voisin(libre, largeur, courant, champ["distances"])
            if case != courant:
                return (case % largeur, case // largeur), champ
    distances = distances_a_plat(libre, largeur, cible, courant)
    champ = {"distances": distances, "cible": cible, "age": 0}
    case = meilleur_voisin(libre, largeur, courant, distances)
    return (case % largeur, case // largeur), champ


def mettre_a_jour_monstre(etat, maintenant):
    if etat["monstre"] is None or etat["statut"] != "en_cours":
        return   # pas de monstre dans ce niveau, ou partie terminée
    if maintenant >= etat["prochain_pas_monstre"]:
        joueur = (etat["joueur"]["x"], etat["joueur"]["y"])
        monstre = etat["monstre"]
        ancienne_case = (monstre["x"], monstre["y"])
        (monstre["x"], monstre["y"]), etat["champ_monstre"] = pas_monstre_rapide(
            etat["cases_libres"], etat["largeur"], ancienne_case, joueur,
            etat["champ_monstre"], etat["reutiliser_champ"])
        if (monstre["x"], monstre["y"]) != ancienne_case:
            etat["trace_monstre"].append((monstre["x"], monstre["y"]))   # idem pour le monstre
            etat["temps_monstre"].append(maintenant - etat["debut"])
        etat["prochain_pas_monstre"] = maintenant + etat["delai_monstre"]
        verifier_fin(etat)


def mettre_a_jour_alerte(etat, visibles, maintenant):
    """Calcule à quel point le monstre est proche SANS être visible.
    Le résultat (entre 0 et 1) ne dit rien sur la direction : juste "il est près"."""
    etat["intensite_alerte"] = 0.0
    if etat["statut"] != "en_cours" or etat["monstre"] is None:
        return
    position_monstre = (etat["monstre"]["x"], etat["monstre"]["y"])
    if position_monstre in visibles:
        return   # on le voit : pas besoin d'alerte

    position_joueur = (etat["joueur"]["x"], etat["joueur"]["y"])
    distance = distance_chemin(etat["grille"], position_joueur,
                               position_monstre, DISTANCE_ALERTE)
    if distance is None:
        return   # trop loin pour qu'on le sente

    # distance 10 -> 0.1 (alerte légère) ; distance 1 -> 1.0 (danger immédiat)
    etat["intensite_alerte"] = (DISTANCE_ALERTE + 1 - distance) / DISTANCE_ALERTE

    # La toute première fois, on affiche aussi un message pendant 3 secondes
    if not etat["alerte_annoncee"]:
        etat["alerte_annoncee"] = True
        etat["message_jusqua"] = maintenant + 3000


def verifier_fin(etat):
    joueur = etat["joueur"]
    monstre = etat["monstre"]
    if monstre is not None and (joueur["x"], joueur["y"]) == (monstre["x"], monstre["y"]):
        etat["statut"] = "perdu"
    elif (joueur["x"], joueur["y"]) == etat["sortie"]:
        etat["statut"] = "gagne"

    # Au moment où la partie se termine : on arrête le chrono
    if etat["statut"] != "en_cours" and etat["fin"] is None:
        etat["fin"] = pygame.time.get_ticks()
        if etat["statut"] == "perdu":
            etat["secousse_jusqua"] = etat["fin"] + DUREE_SECOUSSE_FIN


# ----------------------------------------------------------------------
# 5) CAMÉRA, TREMBLEMENT ET FONDUS
# ----------------------------------------------------------------------
def cible_camera_axe(position_case, nb_cases, taille_vue):
    """Où la caméra doit se placer sur un axe (horizontal ou vertical), en pixels."""
    taille_monde = nb_cases * TAILLE_CASE
    if taille_monde <= taille_vue:
        return (taille_monde - taille_vue) / 2   # petit labyrinthe : on le centre
    centre = position_case * TAILLE_CASE + TAILLE_CASE / 2 - taille_vue / 2
    return max(0, min(centre, taille_monde - taille_vue))   # sans sortir du labyrinthe


def mettre_a_jour_camera(etat, instantane=False):
    """La caméra glisse doucement vers le joueur (ou s'y place d'un coup)."""
    cible_x = cible_camera_axe(etat["joueur"]["x"], etat["largeur"], LARGEUR_VUE_PX)
    cible_y = cible_camera_axe(etat["joueur"]["y"], etat["hauteur"], HAUTEUR_VUE_PX)
    camera = etat["camera"]
    if instantane:
        camera["x"], camera["y"] = cible_x, cible_y
    else:
        camera["x"] += (cible_x - camera["x"]) * VITESSE_CAMERA
        camera["y"] += (cible_y - camera["y"]) * VITESSE_CAMERA


def amplitude_secousse(etat, maintenant):
    """Force du tremblement de l'écran, en pixels (0 = l'écran ne tremble pas)."""
    amplitude = 0.0
    # Quand le monstre est tout près (alerte >= 0.7), l'écran tremble de plus en plus
    if etat["statut"] == "en_cours" and etat["intensite_alerte"] >= 0.7:
        amplitude = 1 + 3 * (etat["intensite_alerte"] - 0.7) / 0.3
    # Quand le monstre t'attrape : grosse secousse qui s'apaise
    reste = etat["secousse_jusqua"] - maintenant
    if reste > 0:
        amplitude = max(amplitude, 9 * reste / DUREE_SECOUSSE_FIN)
    return amplitude


def opacite_fondu(fondu, maintenant):
    """Opacité du voile noir (0 = transparent, 1 = tout noir) selon l'avancement du fondu."""
    if fondu is None:
        return 0.0
    avancement = (maintenant - fondu["debut"]) / DUREE_FONDU
    avancement = max(0.0, min(1.0, avancement))
    return avancement if fondu["phase"] == "sortie" else 1.0 - avancement


def dessiner_fondu(ecran, voile, opacite):
    if opacite > 0:
        adouci = opacite * opacite * (3 - 2 * opacite)   # démarre et finit en douceur
        voile.set_alpha(int(255 * adouci))
        ecran.blit(voile, (0, 0))


# ----------------------------------------------------------------------
# 6) AFFICHAGE DU JEU
# ----------------------------------------------------------------------
def dessiner_monde(monde, etat, visibles, maintenant):
    """Dessine le labyrinthe vu par la caméra, avec la lumière dégradée."""
    monde.fill(NOIR)
    grille = etat["grille"]
    joueur = etat["joueur"]
    monstre = etat["monstre"]
    cam_x = round(etat["camera"]["x"])
    cam_y = round(etat["camera"]["y"])
    centre_x = joueur["x"] + 0.5
    centre_y = joueur["y"] + 0.5
    bloc = TAILLE_CASE // SOUS_DIVISION
    rayon = etat["rayon"]

    # La flamme vacille un peu, et de plus en plus quand le monstre est près
    vacillement = 0.03 + 0.10 * etat["intensite_alerte"]
    scintillement = 1 + vacillement * (0.6 * math.sin(maintenant / 97)
                                       + 0.4 * math.sin(maintenant / 41))

    # Cases qu'on a le droit de dessiner : ce dont on se souvient (s'il y a de la mémoire)
    # ou seulement ce qui est éclairé en ce moment (sans mémoire).
    avec_memoire = etat["memoire"] != 0
    connues = etat["explorees"] if avec_memoire else visibles
    palette_mur = PALETTE_MUR_AVEC if avec_memoire else PALETTE_MUR_SANS
    palette_sol = PALETTE_SOL_AVEC if avec_memoire else PALETTE_SOL_SANS

    # On ne parcourt que les cases qui sont à l'écran
    x_min = max(0, cam_x // TAILLE_CASE)
    x_max = min(etat["largeur"] - 1, (cam_x + LARGEUR_VUE_PX) // TAILLE_CASE)
    y_min = max(0, cam_y // TAILLE_CASE)
    y_max = min(etat["hauteur"] - 1, (cam_y + HAUTEUR_VUE_PX) // TAILLE_CASE)

    for y in range(y_min, y_max + 1):
        for x in range(x_min, x_max + 1):
            if (x, y) not in connues:
                continue
            palette = palette_mur if grille[y][x] == MUR else palette_sol
            px = x * TAILLE_CASE - cam_x
            py = y * TAILLE_CASE - cam_y
            if (x, y) in visibles:
                # Case éclairée : chaque petit bloc a sa propre luminosité
                for sy in range(SOUS_DIVISION):
                    for sx in range(SOUS_DIVISION):
                        lumiere = intensite_lumiere(x + (sx + 0.5) / SOUS_DIVISION,
                                                    y + (sy + 0.5) / SOUS_DIVISION,
                                                    centre_x, centre_y, scintillement, rayon)
                        palier = int(lumiere * NB_PALIERS + 0.5)
                        pygame.draw.rect(monde, palette[palier],
                                         (px + sx * bloc, py + sy * bloc, bloc, bloc))
            else:
                # Case déjà vue mais plus éclairée : on la dessine en "souvenir"
                pygame.draw.rect(monde, palette[0], (px, py, TAILLE_CASE, TAILLE_CASE))

    # Sortie : visible dès qu'on l'a aperçue (avec mémoire), ou seulement
    # quand elle est dans le champ de vision actuel (sans mémoire)
    sx, sy = etat["sortie"]
    if (sx, sy) in connues:
        if (sx, sy) in visibles:
            facteur = 0.55 + 0.45 * intensite_lumiere(sx + 0.5, sy + 0.5, centre_x, centre_y, 1.0, rayon)
        else:
            facteur = 0.5
        pygame.draw.rect(monde, assombrir(COULEUR_SORTIE, facteur),
                         (sx * TAILLE_CASE - cam_x + 3, sy * TAILLE_CASE - cam_y + 3,
                          TAILLE_CASE - 6, TAILLE_CASE - 6))

    # Monstre : on ne le voit que s'il est dans le champ de vision, et il
    # apparaît peu à peu en entrant dans la lumière
    if monstre is not None and (monstre["x"], monstre["y"]) in visibles:
        lumiere = intensite_lumiere(monstre["x"] + 0.5, monstre["y"] + 0.5,
                                    centre_x, centre_y, 1.0, rayon)
        centre = (monstre["x"] * TAILLE_CASE - cam_x + TAILLE_CASE // 2,
                  monstre["y"] * TAILLE_CASE - cam_y + TAILLE_CASE // 2)
        pygame.draw.circle(monde, assombrir(COULEUR_MONSTRE, max(0.3, lumiere)),
                           centre, TAILLE_CASE // 2 - 2)

    # Joueur
    centre = (joueur["x"] * TAILLE_CASE - cam_x + TAILLE_CASE // 2,
              joueur["y"] * TAILLE_CASE - cam_y + TAILLE_CASE // 2)
    pygame.draw.circle(monde, COULEUR_JOUEUR, centre, TAILLE_CASE // 2 - 3)


def dessiner(ecran, monde, polices, etat, visibles, maintenant):
    # Écran de bilan (touche V) : tout le labyrinthe et les parcours
    if etat["statut"] != "en_cours" and etat["bilan_affiche"]:
        dessiner_bilan(ecran, polices["petite"], etat)
        return

    dessiner_monde(monde, etat, visibles, maintenant)

    # Bord rouge qui pulse quand le monstre est tout près
    if etat["intensite_alerte"] > 0:
        dessiner_alerte(monde, etat, maintenant)

    # On pose la vue du jeu sur l'écran, éventuellement décalée (tremblement)
    ecran.fill(NOIR)
    decalage_x = decalage_y = 0
    amplitude = int(round(amplitude_secousse(etat, maintenant)))
    if amplitude > 0:
        decalage_x = random.randint(-amplitude, amplitude)
        decalage_y = random.randint(-amplitude, amplitude)
    ecran.blit(monde, (decalage_x, decalage_y))

    dessiner_bandeau(ecran, polices["normale"], etat, maintenant)

    # Grand message affiché la première fois que le monstre approche
    if etat["statut"] == "en_cours" and maintenant < etat["message_jusqua"]:
        afficher_bulle(ecran, polices["normale"],
                       "Une chose approche... tu la sens : elle arrive !")

    # Messages de fin
    if etat["statut"] == "perdu":
        # Le message est long : on utilise la police "moyenne" pour qu'il tienne à l'écran
        afficher_message(ecran, polices["moyenne"], polices["normale"],
                         "\\`,_,`/ - Tu t'es fait mangé - \\`,_,`/",
                         [(f"Labyrinthe n° {etat['code']}", GRIS_CLAIR),
                          "R : nouveau labyrinthe   |   L : même labyrinthe   |   M : menu"
                          + ("   |   P : paramètres" if etat["libre"] else ""),
                          "V : voir le parcours   |   F : rejeu animé",
                          "Déjà dans tes favoris : J pour changer   |   clic sur le numéro : copier"
                          if etat["favori_existant"] else
                          "J : mettre un cœur (ajouter à tes favoris)"])
        # Le numéro du labyrinthe est souligné : on peut cliquer dessus pour le copier
        rect_code = rectangle_ligne_centree(ecran, polices["normale"],
                                            f"Labyrinthe n° {etat['code']}", 25)
        pygame.draw.line(ecran, GRIS_CLAIR, rect_code.bottomleft, rect_code.bottomright, 1)
    elif etat["statut"] == "gagne" and etat["resultat"] is not None:
        afficher_victoire(ecran, polices, etat)


def dessiner_alerte(monde, etat, maintenant):
    """Dessine un cadre rouge autour de la vue.
    Plus le monstre est près, plus le cadre est épais, vif, et pulse vite."""
    intensite = etat["intensite_alerte"]
    if etat["surface_alerte"] is None:
        etat["surface_alerte"] = pygame.Surface((LARGEUR_VUE_PX, HAUTEUR_VUE_PX), pygame.SRCALPHA)
    surface = etat["surface_alerte"]

    pulsation = 0.5 + 0.5 * math.sin(maintenant / 1000 * (3 + 7 * intensite))
    alpha = int(255 * (0.2 + 0.8 * intensite) * (0.35 + 0.65 * pulsation))
    epaisseur = int(6 + 22 * intensite)

    surface.fill((0, 0, 0, 0))
    pygame.draw.rect(surface, (210, 20, 20, min(255, alpha)), surface.get_rect(), epaisseur)
    monde.blit(surface, (0, 0))


def prefixe_bandeau(etat):
    """Le début de la première ligne du bandeau, avant le numéro du labyrinthe."""
    return ("Mode libre" if etat["libre"] else f"Niveau {etat['niveau']}") + "   |   n° "


def rectangle_code_bandeau(etat, police):
    """La zone cliquable du numéro du labyrinthe, dans le bandeau."""
    x = 10 + police.size(prefixe_bandeau(etat))[0]
    taille_code = police.size(etat["code"])
    return pygame.Rect(x, HAUTEUR_VUE_PX + 6, taille_code[0] + 4, taille_code[1])


def dessiner_bandeau(ecran, police, etat, maintenant):
    y = HAUTEUR_VUE_PX   # le bandeau est juste sous la vue du jeu
    largeur = ecran.get_width()
    intensite = etat["intensite_alerte"]

    prefixe = prefixe_bandeau(etat)
    ecran.blit(police.render(prefixe, True, BLANC), (10, y + 6))
    rendu_code = police.render(etat["code"], True, BLANC)
    x_code = 10 + police.size(prefixe)[0]
    ecran.blit(rendu_code, (x_code, y + 6))
    # Le numéro est souligné : on peut cliquer dessus pour le copier
    pygame.draw.line(ecran, GRIS_CLAIR, (x_code, y + 6 + rendu_code.get_height() - 1),
                     (x_code + rendu_code.get_width(), y + 6 + rendu_code.get_height() - 1), 1)

    temps = police.render(f"Temps {formater_temps(temps_ecoule(etat, maintenant))}", True, BLANC)
    ecran.blit(temps, temps.get_rect(center=(largeur // 2, y + 16)))

    aide = police.render("M : menu", True, GRIS_CLAIR)
    ecran.blit(aide, (largeur - aide.get_width() - 10, y + 6))

    if intensite >= 0.7:
        texte, couleur = "IL EST TOUT PRÈS !", ROUGE_ALERTE
    elif intensite > 0:
        texte, couleur = "Une présence rôde dans les couloirs...", ORANGE
    elif etat["monstre"] is None:
        texte, couleur = "Pas de monstre ici : trouve la sortie !", BLANC
    else:
        texte, couleur = "Trouve la sortie, fuis le monstre !", BLANC
    if intensite == 0 and etat["deja_joue"]:
        texte += "   |   labyrinthe déjà joué : pas de record"
    ecran.blit(police.render(texte, True, couleur), (10, y + 26))


def afficher_bulle(ecran, police, texte):
    """Petit message en haut de l'écran, sur fond rouge sombre."""
    rendu = police.render(texte, True, BLANC)
    rect = rendu.get_rect(center=(ecran.get_width() // 2, 40))
    fond = rect.inflate(24, 14)
    voile = pygame.Surface(fond.size, pygame.SRCALPHA)
    voile.fill((120, 0, 0, 210))
    ecran.blit(voile, fond.topleft)
    ecran.blit(rendu, rect)


def afficher_message(ecran, police_titre, police, titre, sous_titre):
    """Titre au centre de l'écran, puis une ou plusieurs lignes de texte dessous.
    'sous_titre' est un texte, ou une liste de textes ; chaque élément peut aussi être
    un couple (texte, couleur)."""
    largeur, hauteur = ecran.get_size()
    voile = pygame.Surface((largeur, hauteur), pygame.SRCALPHA)
    voile.fill((0, 0, 0, 170))
    ecran.blit(voile, (0, 0))
    t1 = police_titre.render(titre, True, BLANC)
    ecran.blit(t1, t1.get_rect(center=(largeur // 2, hauteur // 2 - 20)))
    lignes = [sous_titre] if isinstance(sous_titre, str) else list(sous_titre)
    for i, ligne in enumerate(lignes):
        texte, couleur = ligne if isinstance(ligne, tuple) else (ligne, BLANC)
        rendu = police.render(texte, True, couleur)
        ecran.blit(rendu, rendu.get_rect(center=(largeur // 2, hauteur // 2 + 25 + 28 * i)))


def rectangle_ligne_centree(ecran, police, texte, ecart):
    """L'emplacement d'une ligne centrée de afficher_message / afficher_victoire : sert
    à la fois pour dessiner son soulignement et pour savoir si on a cliqué dessus."""
    largeur, hauteur = ecran.get_size()
    taille = police.size(texte)
    return pygame.Rect(largeur // 2 - taille[0] // 2 - 2,
                       hauteur // 2 + ecart - taille[1] // 2, taille[0] + 4, taille[1])


def dessiner_etoile(surface, cx, cy, rayon, couleur, remplie=True):
    """Dessine une étoile à 5 branches centrée en (cx, cy)."""
    points = []
    for k in range(10):
        r = rayon if k % 2 == 0 else rayon * 0.45   # pointes et creux, en alternance
        angle = -math.pi / 2 + k * math.pi / 5
        points.append((round(cx + r * math.cos(angle)), round(cy + r * math.sin(angle))))
    pygame.draw.polygon(surface, couleur, points, 0 if remplie else 2)


def dessiner_etoiles(surface, cx, cy, rayon, ecart, nb_gagnees):
    """Trois étoiles côte à côte : pleines (dorées) si gagnées, vides sinon."""
    for i in range(3):
        x = cx + (i - 1) * ecart
        if i < nb_gagnees:
            dessiner_etoile(surface, x, cy, rayon, OR, True)
        else:
            dessiner_etoile(surface, x, cy, rayon, GRIS_ETOILE, False)


def formater_ecart(secondes):
    """Un écart de temps : « 3.2 s » ou, au-delà d'une minute, « 1:03.2 »."""
    secondes = abs(secondes)
    return f"{secondes:.1f} s" if secondes < 60 else formater_temps(secondes)


def texte_record(resultat):
    """La ligne sous le temps : (texte, couleur). Elle dit si on bat le record, le meilleur
    temps, ou, sur un labyrinthe déjà joué, de combien on bat (ou on rate) le record."""
    if resultat.get("libre"):
        return "Mode libre : le temps n'est pas enregistré.", GRIS_CLAIR
    if resultat.get("deja_joue"):
        suite = "(non enregistré : labyrinthe déjà joué)"
        ecart = resultat.get("ecart")
        if ecart is None:
            return "Labyrinthe déjà joué : résultat non enregistré.", GRIS_CLAIR
        dixiemes = round(ecart * 10)
        if dixiemes < 0:
            return f"Tu bats ton record de {formater_ecart(ecart)} ! {suite}", OR
        if dixiemes == 0:
            return f"Égalité avec ton record {suite}", GRIS_CLAIR
        return f"À {formater_ecart(ecart)} de ton record {suite}", GRIS_CLAIR
    if resultat["record"]:
        return "Nouveau record !", OR
    return f"Meilleur temps : {formater_temps(resultat['meilleur'])}", GRIS_CLAIR


def texte_memoire_court(memoire):
    if memoire == 0:
        return "mémoire : aucune"
    if memoire is None:
        return "mémoire : totale"
    return f"mémoire : {memoire} cases"


def resume_libre(etat):
    """Résumé des réglages d'une partie en mode libre (affiché à la fin)."""
    delai = DELAIS_LIBRES[etat["reglages"]["monstre"]]
    return (f"{etat['largeur']} x {etat['hauteur']} cases  |  {description_monstre(delai)}"
            f"  |  vue : {etat['rayon']}  |  {texte_memoire_court(etat['memoire'])}")


def afficher_victoire(ecran, polices, etat):
    largeur, hauteur = ecran.get_size()
    resultat = etat["resultat"]
    voile = pygame.Surface((largeur, hauteur), pygame.SRCALPHA)
    voile.fill((0, 0, 0, 185))
    ecran.blit(voile, (0, 0))

    cx, cy = largeur // 2, hauteur // 2
    titre = polices["titre"].render("BRAVO !", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(cx, cy - 115)))

    if etat["libre"]:
        # Mode libre : pas d'étoiles, mais le rappel des réglages de la partie
        reglages = polices["normale"].render(resume_libre(etat), True, GRIS_CLAIR)
        ecran.blit(reglages, reglages.get_rect(center=(cx, cy - 35)))
    else:
        dessiner_etoiles(ecran, cx, cy - 35, 26, 70, resultat["etoiles"])

    temps = polices["moyenne"].render(f"Temps : {formater_temps(resultat['temps'])}", True, BLANC)
    ecran.blit(temps, temps.get_rect(center=(cx, cy + 25)))

    texte, couleur = texte_record(resultat)
    ligne = polices["normale"].render(texte, True, couleur)
    ecran.blit(ligne, ligne.get_rect(center=(cx, cy + 58)))

    # Le favori : déjà aimé ? nouveau meilleur temps sur ce labyrinthe précis ?
    favori = resultat.get("favori")
    if favori is not None:
        if resultat.get("record_favori"):
            texte_favori, couleur_favori = "Nouveau meilleur temps sur ce labyrinthe !", OR
        else:
            nom = (NOMS_DIFFICULTE[favori["difficulte"] - 1]
                   if favori["difficulte"] else "difficulté non notée")
            texte_favori = (f"favori : {nom}   |   meilleur ici : "
                            + (formater_temps(favori["temps"]) if favori["temps"] else "—"))
            couleur_favori = COULEUR_COEUR
    else:
        texte_favori = "J : mettre un cœur (ajouter à tes favoris)"
        couleur_favori = GRIS_CLAIR
    ligne_favori = polices["normale"].render(texte_favori, True, couleur_favori)
    ecran.blit(ligne_favori, ligne_favori.get_rect(center=(cx, cy + 86)))
    if favori is not None:
        dessiner_coeur(ecran, cx - ligne_favori.get_width() // 2 - 16, cy + 86, 12, COULEUR_COEUR)

    # Le numéro du labyrinthe, pour pouvoir le noter, le partager ou le copier (clic)
    texte_code = f"Labyrinthe n° {etat['code']}"
    code = polices["normale"].render(texte_code, True, GRIS_CLAIR)
    ecran.blit(code, code.get_rect(center=(cx, cy + 114)))
    rect_code = rectangle_ligne_centree(ecran, polices["normale"], texte_code, 114)
    pygame.draw.line(ecran, GRIS_CLAIR, rect_code.bottomleft, rect_code.bottomright, 1)

    if etat["libre"]:
        aide1 = "R : nouveau labyrinthe   |   L : même labyrinthe   |   P : paramètres"
    elif etat["niveau"] < NB_NIVEAUX:
        aide1 = ("Espace : niveau suivant   |   R : nouveau labyrinthe"
                 "   |   L : même labyrinthe")
    else:
        aide1 = ("Tu as terminé tous les niveaux !   R : nouveau labyrinthe"
                 "   |   L : même labyrinthe")
    aide2 = "V : voir le parcours   |   F : rejeu animé   |   clic sur le numéro : copier"
    aide3 = "J : cœur (favori) et difficulté ressentie   |   M : menu"
    for i, texte in enumerate((aide1, aide2, aide3)):
        rendu = polices["normale"].render(texte, True, BLANC)
        ecran.blit(rendu, rendu.get_rect(center=(cx, cy + 142 + 26 * i)))


# ----------------------------------------------------------------------
# BILAN DE PARCOURS (touches V et F à la fin d'un niveau)
# ----------------------------------------------------------------------
def geometrie_bilan(largeur, hauteur):
    """Taille d'une case (en pixels) et décalage pour faire tenir TOUT le labyrinthe
    dans la fenêtre, quelle que soit sa taille."""
    taille = max(2, min(LARGEUR_VUE_PX // largeur, HAUTEUR_VUE_PX // hauteur))
    decalage_x = (LARGEUR_VUE_PX - largeur * taille) // 2
    decalage_y = (HAUTEUR_VUE_PX - hauteur * taille) // 2
    return taille, decalage_x, decalage_y


def dessiner_trace(surface, points, couleur, epaisseur):
    """Trace une ligne qui passe par tous les 'points' (des positions en pixels)."""
    if len(points) >= 2:
        pygame.draw.lines(surface, couleur, False, points, epaisseur)
    if epaisseur >= 4:
        # Un petit disque à chaque virage, pour que les coins soient bien arrondis
        for point in dict.fromkeys(points):   # chaque point une seule fois
            pygame.draw.circle(surface, couleur, point, epaisseur // 2)


def dessiner_croix(surface, centre, demi, epaisseur):
    """Une croix (X) rouge sombre avec un contour blanc, visible sur n'importe quel fond.
    'demi' = demi-largeur de la croix, en pixels."""
    cx, cy = centre
    for largeur_trait, couleur in ((epaisseur + 4, BLANC), (epaisseur, TRACE_MONSTRE)):
        pygame.draw.line(surface, couleur, (cx - demi, cy - demi), (cx + demi, cy + demi),
                         largeur_trait)
        pygame.draw.line(surface, couleur, (cx - demi, cy + demi), (cx + demi, cy - demi),
                         largeur_trait)


def centre_bilan(case, taille, decalage_x, decalage_y):
    """Position en pixels du centre d'une case, dans l'image du bilan."""
    return (decalage_x + case[0] * taille + taille // 2,
            decalage_y + case[1] * taille + taille // 2)


def epaisseurs_traces(taille):
    """Épaisseurs des lignes (monstre, joueur, plus court chemin) selon la taille des cases."""
    return max(3, round(taille * 0.9)), max(2, round(taille * 0.55)), max(2, round(taille * 0.25))


def rayon_marques(taille):
    return max(taille // 2 + 2, 6)


def fond_bilan(etat):
    """Dessine le labyrinthe vide (murs et couloirs), sans aucun parcours.
    Renvoie (image, taille d'une case, décalage_x, décalage_y)."""
    grille = etat["grille"]
    largeur = etat["largeur"]
    hauteur = etat["hauteur"]
    taille, decalage_x, decalage_y = geometrie_bilan(largeur, hauteur)

    surface = pygame.Surface((LARGEUR_VUE_PX, HAUTEUR_VUE_PX))
    surface.fill(NOIR)

    # Les murs : un grand rectangle, puis on dessine les couloirs par-dessus
    # (par bandes horizontales, bien plus rapide que case par case)
    pygame.draw.rect(surface, MUR_BILAN,
                     (decalage_x, decalage_y, largeur * taille, hauteur * taille))
    for y in range(hauteur):
        x = 0
        while x < largeur:
            if grille[y][x] == COULOIR:
                debut = x
                while x < largeur and grille[y][x] == COULOIR:
                    x += 1
                pygame.draw.rect(surface, SOL_BILAN,
                                 (decalage_x + debut * taille, decalage_y + y * taille,
                                  (x - debut) * taille, taille))
            else:
                x += 1
    return surface, taille, decalage_x, decalage_y


def dessiner_sortie_et_depart(surface, etat, taille, centre):
    """La sortie (un carré doré) et le départ du joueur (un cercle vide)."""
    rayon = rayon_marques(taille)
    demi = rayon + 3
    cx, cy = centre(etat["sortie"])
    pygame.draw.rect(surface, TRACE_COURT, (cx - demi, cy - demi, 2 * demi, 2 * demi))
    pygame.draw.rect(surface, BLANC, (cx - demi, cy - demi, 2 * demi, 2 * demi), 2)
    pygame.draw.circle(surface, BLANC, centre(etat["trace_joueur"][0]), rayon + 1, 3)


def dessiner_croix_depart_monstre(surface, etat, taille, centre):
    """Une grande croix sur le point de départ du monstre (s'il y a un monstre)."""
    if etat["monstre"] is not None:
        dessiner_croix(surface, centre(etat["trace_monstre"][0]),
                       max(taille // 2 + 6, 10), max(4, taille // 6))


def construire_bilan(etat):
    """Dessine UNE FOIS le bilan : le labyrinthe entier avec ton parcours, le plus court
    chemin et celui du monstre. On en fait une image qu'on réaffiche ensuite à chaque
    image du jeu."""
    surface, taille, decalage_x, decalage_y = fond_bilan(etat)

    def centre(case):
        return centre_bilan(case, taille, decalage_x, decalage_y)

    # Les parcours, du plus épais (en dessous) au plus fin (au-dessus) :
    # quand ils se superposent, on voit les couleurs l'une dans l'autre.
    epaisseur_monstre, epaisseur_joueur, epaisseur_court = epaisseurs_traces(taille)
    dessiner_trace(surface, [centre(c) for c in etat["trace_monstre"]],
                   TRACE_MONSTRE, epaisseur_monstre)
    dessiner_trace(surface, [centre(c) for c in etat["trace_joueur"]],
                   TRACE_JOUEUR, epaisseur_joueur)
    dessiner_trace(surface, [centre(c) for c in etat["chemin_court"]],
                   TRACE_COURT, epaisseur_court)

    # La sortie et le départ du joueur, puis les positions finales (disques pleins)
    dessiner_sortie_et_depart(surface, etat, taille, centre)
    rayon = rayon_marques(taille)
    arrivees = [(etat["trace_joueur"][-1], TRACE_JOUEUR)]
    if etat["monstre"] is not None:
        arrivees.append((etat["trace_monstre"][-1], TRACE_MONSTRE))
    for case, couleur in arrivees:
        pygame.draw.circle(surface, couleur, centre(case), rayon)
        pygame.draw.circle(surface, BLANC, centre(case), rayon, 2)

    # Départ du monstre : la croix est dessinée en dernier, au-dessus de tout
    dessiner_croix_depart_monstre(surface, etat, taille, centre)
    return surface


def dessiner_marque(ecran, genre, cx, cy):
    """Petit symbole de la légende : 'anneau' (départ), 'croix' (départ du monstre)
    ou 'disque' (position finale)."""
    if genre == "croix":
        dessiner_croix(ecran, (cx, cy), 5, 3)
    elif genre == "disque":
        pygame.draw.circle(ecran, BLANC, (cx, cy), 6)
    else:
        pygame.draw.circle(ecran, BLANC, (cx, cy), 6, 2)


def dessiner_legende_marques(ecran, police, x, y, elements):
    """Légende des marques, alignée à gauche : elements = [(nom, genre), ...]."""
    for nom, genre in elements:
        demi = 9 if genre == "croix" else 7
        dessiner_marque(ecran, genre, x + demi, y + 9)
        rendu = police.render(nom, True, BLANC)
        ecran.blit(rendu, (x + 2 * demi + 8, y))
        x += 2 * demi + 8 + rendu.get_width() + 24


def texte_touches_bilan(etat):
    touches = "V : retour  |  F : rejeu  |  R : nouveau labyrinthe  |  L : même labyrinthe"
    if etat["libre"]:
        touches += "  |  P : paramètres"
    touches += "  |  M : menu"
    if etat["statut"] == "gagne" and etat["niveau"] < NB_NIVEAUX:
        touches += "  |  Espace : niveau suivant"
    return touches


def dessiner_bilan(ecran, police, etat):
    if etat["bilan_vue"] == "rejeu":
        dessiner_rejeu(ecran, police, etat)
        return
    ecran.fill(NOIR)
    if "parcours" not in etat["surfaces_bilan"]:
        etat["surfaces_bilan"]["parcours"] = construire_bilan(etat)
    ecran.blit(etat["surfaces_bilan"]["parcours"], (0, 0))

    y = HAUTEUR_VUE_PX
    ligne1, ligne2, ligne3 = y + 5, y + 24, y + 43   # les trois lignes de la légende
    largeur = ecran.get_width()
    a_un_monstre = etat["monstre"] is not None

    # ----- Ligne 1 : la légende des couleurs, avec le nombre de pas de chaque parcours -----
    elements = [
        (TRACE_JOUEUR, f"Ton parcours ({len(etat['trace_joueur']) - 1} pas)"),
        (TRACE_COURT, f"Plus court chemin ({len(etat['chemin_court']) - 1} pas)"),
    ]
    if a_un_monstre:
        elements.append((TRACE_MONSTRE,
                         f"Parcours du monstre ({len(etat['trace_monstre']) - 1} pas)"))
    x = 14
    for couleur, texte in elements:
        pygame.draw.line(ecran, couleur, (x, ligne1 + 8), (x + 28, ligne1 + 8), 5)
        rendu = police.render(texte, True, BLANC)
        ecran.blit(rendu, (x + 36, ligne1))
        x += 36 + rendu.get_width() + 26

    # ----- Ligne 2 : la légende des marques -----
    marques = [("départ", "anneau")]
    if a_un_monstre:
        marques.append(("départ du monstre", "croix"))
    marques.append(("position finale", "disque"))
    dessiner_legende_marques(ecran, police, 14, ligne2, marques)

    # ----- Ligne 3 : les touches, et le numéro du labyrinthe à droite -----
    ecran.blit(police.render(texte_touches_bilan(etat), True, GRIS_CLAIR), (14, ligne3))
    code = police.render(f"Labyrinthe n° {etat['code']}", True, GRIS_CLAIR)
    ecran.blit(code, (largeur - 14 - code.get_width(), ligne3))


# ----------------------------------------------------------------------
# CURSEUR RÉGLABLE (à la souris)
# ----------------------------------------------------------------------
def creer_curseur(rect, minimum, maximum, valeur, logarithmique=False):
    """Un curseur : une zone cliquable 'rect' qui règle une valeur entre 'minimum' et 'maximum'.
    Avec logarithmique=True, chaque déplacement égal multiplie la valeur par le même facteur
    (pratique pour une vitesse : on distingue aussi bien x1 de x2 que x100 de x200)."""
    return {"rect": rect, "min": minimum, "max": maximum, "valeur": valeur,
            "log": logarithmique}


def curseur_piste(curseur):
    """Début et fin de la piste (en pixels), avec une marge pour que le bouton ne dépasse pas."""
    rect = curseur["rect"]
    return rect.x + 8, rect.right - 8


def curseur_fraction(curseur):
    """Position du bouton : 0 = tout à gauche, 1 = tout à droite."""
    mini, maxi = curseur["min"], curseur["max"]
    valeur = max(mini, min(maxi, curseur["valeur"]))
    if maxi == mini:
        return 0.0
    if curseur["log"]:
        return math.log(valeur / mini) / math.log(maxi / mini)
    return (valeur - mini) / (maxi - mini)


def valeur_du_curseur_en(curseur, x):
    """La valeur qui correspond à une position horizontale x (en pixels)."""
    debut, fin = curseur_piste(curseur)
    fraction = max(0.0, min(1.0, (x - debut) / (fin - debut)))
    mini, maxi = curseur["min"], curseur["max"]
    if curseur["log"]:
        return mini * (maxi / mini) ** fraction
    return mini + (maxi - mini) * fraction


def dessiner_curseur(ecran, curseur, crans=None):
    """Dessine le curseur. 'crans' (facultatif) = nombre de positions possibles : on
    dessine alors un petit trait à chacune."""
    debut, fin = curseur_piste(curseur)
    y = curseur["rect"].centery
    x_bouton = debut + round(curseur_fraction(curseur) * (fin - debut))
    pygame.draw.line(ecran, (90, 90, 105), (debut, y), (fin, y), 4)
    if crans is not None and crans > 1:
        for k in range(crans):
            x_cran = debut + round(k * (fin - debut) / (crans - 1))
            pygame.draw.line(ecran, (120, 120, 138), (x_cran, y - 6), (x_cran, y + 6), 2)
    pygame.draw.line(ecran, VERT, (debut, y), (x_bouton, y), 4)
    pygame.draw.circle(ecran, BLANC, (x_bouton, y), 7)


# ----------------------------------------------------------------------
# REJEU ANIMÉ DU BILAN (touche F à la fin d'un niveau)
# ----------------------------------------------------------------------
def vitesse_proposee(duree_ms):
    """Vitesse de départ du rejeu : on vise environ DUREE_REJEU_CIBLE secondes de rejeu
    (mais jamais plus lent que la vitesse réelle, ni plus rapide que x100)."""
    return max(1.0, min(100.0, (duree_ms / 1000) / DUREE_REJEU_CIBLE))


def texte_vitesse(vitesse):
    return f"×{vitesse:.1f}" if vitesse < 10 else f"×{vitesse:.0f}"


def rectangles_rejeu():
    """Les zones cliquables de la barre de commandes du rejeu (dans le bandeau du bas)."""
    y = HAUTEUR_VUE_PX
    return {
        "barre": pygame.Rect(14, y + 4, LARGEUR_FENETRE - 28, 14),    # barre de temps
        "pause": pygame.Rect(14, y + 22, 34, 20),                      # lecture / pause
        "debut": pygame.Rect(54, y + 22, 34, 20),                      # recommencer
        "curseur": pygame.Rect(LARGEUR_FENETRE - 14 - 40 - 8 - 240, y + 22, 240, 20),   # vitesse
    }


def preparer_rejeu(etat, maintenant):
    """Crée l'état du rejeu : l'image du labyrinthe vide, deux calques transparents sur
    lesquels on trace peu à peu les parcours, et l'horloge du rejeu."""
    fond, taille, decalage_x, decalage_y = fond_bilan(etat)
    dernier_monstre = etat["temps_monstre"][-1] if etat["temps_monstre"] else 0
    duree = max(1, (etat["fin"] - etat["debut"]) if etat["fin"] is not None else 0,
                etat["temps_joueur"][-1], dernier_monstre)
    taille_vue = (LARGEUR_VUE_PX, HAUTEUR_VUE_PX)
    etat["rejeu"] = {
        "fond": fond,
        "geom": (taille, decalage_x, decalage_y),
        "calque_monstre": pygame.Surface(taille_vue, pygame.SRCALPHA),
        "calque_joueur": pygame.Surface(taille_vue, pygame.SRCALPHA),
        "duree": duree,                       # durée de la partie, en ms
        "t": 0.0,                             # où on en est dans la partie, en ms
        "vitesse": vitesse_proposee(duree),   # 1 = vitesse réelle
        "pause": False,
        "dernier_tick": maintenant,           # heure réelle de la dernière mise à jour
        "i_joueur": 0,                        # dernière case atteinte par le joueur (indice dans la trace)
        "i_monstre": 0,
        "glisse": None,                       # "vitesse" ou "temps" pendant qu'on tire un curseur à la souris
    }
    return etat["rejeu"]


def tracer_segment(calque, point1, point2, couleur, epaisseur):
    pygame.draw.line(calque, couleur, point1, point2, epaisseur)
    if epaisseur >= 3:
        pygame.draw.circle(calque, couleur, point2, epaisseur // 2)   # virage arrondi


def placer_rejeu(etat):
    """Met les calques et les positions à jour pour l'instant t du rejeu : on trace les
    morceaux de parcours accomplis depuis la dernière fois (ou tout, si on a reculé)."""
    rejeu = etat["rejeu"]
    taille, decalage_x, decalage_y = rejeu["geom"]
    epaisseur_monstre, epaisseur_joueur, _ = epaisseurs_traces(taille)
    for cle, temps, trace, calque, couleur, epaisseur in (
            ("i_monstre", etat["temps_monstre"], etat["trace_monstre"],
             rejeu["calque_monstre"], TRACE_MONSTRE, epaisseur_monstre),
            ("i_joueur", etat["temps_joueur"], etat["trace_joueur"],
             rejeu["calque_joueur"], TRACE_JOUEUR, epaisseur_joueur)):
        n = min(len(temps), len(trace))
        if n == 0:
            continue
        cible = max(0, bisect.bisect_right(temps, rejeu["t"], 0, n) - 1)
        if cible < rejeu[cle]:                 # on est revenu en arrière : on efface et on retrace
            calque.fill((0, 0, 0, 0))
            rejeu[cle] = 0
        for i in range(rejeu[cle], cible):
            tracer_segment(calque, centre_bilan(trace[i], taille, decalage_x, decalage_y),
                           centre_bilan(trace[i + 1], taille, decalage_x, decalage_y),
                           couleur, epaisseur)
        rejeu[cle] = cible


def avancer_rejeu(etat, maintenant):
    """À appeler à chaque image quand le rejeu est affiché : fait avancer l'horloge du rejeu."""
    rejeu = etat["rejeu"]
    if rejeu is None:
        return
    ecoule = min(250, max(0, maintenant - rejeu["dernier_tick"]))   # temps réel écoulé (ms)
    rejeu["dernier_tick"] = maintenant
    if not rejeu["pause"] and rejeu["glisse"] != "temps":
        rejeu["t"] = min(rejeu["duree"], rejeu["t"] + ecoule * rejeu["vitesse"])
        if rejeu["t"] >= rejeu["duree"]:
            rejeu["pause"] = True              # le rejeu est terminé
    placer_rejeu(etat)


def demarrer_rejeu(etat, maintenant):
    """Lance (ou relance) le rejeu depuis le début."""
    rejeu = etat["rejeu"] or preparer_rejeu(etat, maintenant)
    rejeu["t"] = 0.0
    rejeu["pause"] = False
    rejeu["dernier_tick"] = maintenant
    rejeu["glisse"] = None
    placer_rejeu(etat)


def basculer_pause_rejeu(etat, maintenant):
    rejeu = etat["rejeu"]
    if rejeu is None:
        return
    if rejeu["pause"] and rejeu["t"] >= rejeu["duree"]:
        demarrer_rejeu(etat, maintenant)       # rejeu terminé : "lecture" le relance
    else:
        rejeu["pause"] = not rejeu["pause"]
        rejeu["dernier_tick"] = maintenant


def changer_vitesse_rejeu(etat, facteur):
    rejeu = etat["rejeu"]
    if rejeu is not None:
        rejeu["vitesse"] = max(VITESSE_REJEU_MIN, min(VITESSE_REJEU_MAX, rejeu["vitesse"] * facteur))


def aller_a_instant_rejeu(etat, fraction):
    """Saute à un instant du rejeu (fraction entre 0 = début et 1 = fin)."""
    rejeu = etat["rejeu"]
    rejeu["t"] = max(0.0, min(1.0, fraction)) * rejeu["duree"]
    placer_rejeu(etat)


def gerer_souris_rejeu(etat, evenement, maintenant):
    """Clics et glissements de souris sur les commandes du rejeu."""
    rejeu = etat["rejeu"]
    if rejeu is None:
        return
    zones = rectangles_rejeu()
    curseur = creer_curseur(zones["curseur"], VITESSE_REJEU_MIN, VITESSE_REJEU_MAX,
                            rejeu["vitesse"], logarithmique=True)

    def suivre(position):
        """Applique la position de la souris au curseur qu'on est en train de tirer."""
        if rejeu["glisse"] == "vitesse":
            rejeu["vitesse"] = valeur_du_curseur_en(curseur, position[0])
        elif rejeu["glisse"] == "temps":
            barre = zones["barre"]
            aller_a_instant_rejeu(etat, (position[0] - barre.x) / barre.w)

    if evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1:
        if zones["pause"].collidepoint(evenement.pos):
            basculer_pause_rejeu(etat, maintenant)
        elif zones["debut"].collidepoint(evenement.pos):
            demarrer_rejeu(etat, maintenant)
        elif zones["curseur"].collidepoint(evenement.pos):
            rejeu["glisse"] = "vitesse"
            suivre(evenement.pos)
        elif zones["barre"].collidepoint(evenement.pos):
            rejeu["glisse"] = "temps"
            suivre(evenement.pos)
    elif evenement.type == pygame.MOUSEMOTION:
        if rejeu["glisse"] is not None:
            if evenement.buttons[0]:
                suivre(evenement.pos)
            else:
                rejeu["glisse"] = None         # le bouton a été relâché hors de la fenêtre
    elif evenement.type == pygame.MOUSEBUTTONUP and evenement.button == 1:
        rejeu["glisse"] = None


def dessiner_point(ecran, centre, rayon, couleur):
    pygame.draw.circle(ecran, couleur, centre, rayon)
    pygame.draw.circle(ecran, BLANC, centre, rayon, 2)


def dessiner_rejeu(ecran, police, etat):
    """L'écran du rejeu animé : le labyrinthe, les parcours déjà accomplis, les deux points
    mobiles (toi en vert, le monstre en rouge sombre) et la barre de commandes."""
    rejeu = etat["rejeu"] or preparer_rejeu(etat, pygame.time.get_ticks())
    taille, decalage_x, decalage_y = rejeu["geom"]

    def centre(case):
        return centre_bilan(case, taille, decalage_x, decalage_y)

    ecran.fill(NOIR)
    ecran.blit(rejeu["fond"], (0, 0))
    ecran.blit(rejeu["calque_monstre"], (0, 0))      # le monstre en dessous...
    ecran.blit(rejeu["calque_joueur"], (0, 0))       # ...et toi par-dessus
    dessiner_sortie_et_depart(ecran, etat, taille, centre)

    rayon = rayon_marques(taille)
    if etat["monstre"] is not None and etat["trace_monstre"]:
        i = min(rejeu["i_monstre"], len(etat["trace_monstre"]) - 1)
        dessiner_point(ecran, centre(etat["trace_monstre"][i]), rayon, TRACE_MONSTRE)
    i = min(rejeu["i_joueur"], len(etat["trace_joueur"]) - 1)
    dessiner_point(ecran, centre(etat["trace_joueur"][i]), rayon, TRACE_JOUEUR)
    dessiner_croix_depart_monstre(ecran, etat, taille, centre)

    dessiner_commandes_rejeu(ecran, police, etat, rejeu)


def dessiner_commandes_rejeu(ecran, police, etat, rejeu):
    """La barre de commandes en bas : barre de temps, lecture/pause, début, vitesse, touches."""
    y = HAUTEUR_VUE_PX
    zones = rectangles_rejeu()

    # Barre de temps (on peut cliquer dessus pour sauter à un instant)
    barre = zones["barre"]
    fraction = rejeu["t"] / rejeu["duree"]
    pygame.draw.rect(ecran, (55, 55, 68), barre, border_radius=6)
    if fraction > 0:
        pygame.draw.rect(ecran, VERT, (barre.x, barre.y, max(6, round(barre.w * fraction)), barre.h),
                         border_radius=6)
    pygame.draw.circle(ecran, BLANC, (barre.x + round(barre.w * fraction), barre.centery), 8)

    # Boutons lecture / pause et « début »
    for zone in (zones["pause"], zones["debut"]):
        pygame.draw.rect(ecran, (60, 60, 74), zone, border_radius=6)
        pygame.draw.rect(ecran, (110, 110, 128), zone, 1, border_radius=6)
    cx, cy = zones["pause"].centerx, zones["pause"].centery
    if rejeu["pause"]:
        pygame.draw.polygon(ecran, BLANC, [(cx - 5, cy - 7), (cx - 5, cy + 7), (cx + 7, cy)])   # triangle : lecture
    else:
        pygame.draw.rect(ecran, BLANC, (cx - 6, cy - 7, 4, 14))                                 # deux barres : pause
        pygame.draw.rect(ecran, BLANC, (cx + 2, cy - 7, 4, 14))
    cx, cy = zones["debut"].centerx, zones["debut"].centery
    pygame.draw.rect(ecran, BLANC, (cx - 8, cy - 7, 3, 14))
    pygame.draw.polygon(ecran, BLANC, [(cx + 7, cy - 7), (cx + 7, cy + 7), (cx - 4, cy)])       # retour au début

    # Temps écoulé / durée totale
    temps = f"{formater_temps(rejeu['t'] / 1000)} / {formater_temps(rejeu['duree'] / 1000)}"
    ecran.blit(police.render(temps, True, BLANC), (zones["debut"].right + 14, y + 24))

    # Curseur de vitesse
    curseur = creer_curseur(zones["curseur"], VITESSE_REJEU_MIN, VITESSE_REJEU_MAX,
                            rejeu["vitesse"], logarithmique=True)
    nom = police.render("Vitesse", True, GRIS_CLAIR)
    ecran.blit(nom, (zones["curseur"].x - 8 - nom.get_width(), y + 24))
    dessiner_curseur(ecran, curseur)
    ecran.blit(police.render(texte_vitesse(rejeu["vitesse"]), True, BLANC),
               (zones["curseur"].right + 8, y + 24))

    # Ligne des touches, et numéro du labyrinthe à droite
    touches = ("F : retour  |  Entrée : pause  |  flèches : vitesse  |  Retour arrière : début"
               "  |  V : fermer  |  M : menu")
    ecran.blit(police.render(touches, True, GRIS_CLAIR), (14, y + 43))
    code = police.render(f"Labyrinthe n° {etat['code']}", True, GRIS_CLAIR)
    ecran.blit(code, (ecran.get_width() - 14 - code.get_width(), y + 43))


# ----------------------------------------------------------------------
# 7) AFFICHAGE DU MENU
# ----------------------------------------------------------------------
TAILLE_CASE_MENU = 100       # côté d'une case de niveau dans le menu
ECART_COLONNES_MENU = 14     # espace entre deux cases d'une même ligne
ECART_LIGNES_MENU = 40       # espace entre deux lignes (on y écrit le titre de la section)
Y_PREMIERE_LIGNE_MENU = 140

# Les sections du menu : (premier niveau de la section, nom)
SECTIONS_MENU = [
    (1, "Niveaux faciles"),
    (NB_NIVEAUX_FACILES + 1, "Niveaux classiques"),
    (NB_NIVEAUX_FACILES + NB_NIVEAUX_CLASSIQUES + 1, "Niveaux extrêmes"),
]


def titre_de_section(numero):
    """Renvoie le titre de la section si 'numero' en est le premier niveau, sinon None."""
    for i, (debut, nom) in enumerate(SECTIONS_MENU):
        if numero == debut:
            fin = SECTIONS_MENU[i + 1][0] - 1 if i + 1 < len(SECTIONS_MENU) else NB_NIVEAUX
            return f"{nom} ({debut} à {fin})"
    return None


def rectangle_niveau(numero):
    """Position et taille de la case du menu correspondant au niveau 'numero'."""
    ligne, colonne = divmod(numero - 1, COLONNES_MENU)
    largeur_totale = (COLONNES_MENU * TAILLE_CASE_MENU
                      + (COLONNES_MENU - 1) * ECART_COLONNES_MENU)
    x0 = (LARGEUR_FENETRE - largeur_totale) // 2
    x = x0 + colonne * (TAILLE_CASE_MENU + ECART_COLONNES_MENU)
    y = Y_PREMIERE_LIGNE_MENU + ligne * (TAILLE_CASE_MENU + ECART_LIGNES_MENU)
    return pygame.Rect(x, y, TAILLE_CASE_MENU, TAILLE_CASE_MENU)


def description_monstre(delai):
    """Décrit le monstre d'un niveau d'après son délai entre deux pas."""
    if delai is None:
        return "pas de monstre"
    if delai >= 1000:
        return "monstre très lent"
    if delai < 200:
        return "monstre très rapide"
    # Pour les niveaux classiques : on compare au plus lent (INIT) et au plus rapide (MIN)
    ecart = DELAI_MONSTRE_INIT - DELAI_MONSTRE_MIN
    if ecart <= 0:
        return "monstre moyen"
    rapport = (delai - DELAI_MONSTRE_MIN) / ecart   # 1 = le plus lent, 0 = le plus rapide
    if rapport >= 0.66:
        return "monstre lent"
    if rapport >= 0.33:
        return "monstre moyen"
    return "monstre rapide"


def dessiner_cadenas(ecran, cx, cy):
    couleur = (110, 110, 125)
    pygame.draw.rect(ecran, couleur, (cx - 11, cy - 4, 22, 16), border_radius=3)
    pygame.draw.arc(ecran, couleur, (cx - 7, cy - 16, 14, 24), 0, math.pi, 3)


def dessiner_coche(ecran, cx, cy):
    pygame.draw.lines(ecran, VERT, False,
                      [(cx - 12, cy), (cx - 4, cy + 9), (cx + 12, cy - 9)], 4)


def rectangle_bouton_libre():
    """Le bouton « Mode libre », en bas à gauche du menu."""
    return pygame.Rect(14, 566, 230, 34)


def rectangle_bouton_favoris():
    """Le bouton « Favoris », à côté du bouton « Mode libre »."""
    return pygame.Rect(252, 566, 230, 34)


def rectangle_bouton_code():
    """Le bouton « Entrer un numéro », entre les favoris et le bouton « Effacer »."""
    return pygame.Rect(490, 566, 230, 34)


def rectangle_bouton_effacer():
    """Le bouton « Effacer la progression », en bas à droite du menu."""
    return pygame.Rect(LARGEUR_FENETRE - 14 - 230, 566, 230, 34)


def rectangles_confirmation():
    """Les trois rectangles de la fenêtre de confirmation : le panneau, puis les boutons
    « Non, garder » et « Oui, effacer »."""
    panneau = pygame.Rect((LARGEUR_FENETRE - 600) // 2, (HAUTEUR_FENETRE - 250) // 2, 600, 250)
    bouton_non = pygame.Rect(panneau.x + 50, panneau.y + 150, 220, 44)
    bouton_oui = pygame.Rect(panneau.right - 50 - 220, panneau.y + 150, 220, 44)
    return panneau, bouton_non, bouton_oui


def dessiner_confirmation(ecran, polices, choix):
    """La fenêtre « Effacer la progression ? ». 'choix' est le bouton sélectionné :
    "non" (par défaut, pour éviter les accidents) ou "oui"."""
    largeur, hauteur = ecran.get_size()
    voile = pygame.Surface((largeur, hauteur), pygame.SRCALPHA)
    voile.fill((0, 0, 0, 190))
    ecran.blit(voile, (0, 0))

    panneau, bouton_non, bouton_oui = rectangles_confirmation()
    pygame.draw.rect(ecran, (30, 32, 50), panneau, border_radius=14)
    pygame.draw.rect(ecran, ROUGE_ALERTE, panneau, 3, border_radius=14)

    titre = polices["moyenne"].render("Effacer la progression ?", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(panneau.centerx, panneau.y + 42)))
    for i, texte in enumerate(("Niveaux terminés, records, étoiles et favoris seront perdus.",
                               "Cette action est définitive.")):
        rendu = polices["normale"].render(texte, True, BLANC if i == 1 else GRIS_CLAIR)
        ecran.blit(rendu, rendu.get_rect(center=(panneau.centerx, panneau.y + 92 + 24 * i)))

    for rect, nom, fond, cle in ((bouton_non, "Non, garder", BLEU_NIVEAU, "non"),
                                 (bouton_oui, "Oui, effacer", (140, 30, 40), "oui")):
        pygame.draw.rect(ecran, fond, rect, border_radius=10)
        if choix == cle:
            pygame.draw.rect(ecran, OR, rect, 4, border_radius=10)
        rendu = polices["normale"].render(nom, True, BLANC)
        ecran.blit(rendu, rendu.get_rect(center=(rect.centerx, rect.centery)))

    aide = polices["petite"].render(
        "O : oui   |   N ou Échap : non   |   flèches : choisir, Entrée : valider",
        True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(panneau.centerx, panneau.bottom - 22)))


def dessiner_menu(ecran, polices, progression, selection, refus, confirmation=None, message=None):
    ecran.fill(NOIR)
    termines = progression["termines"]
    records = progression["records"]
    debloque = niveau_debloque_max(termines)
    milieu = LARGEUR_FENETRE // 2

    titre = polices["titre"].render("LABYRINTHE", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(milieu, 60)))

    for numero in range(1, NB_NIVEAUX + 1):
        rect = rectangle_niveau(numero)

        # Titre de chaque section, juste au-dessus de sa première case
        nom_section = titre_de_section(numero)
        if nom_section is not None:
            ecran.blit(polices["normale"].render(nom_section, True, GRIS_CLAIR),
                       (rect.x, rect.y - 26))

        verrouille = numero > debloque
        fait = numero in termines
        fond = GRIS_VERROU if verrouille else BLEU_NIVEAU
        couleur_numero = (90, 90, 105) if verrouille else BLANC

        pygame.draw.rect(ecran, fond, rect, border_radius=10)
        if numero == selection:
            pygame.draw.rect(ecran, OR, rect, 4, border_radius=10)

        # Hauteur du numéro : plus haut s'il y a des étoiles ou un cadenas en dessous
        if verrouille:
            hauteur_chiffre = rect.top + 28
        elif numero in records:
            hauteur_chiffre = rect.top + 26
        elif fait:
            hauteur_chiffre = rect.top + 30
        else:
            hauteur_chiffre = rect.top + 50
        chiffre = polices["numero"].render(str(numero), True, couleur_numero)
        ecran.blit(chiffre, chiffre.get_rect(center=(rect.centerx, hauteur_chiffre)))

        if verrouille:
            dessiner_cadenas(ecran, rect.centerx, rect.top + 72)
        elif numero in records:
            dessiner_etoiles(ecran, rect.centerx, rect.top + 62, 10, 26, records[numero]["etoiles"])
            temps = polices["petite"].render(formater_temps(records[numero]["temps"]), True, GRIS_CLAIR)
            ecran.blit(temps, temps.get_rect(center=(rect.centerx, rect.top + 86)))
        elif fait:
            dessiner_coche(ecran, rect.centerx, rect.top + 74)

    # Ligne d'information sur le niveau sélectionné
    if selection > debloque:
        info = f"Niveau {selection} verrouillé : termine d'abord le niveau {selection - 1}."
        couleur_info = ROUGE_ALERTE if refus else GRIS_CLAIR
    else:
        largeur, hauteur, delai = parametres_niveau(selection)
        info = (f"Niveau {selection} : labyrinthe {largeur} x {hauteur}, "
                f"{description_monstre(delai)}")
        if selection in records:
            info += f"   |   Meilleur : {formater_temps(records[selection]['temps'])}"
        couleur_info = BLANC
    rendu_info = polices["normale"].render(
        message[0] if message is not None else info,
        True, message[1] if message is not None else couleur_info)
    ecran.blit(rendu_info, rendu_info.get_rect(center=(milieu, 542)))

    bilan = polices["normale"].render(
        f"Niveaux terminés : {len(termines)} / {NB_NIVEAUX}", True, GRIS_CLAIR)
    ecran.blit(bilan, bilan.get_rect(center=(milieu, 620)))

    aide = polices["petite"].render(
        "Clic ou Entrée : jouer   |   C : un numéro   |   F : favoris   |   L : mode libre"
        "   |   Suppr : effacer   |   Échap : quitter",
        True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(milieu, HAUTEUR_FENETRE - 12)))

    # Le bouton « Mode libre » (à gauche) : en bleu, comme les cases de niveau
    libre = rectangle_bouton_libre()
    pygame.draw.rect(ecran, (40, 58, 110), libre, border_radius=8)
    pygame.draw.rect(ecran, (84, 112, 196), libre, 2, border_radius=8)
    texte_libre = polices["normale"].render("Mode libre", True, BLANC)
    ecran.blit(texte_libre, texte_libre.get_rect(center=(libre.centerx, libre.centery)))

    # Le bouton « Favoris », avec le nombre de labyrinthes aimés
    favoris = rectangle_bouton_favoris()
    pygame.draw.rect(ecran, (40, 58, 110), favoris, border_radius=8)
    pygame.draw.rect(ecran, COULEUR_COEUR, favoris, 2, border_radius=8)
    nb_favoris = len(progression.get("favoris", {}))
    texte_favoris = polices["normale"].render(
        f"Favoris ({nb_favoris})", True, BLANC)
    ecran.blit(texte_favoris, texte_favoris.get_rect(center=(favoris.centerx, favoris.centery)))
    dessiner_coeur(ecran, favoris.centerx - texte_favoris.get_width() // 2 - 18,
                   favoris.centery, 12, COULEUR_COEUR)

    # Le bouton « Entrer un numéro »
    bouton_code = rectangle_bouton_code()
    pygame.draw.rect(ecran, (40, 58, 110), bouton_code, border_radius=8)
    pygame.draw.rect(ecran, (84, 112, 196), bouton_code, 2, border_radius=8)
    texte_code = polices["normale"].render("Entrer un numéro", True, BLANC)
    ecran.blit(texte_code, texte_code.get_rect(center=(bouton_code.centerx, bouton_code.centery)))

    # Le bouton « Effacer la progression » (à droite)
    bouton = rectangle_bouton_effacer()
    pygame.draw.rect(ecran, (42, 42, 54), bouton, border_radius=8)       # un bouton discret, tout en gris
    pygame.draw.rect(ecran, (84, 84, 100), bouton, 2, border_radius=8)
    texte_bouton = polices["normale"].render("Effacer la progression", True, GRIS_CLAIR)
    ecran.blit(texte_bouton, texte_bouton.get_rect(center=(bouton.centerx, bouton.centery)))

    # La fenêtre de confirmation, par-dessus tout le reste
    if confirmation is not None:
        dessiner_confirmation(ecran, polices, confirmation)


# ----------------------------------------------------------------------
# ENTRER UN NUMÉRO, FAVORIS, COPIER UN NUMÉRO
# ----------------------------------------------------------------------
def dessiner_coeur(surface, cx, cy, taille, couleur, rempli=True):
    """Un cœur (deux disques et un triangle), rempli ou juste contourné."""
    r = taille // 2
    if rempli:
        pygame.draw.circle(surface, couleur, (cx - r, cy - r // 2), r)
        pygame.draw.circle(surface, couleur, (cx + r, cy - r // 2), r)
        pygame.draw.polygon(surface, couleur,
                            [(cx - 2 * r, cy - r // 2 + 2), (cx + 2 * r, cy - r // 2 + 2),
                             (cx, cy + taille)])
    else:
        pygame.draw.circle(surface, couleur, (cx - r, cy - r // 2), r, 2)
        pygame.draw.circle(surface, couleur, (cx + r, cy - r // 2), r, 2)
        pygame.draw.lines(surface, couleur, False,
                          [(cx - 2 * r, cy - r // 2 + 2), (cx + 2 * r, cy - r // 2 + 2),
                           (cx, cy + taille)], 2)


def dessiner_saisie(ecran, polices, saisie, maintenant):
    """L'écran où l'on tape le numéro d'un labyrinthe pour le rejouer."""
    ecran.fill(NOIR)
    milieu = LARGEUR_FENETRE // 2
    titre = polices["moyenne"].render("Jouer un labyrinthe dont tu connais le numéro", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(milieu, 120)))
    sous = polices["normale"].render(
        "Un ami peut te communiquer le numéro d'un de ses labyrinthes préférés.",
        True, GRIS_CLAIR)
    ecran.blit(sous, sous.get_rect(center=(milieu, 158)))

    texte = saisie["texte"] + ("_" if (maintenant // 500) % 2 == 0 else "")
    rendu = polices["grand"].render(texte if texte.strip("_") else "_", True, BLANC)
    ecran.blit(rendu, rendu.get_rect(center=(milieu, 250)))
    pygame.draw.line(ecran, GRIS_CLAIR, (milieu - 260, 300), (milieu + 260, 300), 2)

    decode = decoder_code(saisie["texte"])
    if decode is not None:
        if decode["libre"]:
            info = (f"Mode libre {decode['largeur']} x {decode['hauteur']} — "
                    "Entrée pour jouer")
        else:
            info = f"Niveau {decode['niveau']} — Entrée pour jouer"
        rendu_info = polices["normale"].render(info, True, VERT)
        ecran.blit(rendu_info, rendu_info.get_rect(center=(milieu, 340)))
    elif saisie["erreur"] is not None:
        rendu_erreur = polices["normale"].render(saisie["erreur"], True, ROUGE_ALERTE)
        ecran.blit(rendu_erreur, rendu_erreur.get_rect(center=(milieu, 340)))

    exemples = polices["petite"].render(
        "Exemples : 17-483920 (un niveau)   ou   L61x41-483920 (mode libre)", True, GRIS_CLAIR)
    ecran.blit(exemples, exemples.get_rect(center=(milieu, 400)))
    if SUR_WEB:
        aide = polices["normale"].render(
            "Cliquez sur l'écran pour ouvrir la boîte de saisie   |   Entrée : jouer"
            "   |   M : annuler", True, GRIS_CLAIR)
    else:
        aide = polices["normale"].render(
            "Chiffres, L et X : taper   |   Ctrl+V : coller   |   Retour arrière : corriger"
            "   |   Entrée : jouer   |   M : annuler", True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(milieu, HAUTEUR_FENETRE - 40)))


def rectangle_item_favoris(indice, premier):
    """L'emplacement du favori n° 'indice' dans la liste (avec défilement)."""
    return pygame.Rect(60, 84 + (indice - premier) * LIGNE_FAVORIS,
                       LARGEUR_FENETRE - 120, LIGNE_FAVORIS - 10)


def items_favoris(progression):
    """Les favoris, du plus récemment aimé au plus ancien."""
    return list(reversed(list(progression.get("favoris", {}).items())))


def dessiner_favoris(ecran, polices, progression, favoris_ui, confirmation_retirer, maintenant):
    """La liste des labyrinthes aimés, chacun avec son aperçu flou. En tenant V, seul le
    labyrinthe choisi est dévoilé (sa vignette devient nette, et une GRANDE version
    détaillée s'affiche au centre de l'écran)."""
    ecran.fill(NOIR)
    milieu = LARGEUR_FENETRE // 2
    items = items_favoris(progression)
    titre = polices["moyenne"].render(f"Tes labyrinthes favoris ({len(items)})", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(milieu, 40)))
    devoile = bool(items) and pygame.key.get_pressed()[pygame.K_v]

    if not items:
        favoris_ui["index"] = favoris_ui["premier"] = 0
        vide = polices["normale"].render(
            "Aucun favori pour l'instant : à la fin d'un niveau (gagné ou perdu), appuie sur J.",
            True, GRIS_CLAIR)
        ecran.blit(vide, vide.get_rect(center=(milieu, 300)))
    else:
        # La ligne choisie reste visible : on fait défiler la liste si besoin
        favoris_ui["index"] = min(favoris_ui["index"], len(items) - 1)
        if favoris_ui["index"] < favoris_ui["premier"]:
            favoris_ui["premier"] = favoris_ui["index"]
        if favoris_ui["index"] >= favoris_ui["premier"] + NB_FAVORIS_VISIBLES:
            favoris_ui["premier"] = favoris_ui["index"] - NB_FAVORIS_VISIBLES + 1
        for i in range(favoris_ui["premier"],
                       min(len(items), favoris_ui["premier"] + NB_FAVORIS_VISIBLES)):
            code, favori = items[i]
            rect = rectangle_item_favoris(i, favoris_ui["premier"])
            pygame.draw.rect(ecran, (24, 26, 40), rect, border_radius=10)
            if i == favoris_ui["index"]:
                pygame.draw.rect(ecran, OR, rect, 3, border_radius=10)

            apercu = favoris_ui["apercus"].get(code)
            if apercu is None:
                apercu = fabrique_apercu(code, monstre=favori["monstre"])
                favoris_ui["apercus"][code] = apercu
            zone = pygame.Rect(rect.x + 8, rect.y + 4, 132, rect.height - 8)
            image = apercu[1] if (devoile and i == favoris_ui["index"]) else apercu[0]
            ecran.blit(image, image.get_rect(center=zone.center))

            tx = zone.right + 16
            rendu_code = polices["normale"].render(code, True, BLANC)
            ecran.blit(rendu_code, (tx, rect.y + 10))
            pygame.draw.line(ecran, GRIS_CLAIR, (tx, rect.y + 10 + rendu_code.get_height()),
                             (tx + rendu_code.get_width(), rect.y + 10 + rendu_code.get_height()), 1)
            decode = decoder_code(code)
            origine = (f"Mode libre {decode['largeur']} x {decode['hauteur']}" if decode["libre"]
                       else f"Niveau {decode['niveau']}")
            morceaux = [origine,
                        "meilleur : " + (formater_temps(favori["temps"]) if favori["temps"]
                                         else "pas encore terminé")]
            if favori["etoiles"] and not decode["libre"]:
                morceaux.insert(1, f"{favori['etoiles']} étoile{'s' if favori['etoiles'] > 1 else ''}")
            ligne = polices["petite"].render("   |   ".join(morceaux), True, GRIS_CLAIR)
            ecran.blit(ligne, (tx, rect.y + 40))
            if favori["difficulte"]:
                texte_diff = f"Difficulté ressentie : {NOMS_DIFFICULTE[favori['difficulte'] - 1]} (D pour changer)"
                couleur_diff = COULEURS_DIFFICULTE[favori["difficulte"] - 1]
            else:
                texte_diff, couleur_diff = "Difficulté non notée (D pour noter)", GRIS_CLAIR
            rendu_diff = polices["petite"].render(texte_diff, True, couleur_diff)
            ecran.blit(rendu_diff, (tx, rect.y + 60))
            dessiner_coeur(ecran, rect.right - 30, rect.y + 28, 16, COULEUR_COEUR)

    # En tenant V : une GRANDE version détaillée du labyrinthe choisi, par-dessus la liste
    if devoile:
        code, favori = items[favoris_ui["index"]]
        grande = favoris_ui["grands"].get(code)
        if grande is None:
            grande = fabrique_grand_apercu(code, monstre=favori["monstre"])
            favoris_ui["grands"][code] = grande
        voile = pygame.Surface(ecran.get_size(), pygame.SRCALPHA)
        voile.fill((0, 0, 0, 180))
        ecran.blit(voile, (0, 0))
        ecran.blit(grande, grande.get_rect(center=(milieu, 290)))
        legende = polices["petite"].render(
            f"{code}   |   relâche V pour revenir à la liste", True, BLANC)
        ecran.blit(legende,
                   legende.get_rect(center=(milieu, 290 + grande.get_height() // 2 + 26)))

    etat_vision = "labyrinthe choisi dévoilé (relâche V pour re-flouter)" if devoile else \
        "V (maintenir) : dévoiler le labyrinthe choisi en grand"
    vision = polices["petite"].render(etat_vision, True, GRIS_CLAIR)
    ecran.blit(vision, vision.get_rect(center=(milieu, HAUTEUR_FENETRE - 62)))
    aide = polices["normale"].render(
        "Haut / bas ou clic : choisir   |   Entrée : jouer   |   D : difficulté ressentie"
        "   |   J ou Suppr : retirer   |   M : menu", True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(milieu, HAUTEUR_FENETRE - 30)))

    if confirmation_retirer is not None:
        dessiner_confirmation_retirer(ecran, polices, confirmation_retirer)


def dessiner_confirmation_retirer(ecran, polices, choix):
    """La fenêtre « Retirer ce labyrinthe de tes favoris ? » (même principe que pour
    l'effacement de la progression : "non" sélectionné par défaut)."""
    voile = pygame.Surface(ecran.get_size(), pygame.SRCALPHA)
    voile.fill((0, 0, 0, 190))
    ecran.blit(voile, (0, 0))

    panneau, bouton_non, bouton_oui = rectangles_confirmation()
    pygame.draw.rect(ecran, (30, 32, 50), panneau, border_radius=14)
    pygame.draw.rect(ecran, COULEUR_COEUR, panneau, 3, border_radius=14)

    titre = polices["moyenne"].render("Retirer ce labyrinthe de tes favoris ?", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(panneau.centerx, panneau.y + 42)))
    for i, texte in enumerate(("Le cœur, le meilleur temps et la difficulté notée seront perdus.",
                               "Cette action est définitive.")):
        rendu = polices["normale"].render(texte, True, BLANC if i == 1 else GRIS_CLAIR)
        ecran.blit(rendu, rendu.get_rect(center=(panneau.centerx, panneau.y + 92 + 24 * i)))

    for rect, nom, fond, cle in ((bouton_non, "Non, garder", BLEU_NIVEAU, "non"),
                                 (bouton_oui, "Oui, retirer", (140, 30, 40), "oui")):
        pygame.draw.rect(ecran, fond, rect, border_radius=10)
        if choix == cle:
            pygame.draw.rect(ecran, OR, rect, 4, border_radius=10)
        rendu = polices["normale"].render(nom, True, BLANC)
        ecran.blit(rendu, rendu.get_rect(center=(rect.centerx, rect.centery)))

    aide = polices["petite"].render(
        "O : oui   |   N ou Échap : non   |   flèches : choisir, Entrée : valider",
        True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(panneau.centerx, panneau.bottom - 22)))


def ouvrir_notation(code, favori, etat=None):
    """Prépare la petite fenêtre du ressenti : la liste des choix (plus « Retirer » si le
    labyrinthe est déjà aimé) et le choix courant. 'etat' est la partie qui vient de finir
    (None quand on note depuis la liste des favoris)."""
    existe = favori is not None
    options = (["Retirer le cœur"] if existe else []) + list(NOMS_DIFFICULTE)
    if existe and favori["difficulte"]:
        choix = favori["difficulte"] if existe else 0
    else:
        choix = len(options) - 3   # « Moyenne » par défaut
    return {"options": options, "choix": choix, "code": code, "etat": etat, "existant": existe}


def rectangles_notation(notation):
    """Le panneau de la fenêtre de ressenti, puis un rectangle par choix."""
    panneau = pygame.Rect((LARGEUR_FENETRE - 700) // 2, (HAUTEUR_FENETRE - 260) // 2, 700, 260)
    n = len(notation["options"])
    largeur_bouton, ecart = 104, 8
    x0 = panneau.centerx - (n * largeur_bouton + (n - 1) * ecart) // 2
    boutons = [pygame.Rect(x0 + i * (largeur_bouton + ecart), panneau.y + 130,
                           largeur_bouton, 46) for i in range(n)]
    return panneau, boutons


def dessiner_notation(ecran, polices, notation):
    """La fenêtre « Quelle difficulté as-tu ressentie ? » par-dessus l'écran courant."""
    voile = pygame.Surface(ecran.get_size(), pygame.SRCALPHA)
    voile.fill((0, 0, 0, 190))
    ecran.blit(voile, (0, 0))

    panneau, boutons = rectangles_notation(notation)
    pygame.draw.rect(ecran, (30, 32, 50), panneau, border_radius=14)
    pygame.draw.rect(ecran, COULEUR_COEUR, panneau, 3, border_radius=14)

    titre = polices["moyenne"].render("Quelle difficulté as-tu ressentie ?", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(panneau.centerx, panneau.y + 42)))
    dessiner_coeur(ecran, panneau.centerx - titre.get_width() // 2 - 26, panneau.y + 46, 14, COULEUR_COEUR)
    sous = ("Ce labyrinthe est déjà dans tes favoris." if notation["existant"]
            else "Il sera ajouté à tes favoris, avec son meilleur temps.")
    rendu_sous = polices["normale"].render(sous, True, GRIS_CLAIR)
    ecran.blit(rendu_sous, rendu_sous.get_rect(center=(panneau.centerx, panneau.y + 86)))

    for i, (rect, nom) in enumerate(zip(boutons, notation["options"])):
        if i == 0 and notation["existant"]:
            couleur = ROUGE_ALERTE
        else:
            couleur = COULEURS_DIFFICULTE[i - (1 if notation["existant"] else 0)]
        pygame.draw.rect(ecran, (44, 46, 66), rect, border_radius=10)
        pygame.draw.rect(ecran, couleur, rect, 2, border_radius=10)
        if i == notation["choix"]:
            pygame.draw.rect(ecran, OR, rect, 3, border_radius=10)
        rendu = polices["petite"].render(nom, True, BLANC)
        ecran.blit(rendu, rendu.get_rect(center=(rect.centerx, rect.centery)))

    aide = polices["petite"].render(
        "flèches ou clic : choisir   |   1 à 5 : difficulté   |   Entrée : valider"
        "   |   Échap : annuler", True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(panneau.centerx, panneau.bottom - 22)))


def valider_notation(notation, progression):
    """Applique le choix fait dans la fenêtre de ressenti."""
    if notation["existant"] and notation["choix"] == 0:
        retirer_favori(progression, notation["code"])
        return
    difficulte = notation["choix"] - (1 if notation["existant"] else 0) + 1
    if notation["etat"] is not None:
        enregistrer_favori(progression, notation["etat"], difficulte)
    else:
        noter_favori(progression, notation["code"], difficulte)


def rectangle_bouton_copier():
    """Le bouton « Copier » de l'écran d'affichage du numéro."""
    return pygame.Rect(LARGEUR_FENETRE // 2 - 110, 470, 220, 44)


def rectangle_code_copie(ecran, police, code):
    """La zone cliquable du numéro, sur l'écran qui sert à le copier."""
    return rectangle_ligne_centree(ecran, police, code, 0)


def dessiner_copie(ecran, polices, copie, maintenant):
    """L'écran qui montre le numéro en grand, pour le sélectionner et le copier."""
    ecran.fill(NOIR)
    milieu = LARGEUR_FENETRE // 2
    titre = polices["moyenne"].render("Numéro du labyrinthe", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(milieu, 150)))
    note = polices["normale"].render(
        "Donne ce numéro à un ami : il pourra rejouer exactement ce labyrinthe.",
        True, GRIS_CLAIR)
    ecran.blit(note, note.get_rect(center=(milieu, 190)))

    rect = rectangle_code_copie(ecran, polices["grand"], copie["code"])
    if copie["selectionne"]:
        pygame.draw.rect(ecran, (60, 80, 150), rect.inflate(24, 12), border_radius=8)
    rendu = polices["grand"].render(copie["code"], True, BLANC)
    ecran.blit(rendu, rendu.get_rect(center=(milieu, 280)))
    pygame.draw.line(ecran, GRIS_CLAIR, (milieu - 240, 340), (milieu + 240, 340), 2)

    bouton = rectangle_bouton_copier()
    pygame.draw.rect(ecran, BLEU_NIVEAU, bouton, border_radius=10)
    texte_bouton = polices["normale"].render("Copier (Ctrl+C)", True, BLANC)
    ecran.blit(texte_bouton, texte_bouton.get_rect(center=bouton.center))

    if copie["message"] is not None and maintenant < copie["message"][2]:
        rendu_message = polices["normale"].render(copie["message"][0], True, copie["message"][1])
        ecran.blit(rendu_message, rendu_message.get_rect(center=(milieu, 545)))
    aide = polices["normale"].render(
        "Clic ou Entrée : tout sélectionner   |   Ctrl+C ou bouton : copier"
        "   |   Échap : revenir   |   M : menu", True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(milieu, HAUTEUR_FENETRE - 40)))


# ----------------------------------------------------------------------
# ÉCRAN DE RÉGLAGE DU MODE LIBRE
# ----------------------------------------------------------------------
# Les 4 curseurs : (clé du réglage, titre, minimum, maximum, nombre de crans ou None, aide)
CURSEURS_REGLAGE = [
    ("taille", "Taille du labyrinthe", 0.0, 1.0, None,
     "de 21 x 15 cases (niveau 1) à 393 x 243 cases (environ 3 fois le niveau 24)"),
    ("monstre", "Monstre", 0, len(DELAIS_LIBRES) - 1, len(DELAIS_LIBRES),
     "de « aucun monstre » à « très rapide »"),
    ("vision", "Portée de vue", VISION_LIBRE_MIN, VISION_LIBRE_MAX,
     VISION_LIBRE_MAX - VISION_LIBRE_MIN + 1,
     "jusqu'où tu vois le long d'un couloir, de 2 à 20 cases"),
    ("memoire", "Mémoire du labyrinthe", 0, len(MEMOIRES_LIBRES) - 1, len(MEMOIRES_LIBRES),
     "de « aucun souvenir » (vision normale) à « tout est enregistré »"),
]


def texte_reglage(cle, reglages):
    """Le texte qui décrit la valeur actuelle d'un réglage."""
    if cle == "taille":
        largeur, hauteur = taille_libre(reglages["taille"])
        return f"{largeur} x {hauteur} cases"
    if cle == "monstre":
        delai = DELAIS_LIBRES[reglages["monstre"]]
        if delai is None:
            return "aucun monstre"
        return f"{description_monstre(delai).replace('monstre ', '')} (1 pas toutes les {delai} ms)"
    if cle == "vision":
        return f"{reglages['vision']} cases"
    memoire = MEMOIRES_LIBRES[reglages["memoire"]]
    if memoire == 0:
        return "aucun souvenir (vision normale)"
    if memoire is None:
        return "tout est enregistré"
    return f"{memoire} cases mémorisées en plus de la vue"


def zones_reglage():
    """Les zones cliquables de l'écran de réglage : les 4 curseurs et les 3 boutons."""
    milieu = LARGEUR_FENETRE // 2
    return {
        "curseurs": [pygame.Rect(140, 140 + i * 96 + 30, 700, 30) for i in range(len(CURSEURS_REGLAGE))],
        "retour": pygame.Rect(140, 568, 190, 42),
        "defaut": pygame.Rect(milieu - 115, 568, 230, 42),
        "jouer": pygame.Rect(LARGEUR_FENETRE - 140 - 230, 568, 230, 42),
    }


def valeur_reglage(reglages, cle):
    """La valeur d'un réglage, telle que le curseur la lit."""
    return reglages[cle]


def definir_reglage(reglages, cle, valeur):
    """Change un réglage en le gardant dans ses limites (les curseurs à crans donnent des entiers)."""
    for nom, _, minimum, maximum, crans, _ in CURSEURS_REGLAGE:
        if nom == cle:
            valeur = max(minimum, min(maximum, valeur))
            reglages[cle] = float(valeur) if crans is None else int(round(valeur))


def curseur_du_reglage(indice, reglages):
    """Le curseur (voir creer_curseur) qui correspond au réglage numéro 'indice'."""
    cle, _, minimum, maximum, _, _ = CURSEURS_REGLAGE[indice]
    return creer_curseur(zones_reglage()["curseurs"][indice], minimum, maximum,
                         valeur_reglage(reglages, cle))


def appliquer_position_reglage(reglages, indice, x):
    """Règle le curseur numéro 'indice' d'après la position horizontale de la souris."""
    curseur = curseur_du_reglage(indice, reglages)
    definir_reglage(reglages, CURSEURS_REGLAGE[indice][0], valeur_du_curseur_en(curseur, x))


def modifier_reglage(reglages, indice, sens):
    """Un cran vers la gauche (sens = -1) ou vers la droite (sens = +1), au clavier."""
    cle, _, _, _, crans, _ = CURSEURS_REGLAGE[indice]
    pas = 0.02 if crans is None else 1
    definir_reglage(reglages, cle, valeur_reglage(reglages, cle) + sens * pas)


def traiter_evenement_reglage(evenement, reglages, etat_reglage):
    """Gère une touche ou un clic sur l'écran de réglage. Modifie 'reglages' sur place.
    Renvoie "jouer", "retour", ou None si on reste sur l'écran."""
    zones = zones_reglage()
    nb = len(CURSEURS_REGLAGE)
    if evenement.type == pygame.KEYDOWN:
        touche = evenement.key
        if touche == pygame.K_m:
            return "retour"
        if touche in (pygame.K_RETURN, pygame.K_KP_ENTER):
            return "jouer"
        if touche == pygame.K_UP:
            etat_reglage["focus"] = (etat_reglage["focus"] - 1) % nb
        elif touche in (pygame.K_DOWN, pygame.K_TAB):
            etat_reglage["focus"] = (etat_reglage["focus"] + 1) % nb
        elif touche == pygame.K_LEFT:
            modifier_reglage(reglages, etat_reglage["focus"], -1)
        elif touche == pygame.K_RIGHT:
            modifier_reglage(reglages, etat_reglage["focus"], +1)
        elif touche == pygame.K_d:
            reglages.update(REGLAGES_LIBRES_DEFAUT)
    elif evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1:
        for i, zone in enumerate(zones["curseurs"]):
            if zone.collidepoint(evenement.pos):
                etat_reglage["focus"] = i
                etat_reglage["glisse"] = i
                appliquer_position_reglage(reglages, i, evenement.pos[0])
        if zones["jouer"].collidepoint(evenement.pos):
            return "jouer"
        if zones["retour"].collidepoint(evenement.pos):
            return "retour"
        if zones["defaut"].collidepoint(evenement.pos):
            reglages.update(REGLAGES_LIBRES_DEFAUT)
    elif evenement.type == pygame.MOUSEMOTION:
        if etat_reglage["glisse"] is not None:
            if evenement.buttons[0]:
                appliquer_position_reglage(reglages, etat_reglage["glisse"], evenement.pos[0])
            else:
                etat_reglage["glisse"] = None   # bouton relâché hors de la fenêtre
    elif evenement.type == pygame.MOUSEBUTTONUP and evenement.button == 1:
        etat_reglage["glisse"] = None
    return None


def dessiner_reglage(ecran, polices, reglages, focus):
    ecran.fill(NOIR)
    milieu = LARGEUR_FENETRE // 2
    titre = polices["titre"].render("MODE LIBRE", True, BLANC)
    ecran.blit(titre, titre.get_rect(center=(milieu, 62)))

    zones = zones_reglage()
    for i, (cle, nom, minimum, maximum, crans, aide) in enumerate(CURSEURS_REGLAGE):
        y = 140 + i * 96
        if i == focus:   # le réglage sélectionné au clavier est entouré
            pygame.draw.rect(ecran, (28, 32, 54), (118, y - 12, 744, 96), border_radius=10)
            pygame.draw.rect(ecran, (84, 112, 196), (118, y - 12, 744, 96), 2, border_radius=10)
        ecran.blit(polices["moyenne"].render(nom, True, BLANC), (140, y))
        valeur = polices["normale"].render(texte_reglage(cle, reglages), True, BLANC)
        ecran.blit(valeur, (840 - valeur.get_width(), y + 6))
        dessiner_curseur(ecran, curseur_du_reglage(i, reglages), crans)
        ecran.blit(polices["petite"].render(aide, True, GRIS_CLAIR), (140, y + 62))

    for cle, nom, fond, bord in (("retour", "Retour", (52, 52, 66), (110, 110, 128)),
                                 ("defaut", "Valeurs par défaut", (52, 52, 66), (110, 110, 128)),
                                 ("jouer", "Jouer", (40, 120, 70), (90, 210, 130))):
        zone = zones[cle]
        pygame.draw.rect(ecran, fond, zone, border_radius=10)
        pygame.draw.rect(ecran, bord, zone, 2, border_radius=10)
        rendu = polices["moyenne"].render(nom, True, BLANC) if cle == "jouer" else polices["normale"].render(nom, True, BLANC)
        ecran.blit(rendu, rendu.get_rect(center=(zone.centerx, zone.centery)))

    aide = polices["petite"].render(
        "Haut / Bas : choisir un réglage   |   Gauche / Droite : modifier   |   Entrée : jouer"
        "   |   D : valeurs par défaut   |   M : retour", True, GRIS_CLAIR)
    ecran.blit(aide, aide.get_rect(center=(milieu, 636)))


# ----------------------------------------------------------------------
# 8) PROGRAMME PRINCIPAL
# ----------------------------------------------------------------------
TOUCHES_DEPLACEMENT = {
    pygame.K_UP: (0, -1), pygame.K_z: (0, -1), pygame.K_w: (0, -1),
    pygame.K_DOWN: (0, 1), pygame.K_s: (0, 1),
    pygame.K_LEFT: (-1, 0), pygame.K_q: (-1, 0), pygame.K_a: (-1, 0),
    pygame.K_RIGHT: (1, 0), pygame.K_d: (1, 0),
}


def quitter():
    pygame.quit()
    sys.exit()


def selection_au_retour(etat):
    """Niveau mis en avant dans le menu quand on y revient depuis une partie
    (None = on garde la sélection telle qu'elle était : mode libre)."""
    if etat["libre"]:
        return None
    if etat["statut"] == "gagne":
        return min(NB_NIVEAUX, etat["niveau"] + 1)
    return etat["niveau"]


def charger_police(taille, gras=False):
    """Charge la police embarquée du jeu (dans le bundle web, il n'y a pas de polices
    système : sans elle, pygame choisirait sa police de secours, plus grosse et
    différente). Repli sur Arial si les fichiers manquent (développement sur bureau)."""
    nom = "SourceSansPro-Bold.ttf" if gras else "SourceSansPro-Regular.ttf"
    for chemin in (os.path.join(REPERTOIRE_POLICES, nom),
                   os.path.join("assets", "fonts", nom)):   # chemin dans le bundle web
        if os.path.exists(chemin):
            return pygame.font.Font(chemin, taille)
    return pygame.font.SysFont("arial", taille, bold=gras)


async def main():
    pygame.init()
    pygame.display.set_caption("Labyrinthe")
    pygame.key.set_repeat(150, 90)  # garder une flèche appuyée = avancer en continu
    horloge = pygame.time.Clock()
    ecran = pygame.display.set_mode((LARGEUR_FENETRE, HAUTEUR_FENETRE))
    monde = pygame.Surface((LARGEUR_VUE_PX, HAUTEUR_VUE_PX))        # la vue du jeu
    voile_fondu = pygame.Surface((LARGEUR_FENETRE, HAUTEUR_FENETRE))  # pour les fondus au noir
    voile_fondu.fill((0, 0, 0))
    polices = {
        "petite": charger_police(14),
        "numero": charger_police(40, gras=True),
        "normale": charger_police(16),
        "moyenne": charger_police(26, gras=True),
        "grand": charger_police(44, gras=True),
        "titre": charger_police(56, gras=True),
    }

    progression = charger_progression()   # niveaux réussis, records, étoiles et réglages du mode libre
    reglages_libres = dict(progression["libre"])
    etat_reglage = {"focus": 0, "glisse": None}   # écran de réglage : curseur sélectionné, curseur tiré
    mode = "menu"              # "menu", "reglage" (mode libre), "jeu", "saisie" (entrer un
    # numéro), "favoris" (liste des favoris) ou "copie" (afficher/copier un numéro)
    selection = niveau_debloque_max(progression["termines"])
    refus_jusqua = 0                      # sert à faire clignoter le message "verrouillé"
    confirmation = None                   # None, ou "non" / "oui" : fenêtre « Effacer la progression ? » ouverte
    message_menu = None                   # (texte, couleur, heure de fin) affiché un moment dans le menu
    etat = None
    saisie = {"texte": "", "erreur": None}              # l'écran « Entrer un numéro »
    favoris_ui = {"index": 0, "premier": 0, "apercus": {}, "grands": {}}   # liste des favoris (cache des aperçus flous et grands)
    confirmation_retirer = None           # None, ou "non" / "oui" : « Retirer des favoris ? »
    notation = None                       # la fenêtre « difficulté ressentie », si ouverte
    copie = {"code": "", "retour": "menu", "selectionne": False, "message": None}
    # Un fondu = {"phase": "sortie" ou "entree", "debut": heure, "action": ce qu'on fera ensuite}
    fondu = {"phase": "entree", "debut": pygame.time.get_ticks(), "action": None}

    while True:
        maintenant = pygame.time.get_ticks()
        # Ce qu'on demande : ("niveau", numéro, graine), ("menu", niveau à mettre en avant ou None)
        # ou ("reglage",) pour l'écran de réglage du mode libre
        action_demandee = None

        # ---- Clavier et souris ----
        for evenement in pygame.event.get():
            if evenement.type == pygame.QUIT:
                quitter()
            if fondu is not None:
                continue   # pendant un fondu au noir, on ignore les touches

            if notation is not None:
                # La fenêtre du ressenti est ouverte : elle prend toutes les touches
                if evenement.type == pygame.KEYDOWN:
                    touche = evenement.key
                    nb = len(notation["options"])
                    if touche == pygame.K_ESCAPE:
                        notation = None
                    elif touche == pygame.K_LEFT:
                        notation["choix"] = (notation["choix"] - 1) % nb
                    elif touche == pygame.K_RIGHT:
                        notation["choix"] = (notation["choix"] + 1) % nb
                    else:
                        if pygame.K_1 <= touche <= pygame.K_5:
                            rang = touche - pygame.K_1
                        elif pygame.K_KP1 <= touche <= pygame.K_KP5:
                            rang = touche - pygame.K_KP1
                        else:
                            rang = None
                        if rang is not None and rang < nb - (1 if notation["existant"] else 0):
                            notation["choix"] = rang + (1 if notation["existant"] else 0)
                        elif touche in (pygame.K_RETURN, pygame.K_KP_ENTER, pygame.K_SPACE):
                            valider_notation(notation, progression)
                            notation = None
                elif evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1:
                    _, boutons = rectangles_notation(notation)
                    for i, rect in enumerate(boutons):
                        if rect.collidepoint(evenement.pos):
                            if i == notation["choix"]:
                                valider_notation(notation, progression)
                                notation = None
                            else:
                                notation["choix"] = i
                continue

            if mode == "menu":
                if confirmation is not None:
                    # La fenêtre « Effacer la progression ? » est ouverte : elle prend toutes les touches
                    effacer = False
                    if evenement.type == pygame.KEYDOWN:
                        touche = evenement.key
                        if touche == pygame.K_o:
                            effacer = True
                        elif touche in (pygame.K_n, pygame.K_ESCAPE):
                            confirmation = None
                        elif touche in (pygame.K_LEFT, pygame.K_RIGHT):
                            confirmation = "oui" if confirmation == "non" else "non"
                        elif touche in (pygame.K_RETURN, pygame.K_KP_ENTER, pygame.K_SPACE):
                            if confirmation == "oui":
                                effacer = True
                            else:
                                confirmation = None
                    elif evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1:
                        _, bouton_non, bouton_oui = rectangles_confirmation()
                        if bouton_oui.collidepoint(evenement.pos):
                            effacer = True
                        elif bouton_non.collidepoint(evenement.pos):
                            confirmation = None
                    if effacer:
                        if effacer_progression(progression):
                            message_menu = ("Progression effacée.", VERT, maintenant + 2500)
                        else:
                            message_menu = ("Impossible d'écrire le fichier de sauvegarde.",
                                            ROUGE_ALERTE, maintenant + 4000)
                        selection = 1
                        confirmation = None
                elif evenement.type == pygame.KEYDOWN:
                    touche = evenement.key
                    if touche == pygame.K_ESCAPE:
                        quitter()
                    elif touche == pygame.K_DELETE:
                        confirmation = "non"   # on ouvre la fenêtre, avec "Non" sélectionné
                    elif touche == pygame.K_l:
                        action_demandee = ("reglage",)   # le mode libre
                    elif touche == pygame.K_c:
                        action_demandee = ("saisie",)    # rejouer un numéro connu
                    elif touche == pygame.K_f:
                        action_demandee = ("favoris",)   # la liste des favoris
                    elif touche == pygame.K_RIGHT:
                        selection = min(NB_NIVEAUX, selection + 1)
                    elif touche == pygame.K_LEFT:
                        selection = max(1, selection - 1)
                    elif touche == pygame.K_DOWN and selection + COLONNES_MENU <= NB_NIVEAUX:
                        selection += COLONNES_MENU
                    elif touche == pygame.K_UP and selection - COLONNES_MENU >= 1:
                        selection -= COLONNES_MENU
                    elif touche in (pygame.K_RETURN, pygame.K_KP_ENTER, pygame.K_SPACE):
                        action_demandee = ("niveau", selection, None)
                elif evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1:
                    if rectangle_bouton_effacer().collidepoint(evenement.pos):
                        confirmation = "non"
                    if rectangle_bouton_libre().collidepoint(evenement.pos):
                        action_demandee = ("reglage",)
                    if rectangle_bouton_favoris().collidepoint(evenement.pos):
                        action_demandee = ("favoris",)
                    if rectangle_bouton_code().collidepoint(evenement.pos):
                        action_demandee = ("saisie",)
                    for numero in range(1, NB_NIVEAUX + 1):
                        if rectangle_niveau(numero).collidepoint(evenement.pos):
                            selection = numero
                            action_demandee = ("niveau", numero, None)

            elif mode == "reglage":
                resultat = traiter_evenement_reglage(evenement, reglages_libres, etat_reglage)
                if resultat is not None:
                    progression["libre"] = dict(reglages_libres)   # on retient les réglages
                    sauvegarder_progression(progression)
                    if resultat == "jouer":
                        action_demandee = ("niveau", NIVEAU_LIBRE, None)
                    else:
                        action_demandee = ("menu", None)

            elif mode == "saisie":
                if (SUR_WEB and evenement.type == pygame.MOUSEBUTTONDOWN
                        and evenement.button == 1):
                    # Navigateur : rouvrir la boîte de saisie du navigateur
                    saisie["dialogue_web"] = True
                    continue
                if SUR_WEB and evenement.type == pygame.TEXTINPUT:
                    # Dans le navigateur, evenement.unicode reste vide : les caracteres
                    # tapés arrivent dans des événements TEXTINPUT séparés.
                    for caractere in evenement.text.lower():
                        if caractere in "0123456789lx-" and len(saisie["texte"]) < 16:
                            saisie["texte"] += caractere
                            saisie["erreur"] = None
                    continue
                if evenement.type == pygame.KEYDOWN:
                    touche = evenement.key
                    if touche == pygame.K_m:
                        action_demandee = ("menu", selection)
                    elif touche == pygame.K_BACKSPACE:
                        saisie["texte"] = saisie["texte"][:-1]
                        saisie["erreur"] = None
                    elif touche in (pygame.K_RETURN, pygame.K_KP_ENTER):
                        decode = decoder_code(saisie["texte"])
                        if decode is None:
                            saisie["erreur"] = ("Ce numéro ne ressemble pas à un numéro de "
                                                "labyrinthe (par exemple 17-483920).")
                        elif decode["libre"]:
                            action_demandee = ("niveau", NIVEAU_LIBRE, decode["graine"],
                                               (decode["largeur"], decode["hauteur"]), True)
                        else:
                            action_demandee = ("niveau", decode["niveau"], decode["graine"],
                                               None, True)
                    elif touche == pygame.K_v and evenement.mod & pygame.KMOD_CTRL:
                        # Ctrl+V : coller un numéro copié (on ne garde que ses caractères utiles)
                        if SUR_WEB:
                            # lecture asynchrone dans le navigateur : tâche de fond
                            asyncio.ensure_future(coller_du_presse_papiers_web(saisie))
                        else:
                            propre = "".join(c for c in (lire_presse_papiers() or "").upper()
                                             if c in "0123456789LX-")[:16]
                            if propre:
                                saisie["texte"] = propre
                                saisie["erreur"] = None
                            else:
                                saisie["erreur"] = ("Presse-papiers vide, ou sans numéro de "
                                                    "labyrinthe dedans.")
                    elif evenement.unicode and len(saisie["texte"]) < 16:
                        caractere = evenement.unicode.lower()
                        if caractere in "0123456789lx-":
                            saisie["texte"] += caractere
                            saisie["erreur"] = None

            elif mode == "favoris":
                items = items_favoris(progression)
                if confirmation_retirer is not None:
                    retirer = False
                    if evenement.type == pygame.KEYDOWN:
                        touche = evenement.key
                        if touche == pygame.K_o:
                            retirer = True
                        elif touche in (pygame.K_n, pygame.K_ESCAPE):
                            confirmation_retirer = None
                        elif touche in (pygame.K_LEFT, pygame.K_RIGHT):
                            confirmation_retirer = "oui" if confirmation_retirer == "non" else "non"
                        elif touche in (pygame.K_RETURN, pygame.K_KP_ENTER, pygame.K_SPACE):
                            if confirmation_retirer == "oui":
                                retirer = True
                            else:
                                confirmation_retirer = None
                    elif evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1:
                        _, bouton_non, bouton_oui = rectangles_confirmation()
                        if bouton_oui.collidepoint(evenement.pos):
                            retirer = True
                        elif bouton_non.collidepoint(evenement.pos):
                            confirmation_retirer = None
                    if retirer:
                        code = items[favoris_ui["index"]][0]
                        retirer_favori(progression, code)
                        favoris_ui["index"] = min(favoris_ui["index"], len(items) - 2)
                        confirmation_retirer = None
                elif evenement.type == pygame.KEYDOWN:
                    touche = evenement.key
                    if touche == pygame.K_m:
                        action_demandee = ("menu", selection)
                    elif items:
                        if touche == pygame.K_UP:
                            favoris_ui["index"] = max(0, favoris_ui["index"] - 1)
                        elif touche == pygame.K_DOWN:
                            favoris_ui["index"] = min(len(items) - 1, favoris_ui["index"] + 1)
                        elif touche in (pygame.K_RETURN, pygame.K_KP_ENTER):
                            decode = decoder_code(items[favoris_ui["index"]][0])
                            if decode["libre"]:
                                action_demandee = ("niveau", NIVEAU_LIBRE, decode["graine"],
                                                   (decode["largeur"], decode["hauteur"]), True)
                            else:
                                action_demandee = ("niveau", decode["niveau"], decode["graine"],
                                                   None, True)
                        elif touche in (pygame.K_j, pygame.K_DELETE):
                            confirmation_retirer = "non"
                        elif touche == pygame.K_d:
                            code, favori = items[favoris_ui["index"]]
                            notation = ouvrir_notation(code, favori, None)
                elif evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1 and items:
                    for i in range(favoris_ui["premier"],
                                   min(len(items), favoris_ui["premier"] + NB_FAVORIS_VISIBLES)):
                        rect = rectangle_item_favoris(i, favoris_ui["premier"])
                        if rect.collidepoint(evenement.pos):
                            favoris_ui["index"] = i
                            code = items[i][0]
                            x_code = rect.x + 8 + 132 + 16
                            rect_code = pygame.Rect(x_code, rect.y + 10,
                                                    polices["normale"].size(code)[0] + 4, 20)
                            if rect_code.collidepoint(evenement.pos):
                                action_demandee = ("copie", code, "favoris")
                            break

            elif mode == "copie":
                if evenement.type == pygame.KEYDOWN:
                    touche = evenement.key
                    if touche == pygame.K_ESCAPE:
                        retour = copie["retour"]
                        if retour == "jeu" and etat is not None and "pause_chrono" in etat:
                            # On était en pleine partie : on remet le chrono et le monstre
                            # exactement où ils étaient
                            decalage = maintenant - etat.pop("pause_chrono")
                            etat["debut"] += decalage
                            etat["prochain_pas_monstre"] += decalage
                            etat["message_jusqua"] += decalage
                            etat["secousse_jusqua"] += decalage
                        mode = retour
                    elif touche == pygame.K_m:
                        # M : revenir au menu (on abandonne la partie en pause, s'il y en a une)
                        if etat is not None and "pause_chrono" in etat:
                            etat.pop("pause_chrono")
                        action_demandee = ("menu", selection)
                    elif touche in (pygame.K_RETURN, pygame.K_KP_ENTER):
                        copie["selectionne"] = True
                    elif touche == pygame.K_c and evenement.mod & pygame.KMOD_CTRL:
                        if copier_dans_presse_papiers(copie["code"]):
                            copie["message"] = ("Copié dans le presse-papiers !", VERT,
                                                maintenant + 2500)
                        else:
                            copie["message"] = ("Copie impossible ici : note le numéro à la main.",
                                                ROUGE_ALERTE, maintenant + 4000)
                elif evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1:
                    if rectangle_bouton_copier().collidepoint(evenement.pos):
                        if copier_dans_presse_papiers(copie["code"]):
                            copie["message"] = ("Copié dans le presse-papiers !", VERT,
                                                maintenant + 2500)
                        else:
                            copie["message"] = ("Copie impossible ici : note le numéro à la main.",
                                                ROUGE_ALERTE, maintenant + 4000)
                    elif rectangle_code_copie(ecran, polices["grand"], copie["code"]).collidepoint(evenement.pos):
                        copie["selectionne"] = True

            elif mode == "jeu" and evenement.type in (pygame.MOUSEBUTTONDOWN, pygame.MOUSEMOTION,
                                                      pygame.MOUSEBUTTONUP):
                # Un clic sur le numéro du labyrinthe (bandeau ou écran de fin) ouvre
                # l'écran qui permet de le copier
                if (evenement.type == pygame.MOUSEBUTTONDOWN and evenement.button == 1
                        and not etat["bilan_affiche"]):
                    rect_code = rectangle_code_bandeau(etat, polices["normale"]) \
                        if etat["statut"] == "en_cours" else \
                        rectangle_ligne_centree(ecran, polices["normale"],
                                                f"Labyrinthe n° {etat['code']}",
                                                114 if etat["statut"] == "gagne" else 25)
                    if rect_code.collidepoint(evenement.pos):
                        if etat["statut"] == "en_cours":
                            etat["pause_chrono"] = maintenant
                        action_demandee = ("copie", etat["code"], "jeu")
                # La souris sert aussi aux commandes du rejeu animé
                if (etat["statut"] != "en_cours" and etat["bilan_affiche"]
                        and etat["bilan_vue"] == "rejeu"):
                    gerer_souris_rejeu(etat, evenement, maintenant)

            elif mode == "jeu" and evenement.type == pygame.KEYDOWN:
                touche = evenement.key
                dans_rejeu = (etat["statut"] != "en_cours" and etat["bilan_affiche"]
                              and etat["bilan_vue"] == "rejeu")
                if touche == pygame.K_j and etat["statut"] != "en_cours":
                    # J : mettre (ou changer) le cœur de favori, avec la difficulté ressentie
                    favori = progression.get("favoris", {}).get(etat["code"])
                    notation = ouvrir_notation(etat["code"], favori, etat)
                elif touche == pygame.K_m:
                    action_demandee = ("menu", selection_au_retour(etat))
                elif etat["statut"] == "en_cours":
                    if touche in TOUCHES_DEPLACEMENT:
                        dx, dy = TOUCHES_DEPLACEMENT[touche]
                        deplacer_joueur(etat, dx, dy)
                elif touche == pygame.K_r:
                    # Fin de niveau, gagné OU perdu : on rejoue le même niveau
                    # avec un NOUVEAU labyrinthe tiré au hasard
                    action_demandee = ("niveau", etat["niveau"], None)
                elif touche == pygame.K_l:
                    # Même niveau ET même labyrinthe (même graine) : pour s'améliorer
                    action_demandee = ("niveau", etat["niveau"], etat["graine"])
                elif touche == pygame.K_v:
                    # V : ouvrir le bilan (sur la vue "parcours") ou le refermer
                    etat["bilan_affiche"] = not etat["bilan_affiche"]
                    etat["bilan_vue"] = "parcours"
                elif touche == pygame.K_p and etat["libre"]:
                    action_demandee = ("reglage",)   # mode libre : retour aux réglages
                elif touche == pygame.K_f:
                    # F : le rejeu animé (touche F encore : retour à la vue "parcours")
                    if etat["bilan_affiche"] and etat["bilan_vue"] == "rejeu":
                        etat["bilan_vue"] = "parcours"
                    else:
                        etat["bilan_affiche"] = True
                        etat["bilan_vue"] = "rejeu"
                        demarrer_rejeu(etat, maintenant)
                # Touches propres au rejeu animé (elles ne servent que dans cette vue)
                elif dans_rejeu and touche in (pygame.K_RETURN, pygame.K_KP_ENTER):
                    basculer_pause_rejeu(etat, maintenant)
                elif dans_rejeu and touche == pygame.K_BACKSPACE:
                    demarrer_rejeu(etat, maintenant)
                elif dans_rejeu and touche == pygame.K_RIGHT:
                    changer_vitesse_rejeu(etat, 1.25)
                elif dans_rejeu and touche == pygame.K_LEFT:
                    changer_vitesse_rejeu(etat, 0.8)
                elif (etat["statut"] == "gagne" and touche == pygame.K_SPACE
                      and etat["niveau"] < NB_NIVEAUX):
                    action_demandee = ("niveau", etat["niveau"] + 1, None)

        # ---- Boîte de saisie du navigateur (écran « Entrer un numéro ») ----
        if mode == "saisie" and saisie.get("dialogue_web"):
            saisie["dialogue_web"] = False
            asyncio.ensure_future(demander_numero_web(saisie))

        # ---- Lancement d'un fondu au noir pour changer d'écran ----
        if action_demandee is not None and fondu is None:
            # Les niveaux verrouillés sont refusés... sauf quand on joue un numéro précis
            # (entrée à la main ou choisi dans les favoris)
            if (action_demandee[0] == "niveau" and len(action_demandee) == 3
                    and action_demandee[1] != NIVEAU_LIBRE
                    and action_demandee[1] > niveau_debloque_max(progression["termines"])):
                refus_jusqua = maintenant + 1200   # niveau verrouillé : on refuse
            else:
                fondu = {"phase": "sortie", "debut": maintenant, "action": action_demandee}

        # ---- Avancement du fondu ----
        if fondu is not None and maintenant - fondu["debut"] >= DUREE_FONDU:
            if fondu["phase"] == "sortie":
                # L'écran est tout noir : on change de scène, puis on rouvre
                action = fondu["action"]
                if action[0] == "niveau":
                    # Avec une graine donnée (touche L, favori ou numéro tapé), c'est un
                    # labyrinthe déjà joué
                    etat = creer_niveau(action[1], action[2], deja_joue=(action[2] is not None),
                                        reglages=reglages_libres,
                                        taille=action[3] if len(action) > 3 else None,
                                        par_code=action[4] if len(action) > 4 else False)
                    mode = "jeu"
                elif action[0] == "reglage":
                    etat_reglage = {"focus": 0, "glisse": None}
                    mode = "reglage"
                elif action[0] == "saisie":
                    saisie = {"texte": "", "erreur": None, "dialogue_web": SUR_WEB}
                    mode = "saisie"
                elif action[0] == "favoris":
                    favoris_ui = {"index": 0, "premier": 0, "apercus": {}, "grands": {}}
                    confirmation_retirer = None
                    mode = "favoris"
                elif action[0] == "copie":
                    copie = {"code": action[1], "retour": action[2],
                             "selectionne": False, "message": None}
                    mode = "copie"
                else:
                    if action[1] is not None:
                        selection = action[1]
                    mode = "menu"
                fondu = {"phase": "entree", "debut": maintenant, "action": None}
            else:
                fondu = None
                if mode == "jeu":
                    demarrer_chrono(etat, maintenant)   # la partie commence vraiment

        # ---- Mise à jour et affichage ----
        if mode == "jeu":
            etat["favori_existant"] = etat["code"] in progression.get("favoris", {})
            if fondu is None:
                mettre_a_jour_monstre(etat, maintenant)
            joueur = etat["joueur"]
            visibles = cases_visibles(etat["grille"], joueur["x"], joueur["y"], etat["rayon"])
            memoriser_cases(etat, visibles)   # on mémorise ce qu'on vient de voir (selon la mémoire)
            if fondu is None:
                mettre_a_jour_alerte(etat, visibles, maintenant)
            enregistrer_victoire(etat, progression)
            if (etat["statut"] != "en_cours" and etat["bilan_affiche"]
                    and etat["bilan_vue"] == "rejeu"):
                avancer_rejeu(etat, maintenant)      # l'horloge du rejeu avance
            mettre_a_jour_camera(etat)
            dessiner(ecran, monde, polices, etat, visibles, maintenant)
        elif mode == "reglage":
            dessiner_reglage(ecran, polices, reglages_libres, etat_reglage["focus"])
        elif mode == "saisie":
            dessiner_saisie(ecran, polices, saisie, maintenant)
        elif mode == "favoris":
            dessiner_favoris(ecran, polices, progression, favoris_ui,
                             confirmation_retirer, maintenant)
        elif mode == "copie":
            dessiner_copie(ecran, polices, copie, maintenant)
        else:
            message = None
            if message_menu is not None and maintenant < message_menu[2]:
                message = (message_menu[0], message_menu[1])
            dessiner_menu(ecran, polices, progression, selection, maintenant < refus_jusqua,
                          confirmation, message)

        if notation is not None:
            dessiner_notation(ecran, polices, notation)

        dessiner_fondu(ecran, voile_fondu, opacite_fondu(fondu, maintenant))
        pygame.display.flip()
        horloge.tick(60)
        await asyncio.sleep(0)   # indispensable dans le navigateur : rend la main


if __name__ == "__main__":
    asyncio.run(main())
