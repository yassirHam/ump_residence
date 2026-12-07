#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
demarrage_simulation_UMP_Oujda.py
=================================
Script de préparation et de vérification des données d'entrée pour la simulation
énergétique prévisionnelle du Bâtiment Résidanat (R+2) — UMP Oujda, Maroc.

Conforme aux exigences de project.txt (§8.B & §11) :
- Lit le classeur Excel : UMP_Oujda_zones_entree_simulation.xlsx
- Vérifie la présence exacte des 104 locaux individuels (Z001 à Z104)
- Vérifie la surface totale du zonage listé (2 220 m²) distincte de la surface de référence (3 905 m²)
- Vérifie la hauteur sous plafond uniforme de 3,2 m
- Vérifie l'occupation de 2 personnes par chambre (200 occupants dans les 100 chambres)
- Vérifie qu'aucune chambre n'est affectée à un système de climatisation
- Calcule les volumes des zones (V = S × h)
- Identifie et recense les cellules manquantes (surfaces murs/vitrages par orientation)
- Génère une synthèse par niveau et par type de local
- Exporte les tableaux préparés au format CSV dans outputs_preparation/

IMPORTANT : Ce script ne calcule pas de résultats énergétiques définitifs tant que
les surfaces de murs et vitrages par orientation ne sont pas renseignées.
"""

from pathlib import Path
import sys
import numpy as np
import pandas as pd


FICHIER_ENTREE = Path("UMP_Oujda_zones_entree_simulation.xlsx")
DOSSIER_SORTIE = Path("outputs_preparation")


def verifier_donnees(df_zones: pd.DataFrame) -> dict:
    """Exécute tous les contrôles de cohérence exigés par le cahier des charges."""
    erreurs = []
    avertissements = []

    # 1. Vérifier le nombre exact de locaux (104)
    nb_locaux = len(df_zones)
    if nb_locaux != 104:
        erreurs.append(f"Nombre de locaux attendu = 104, trouvé = {nb_locaux}")

    # 2. Vérifier la surface totale du zonage listé (2 220 m²)
    surface_totale = float(df_zones["Surface_sol_m2"].sum())
    if not np.isclose(surface_totale, 2220.0, atol=1e-3):
        erreurs.append(f"Surface zonée attendue = 2 220,0 m², trouvée = {surface_totale:.2f} m²")

    # 3. Vérifier les hauteurs de 3,2 m sur tous les locaux
    hauteurs_invalides = df_zones[~np.isclose(df_zones["Hauteur_m"], 3.2, atol=1e-4)]
    if len(hauteurs_invalides) > 0:
        erreurs.append(f"{len(hauteurs_invalides)} local(aux) avec une hauteur différente de 3,2 m.")

    # 4. Vérifier l'occupation des chambres (100 chambres × 2 pers = 200 occupants)
    chambres = df_zones[df_zones["Type_piece"] == "Chambre"]
    nb_chambres = len(chambres)
    occ_chambres = int(chambres["Nb_occupants"].sum())
    if nb_chambres != 100:
        erreurs.append(f"Nombre de chambres attendu = 100, trouvé = {nb_chambres}")
    if (chambres["Nb_occupants"] != 2).any() or occ_chambres != 200:
        erreurs.append(f"Occupation chambres attendue = 2 pers/chambre (200 total), trouvé = {occ_chambres}")

    # 5. Vérifier l'absence stricte de climatisation dans les chambres
    clim_chambres = chambres[
        ~chambres["Systeme_refroidissement"].astype(str).str.lower().str.contains("aucun|non climatis")
    ]
    if len(clim_chambres) > 0:
        erreurs.append(
            f"ERREUR CRITIQUE : {len(clim_chambres)} chambre(s) affectée(s) à un système de climatisation !"
        )

    # 6. Recenser les cellules manquantes (murs et vitrages par orientation)
    cols_facade = [
        "Surface_mur_ext_NORD_m2", "Surface_mur_ext_SUD_m2",
        "Surface_mur_ext_EST_m2", "Surface_mur_ext_OUEST_m2",
        "Surface_vitree_NORD_m2", "Surface_vitree_SUD_m2",
        "Surface_vitree_EST_m2", "Surface_vitree_OUEST_m2",
    ]
    manquantes_par_col = {col: int(df_zones[col].isna().sum()) for col in cols_facade}
    total_manquantes = sum(manquantes_par_col.values())
    if total_manquantes > 0:
        avertissements.append(
            f"{total_manquantes} cellules de surfaces de façades/vitrages par orientation restent à compléter "
            f"à partir des plans cotés avant tout calcul énergétique définitif."
        )

    return {
        "nb_locaux": nb_locaux,
        "nb_chambres": nb_chambres,
        "surface_zonee_m2": surface_totale,
        "volume_total_m3": float(df_zones["Volume_m3"].sum()),
        "occupants_chambres": occ_chambres,
        "chambres_climatisees": len(clim_chambres),
        "manquantes_par_col": manquantes_par_col,
        "total_manquantes": total_manquantes,
        "erreurs": erreurs,
        "avertissements": avertissements,
    }


def main() -> int:
    if not FICHIER_ENTREE.exists():
        print(f"[ERREUR] Fichier introuvable : {FICHIER_ENTREE.resolve()}")
        return 1

    print("=" * 76)
    print("PRÉPARATION & VÉRIFICATION — SIMULATION ÉNERGÉTIQUE RÉSIDANAT UMP OUJDA")
    print("=" * 76)

    # Lecture des feuilles du classeur d'entrée avec openpyxl
    df_groupes = pd.read_excel(FICHIER_ENTREE, sheet_name="Groupes_zones", engine="openpyxl")
    df_zones = pd.read_excel(FICHIER_ENTREE, sheet_name="Zones_individuelles", engine="openpyxl")
    df_enveloppe = pd.read_excel(FICHIER_ENTREE, sheet_name="Donnees_enveloppe", engine="openpyxl")
    df_params = pd.read_excel(FICHIER_ENTREE, sheet_name="Parametres_simulation", engine="openpyxl")

    # Recalcul explicite du volume en Python (V = S × h) pour indépendance vis-à-vis du cache Excel
    df_zones["Volume_m3"] = np.round(df_zones["Surface_sol_m2"] * df_zones["Hauteur_m"], 2)

    rapport = verifier_donnees(df_zones)

    print(f"• Locaux recensés            : {rapport['nb_locaux']} (dont {rapport['nb_chambres']} chambres)")
    print(f"• Surface zonée active       : {rapport['surface_zonee_m2']:.1f} m² (vs 3 905 m² surface réf. BPU)")
    print(f"• Volume total zoné (h=3,2m) : {rapport['volume_total_m3']:.1f} m³")
    print(f"• Occupants (chambres)       : {rapport['occupants_chambres']} personnes (2 pers/chambre)")
    print(f"• Chambres climatisées       : {rapport['chambres_climatisees']} (conforme : 0)")
    print(f"• Cellules façades à saisir  : {rapport['total_manquantes']}")

    if rapport["erreurs"]:
        print("\n[ÉCHEC DES VÉRIFICATIONS]")
        for e in rapport["erreurs"]:
            print(f"  - {e}")
        return 2

    print("\n[OK] Toutes les vérifications structurelles et réglementaires sont VALIDÉES.")
    for a in rapport["avertissements"]:
        print(f"[INFO] {a}")

    # Génération des synthèses
    synthese_niveau = (
        df_zones.groupby("Niveau", as_index=False)
        .agg(
            Nb_locaux=("ID_zone", "count"),
            Surface_totale_m2=("Surface_sol_m2", "sum"),
            Volume_total_m3=("Volume_m3", "sum"),
        )
    )
    synthese_type = (
        df_zones.groupby("Type_piece", as_index=False)
        .agg(
            Nb_locaux=("ID_zone", "count"),
            Surface_totale_m2=("Surface_sol_m2", "sum"),
            Volume_total_m3=("Volume_m3", "sum"),
        )
    )
    df_manquantes = pd.DataFrame(
        [{"Colonne": k, "Cellules_manquantes": v} for k, v in rapport["manquantes_par_col"].items()]
    )

    print("\n--- Synthèse par niveau ---")
    print(synthese_niveau.to_string(index=False))
    print("\n--- Synthèse par type de local ---")
    print(synthese_type.to_string(index=False))

    # Export des tableaux préparés en CSV
    DOSSIER_SORTIE.mkdir(parents=True, exist_ok=True)
    df_zones.to_csv(DOSSIER_SORTIE / "zones_individuelles_104.csv", index=False, encoding="utf-8-sig")
    synthese_niveau.to_csv(DOSSIER_SORTIE / "synthese_par_niveau.csv", index=False, encoding="utf-8-sig")
    synthese_type.to_csv(DOSSIER_SORTIE / "synthese_par_type.csv", index=False, encoding="utf-8-sig")
    df_manquantes.to_csv(DOSSIER_SORTIE / "cellules_manquantes.csv", index=False, encoding="utf-8-sig")
    df_enveloppe.to_csv(DOSSIER_SORTIE / "donnees_enveloppe.csv", index=False, encoding="utf-8-sig")
    df_params.to_csv(DOSSIER_SORTIE / "parametres_simulation.csv", index=False, encoding="utf-8-sig")

    print(f"\n[EXPORT] 6 fichiers CSV préparés dans : {DOSSIER_SORTIE.resolve()}")
    print("[ARRÊT CONFORME] Aucun calcul énergétique définitif lancé tant que les données de façade sont incomplètes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
