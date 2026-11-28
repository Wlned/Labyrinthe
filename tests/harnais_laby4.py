# Harnais Python du test de non-régression : lit une demande JSON sur stdin
# et répond en JSON. Usage : python3 harnais_laby4.py <cmd> < demande.json
import json
import random
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import laby4 as L   # noqa: E402


def main():
    cmd = sys.argv[1]
    demande = json.loads(sys.stdin.read())
    if cmd == "grille":
        rng = random.Random(demande["graine"])
        g = L.generer_labyrinthe(demande["largeur"], demande["hauteur"],
                                 demande["trous"], rng)
        print(json.dumps(["".join(str(c) for c in ligne) for ligne in g]))
    elif cmd == "code":
        print(json.dumps(L.code_labyrinthe(demande["niveau"], demande["graine"])))
    elif cmd == "core":
        g = [list(ligne) for ligne in demande["grille"]]
        d = L.calculer_distances(g, tuple(demande["depart"]))
        print(json.dumps({
            "distances": {k[1] * 512 + k[0]: v for k, v in d.items()},
            "chemin": [list(c) for c in L.trouver_chemin(d, tuple(demande["cible"]))],
            "visibles": sorted(k[1] * 512 + k[0] for k in
                               L.cases_visibles(g, demande["centre"][0],
                                                demande["centre"][1],
                                                demande["rayon"])),
        }))
    elif cmd == "parametres":
        print(json.dumps(list(L.parametres_niveau(demande["niveau"]))))
    elif cmd == "sim":
        graine, niveau = demande["graine"], demande["niveau"]
        etat = L.creer_niveau(niveau, graine, False, None, None, False)
        rnd = random.Random(999)
        pas = 0
        directions = [(0, -1), (0, 1), (-1, 0), (1, 0)]
        while etat["statut"] == "en_cours" and pas < 20000:
            pas += 1
            jx, jy = etat["joueur"]["x"], etat["joueur"]["y"]
            options = [d for d in directions
                       if etat["grille"][jy + d[1]][jx + d[0]] == L.COULOIR]
            if not options:
                break
            dx, dy = options[L.entier_aleatoire(rnd, len(options))]
            L.deplacer_joueur(etat, dx, dy)
            if etat["monstre"]:
                etat["prochain_pas_monstre"] = 0
                etat["chrono_actif"] = True
            L.mettre_a_jour_monstre(etat, 1000 + pas * 600)
        print(json.dumps({
            "statut": etat["statut"],
            "joueur": [etat["joueur"]["x"], etat["joueur"]["y"]],
            "traceJoueur": [[c[0], c[1]] for c in etat["trace_joueur"]],
            "traceMonstre": [[c[0], c[1]] for c in etat["trace_monstre"]],
        }))
    else:
        raise SystemExit("commande inconnue : " + cmd)


main()
