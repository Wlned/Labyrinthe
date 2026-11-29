# LABYRINTHE

Jeu de labyrinthe en français : retrouve la sortie sans te faire attraper par le monstre.
Le brouillard de guerre cache les couloirs, le monstre rôde, et chaque labyrinthe a un
code partageable (compatible avec le fichier Python d'origine `laby4.py`).

## Jouer

Ouvre **[index.html](index.html)** : c'est le hub qui donne accès aux six façons de jouer.
Tout fonctionne par simple double-clic sur les fichiers (aucun serveur nécessaire), ou en
ligne sur GitHub Pages / Vercel.

| Monde | Fichier | Idée |
|---|---|---|
| Classique | [labyrinthe.html](labyrinthe.html) | Le jeu d'origine : 24 niveaux, favoris, codes de labyrinthes |
| Trésors | [tresors.html](tresors.html) | Ramasse toutes les pièces pour ouvrir la sortie (cadenas) |
| Secrets | [secrets.html](secrets.html) | Des faux murs fissurés barrent la sortie : traversée obligatoire |
| Chasse | [chasse.html](chasse.html) | Grands couloirs dégagés, mémoire courte, jusqu'à 4 monstres |
| Arène locale | [arene.html](arene.html) | 2 joueurs sur un clavier : course, ou coureur contre monstre |
| Défi en ligne | [defi.html](defi.html) | Course à deux par internet (WebRTC), départs synchronisés |

Raccourcis utiles : `M` retour au menu, `X` sons on/off, `F` favoris au menu,
`V` bilan du parcours (tous les monstres, y compris plusieurs) et `F` rejeu animé
en fin de niveau, touche `Suppr` au menu pour effacer la progression.

> Anti-cache : après chaque modification des fichiers `js/` ou `css/`, augmenter
> le numéro `?v=N` des balises `script`/`link` des pages HTML, ainsi que le
> « version N » affiché en pied de page d'accueil. Sinon, le navigateur peut
> continuer de servir les anciens fichiers.

## Structure du code

```
laby4.py            version Python d'origine (référence, inchangée)
labyrinthe.html     shell du monde Classique (page = script de démarrage seulement)
tresors.html        shell du monde Trésors
secrets.html        shell du monde Secrets
chasse.html         shell du monde Chasse
arene.html          arène locale à deux (autonome)
defi.html           défi en ligne (noyau + PeerJS + js/defi.js)
index.html          hub : cartes des mondes + progression
css/style.css       styles des pages et du hub
js/
  constantes.js     constantes (canvas, couleurs, paliers...)
  aleatoire.js      générateur pseudo-aléatoire (identique à Python)
  generation.js     génération + tressage + placement pièces/secrets
  niveaux.js        construction d'un niveau selon le monde actif
  progres.js        sauvegarde localStorage (progression, mondes, favoris, sons)
  logique.js        déplacements, monstres, pièces, secrets, fin de partie
  rendu.js          dessin (monde, lumière, confettis, vignette...)
  ecrans.js         menu, favoris, saisie de code, copie
  reglage.js        réglages du mode libre
  audio.js          sons WebAudio synthétisés (aucun fichier à charger)
  mondes.js         cadre « mondes » + helpers partagés
  monde-*.js        un fichier par monde (paramètres + variantes)
  principal.js      boucle de jeu, clavier/souris, enchaînement des écrans
  arene.js          logique de l'arène locale
  defi.js           couche réseau du défi (PeerJS) + écrans du défi
web/                version pygbag (Python compilé en WebAssembly)
.github/workflows/web.yml   publication pygbag + GitHub Pages
```

Les pages ne contiennent presque rien : un `<canvas>`, la feuille de style et la liste
des scripts à charger dans l'ordre (pas de modules ES, pour rester compatible
`file://`). Le monde joué dépend du fichier `js/monde-*.js` inclus par la page.

## Progression

Tout est stocké dans le navigateur (`localStorage`, clé `labyrinthe_progression`) :
niveaux terminés, records et étoiles par monde, favoris (code + difficulté ressentie),
réglages du mode libre, sons. Le monde Classique garde la même racine de sauvegarde que
la version pygbag : les deux versions partagent la progression.

## Ajouter un monde

1. Copier `js/monde-tresors.js` en `js/monde-monmonde.js` et changer `id`, `nom`,
   `couleur` et les paramètres (`nbNiveaux`, dimensions, monstres, pièces, secrets,
   seuils d'étoiles...). Tout hérite de `MONDE_PAR_DEFAUT` (voir `js/mondes.js`) :
   seuls les écarts au monde Classique sont à écrire.
2. Copier `tresors.html` en `monmonde.html`, adapter le `<title>` et remplacer
   `js/monde-tresors.js` par `js/monde-monmonde.js`.
3. Ajouter une carte dans `MONDES_HUB` (index.html) et, si besoin, une ligne au
   tableau ci-dessus.
4. Pour des mécaniques inédites : `js/generation.js` (préparation de la grille via
   `adapterGrilleAuMonde`) et `js/logique.js` (règles pendant la partie) sont les deux
   points d'extension.

## Le défi à deux

`defi.html` charge le noyau commun puis `js/defi.js`. Le noyau appelle des « hooks »
(`defiDisponible`, `dessinerEcranDefi`, `avancerDefi`...) seulement s'ils existent :
les pages solo ne connaissent rien au réseau. Le synchronisme des départs repose sur un
échange ping/pong qui estime l'écart d'horloges (médiane des 9 derniers).

## Limites connues et suites possibles

- Le défi à deux passe par PeerJS (serveur de signalement public) : sans internet, seul
  le mode hors ligne affiche un message clair.
- Trois joueurs et plus (WebRTC mesh) : envisagé mais non réalisé.
- L'arène locale ne connaît pas le brouillard de guerre (choix de lisibilité pour
  deux joueurs sur un écran).
