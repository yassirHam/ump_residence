"""
Générateur des livrables d'entrée de simulation pour le projet :
« Simulation numérique et évaluation des performances énergétiques dans le bâtiment »
Bâtiment Résidanat (R+2) — Université Mohammed Premier (UMP), Oujda, Maroc.

Génère :
1. UMP_Oujda_zones_entree_simulation.xlsx (6 feuilles réglementaires selon project.txt)
2. data/oujda_hourly_weather_2025.csv (8760 heures réelles ERA5 Oujda 34.6506N, -1.9092E)
3. Copie dans public/downloads/ pour téléchargement direct depuis le site web.
"""

from pathlib import Path
import json
import csv
import shutil
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
OUT_XLSX = ROOT / "UMP_Oujda_zones_entree_simulation.xlsx"
DOWNLOADS_DIR = ROOT / "public" / "downloads"
DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)

# Données de zonage exactes issues de project.txt (§2)
GROUPES_ZONES = [
    ("R.D.C", "Chambre", 20.0, "SUD", 12),
    ("R.D.C", "Chambre", 20.0, "NORD", 8),
    ("R.D.C", "Chambre", 20.0, "EST+SUD", 1),
    ("R.D.C", "Chambre", 20.0, "EST+NORD", 1),
    ("R.D.C", "Chambre", 20.0, "OUEST+SUD", 1),
    ("R.D.C", "Chambre", 20.0, "OUEST+NORD", 1),
    ("R.D.C", "Salle Etude", 57.5, "SUD", 2),
    ("R.D.C", "Salle Manger", 52.5, "NORD", 2),
    ("ETG 1", "Chambre", 20.0, "SUD", 20),
    ("ETG 1", "Chambre", 20.0, "NORD", 14),
    ("ETG 1", "Chambre", 20.0, "EST+SUD", 1),
    ("ETG 1", "Chambre", 20.0, "EST+NORD", 1),
    ("ETG 1", "Chambre", 20.0, "OUEST+SUD", 1),
    ("ETG 1", "Chambre", 20.0, "OUEST+NORD", 1),
    ("ETG 2", "Chambre", 20.0, "SUD", 20),
    ("ETG 2", "Chambre", 20.0, "NORD", 14),
    ("ETG 2", "Chambre", 20.0, "EST+SUD", 1),
    ("ETG 2", "Chambre", 20.0, "EST+NORD", 1),
    ("ETG 2", "Chambre", 20.0, "OUEST+SUD", 1),
    ("ETG 2", "Chambre", 20.0, "OUEST+NORD", 1),
]

HAUTEUR_ETAGE = 3.2  # m (exigence project.txt §2 & §11)

# Styles Excel professionnels
HEADER_FILL = PatternFill("solid", fgColor="13293D")
HEADER_FONT = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
SUBHEADER_FILL = PatternFill("solid", fgColor="E8EEF5")
SUBHEADER_FONT = Font(name="Calibri", size=10, bold=True, color="13293D")
TOTAL_FILL = PatternFill("solid", fgColor="D9E6F2")
TOTAL_FONT = Font(name="Calibri", size=11, bold=True, color="0B1D2E")
HYP_FILL = PatternFill("solid", fgColor="FFF8DB")
MISSING_FILL = PatternFill("solid", fgColor="FCE8E6")
DATA_FONT = Font(name="Calibri", size=10, color="1A1A1A")
THIN_BORDER = Border(
    left=Side(style="thin", color="D0D7DE"),
    right=Side(style="thin", color="D0D7DE"),
    top=Side(style="thin", color="D0D7DE"),
    bottom=Side(style="thin", color="D0D7DE"),
)


def style_table(ws, header_row=1):
    ws.views.sheetView[0].showGridLines = True
    for col in range(1, ws.max_column + 1):
        cell = ws.cell(row=header_row, column=col)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = THIN_BORDER
    for r in range(header_row + 1, ws.max_row + 1):
        for col in range(1, ws.max_column + 1):
            c = ws.cell(row=r, column=col)
            if c.font is None or c.font == Font():
                c.font = DATA_FONT
            c.border = THIN_BORDER
            if c.alignment is None or c.alignment == Alignment():
                c.alignment = Alignment(vertical="center", wrap_text=True)
    # Largeurs automatiques
    for col in range(1, ws.max_column + 1):
        max_len = 0
        for r in range(1, min(ws.max_row + 1, 130)):
            val = ws.cell(row=r, column=col).value
            if val is not None:
                s = str(val)
                if s.startswith("="):
                    s = "123456.78"
                max_len = max(max_len, min(len(s), 48))
        ws.column_dimensions[get_column_letter(col)].width = max(max_len + 3, 12)
    ws.freeze_panes = f"A{header_row + 1}"


def build_workbook():
    wb = openpyxl.Workbook()

    # =========================================================================
    # FEUILLE 1 : Groupes_zones
    # =========================================================================
    ws1 = wb.active
    ws1.title = "Groupes_zones"
    ws1.append([
        "Niveau", "Type_piece", "Surface_unitaire_m2", "Orientation", "Nombre_locaux",
        "Surface_totale_m2", "Hauteur_m", "Volume_total_m3", "Occupants_par_local",
        "Occupants_total", "Climatisation", "Statut_donnee"
    ])
    for idx, (niv, piece, surf, orient, nb) in enumerate(GROUPES_ZONES, start=2):
        occ_unit = 2 if piece == "Chambre" else (25 if piece == "Salle Etude" else 50)
        clim = "Non (chambre sans climatisation)" if piece == "Chambre" else "Oui (locaux collectifs CPS Lot I — affectation exacte à confirmer)"
        statut = "Donnée fournie (géométrie) / Hypothèse (occupation salles)" if piece != "Chambre" else "Donnée fournie"
        ws1.append([
            niv, piece, surf, orient, nb,
            f"=C{idx}*E{idx}",
            HAUTEUR_ETAGE,
            f"=F{idx}*G{idx}",
            occ_unit,
            f"=E{idx}*I{idx}",
            clim,
            statut,
        ])
    tot_r = len(GROUPES_ZONES) + 2
    ws1.append([
        "TOTAL", "104 locaux listés", None, "Toutes",
        f"=SUM(E2:E{tot_r-1})",
        f"=SUM(F2:F{tot_r-1})",
        HAUTEUR_ETAGE,
        f"=SUM(H2:H{tot_r-1})",
        None,
        "200 résidents chambres (salles non additives)",
        "0 chambre climatisée",
        "Calculée",
    ])
    style_table(ws1)
    for col in range(1, ws1.max_column + 1):
        c = ws1.cell(row=tot_r, column=col)
        c.fill = TOTAL_FILL
        c.font = TOTAL_FONT

    # =========================================================================
    # FEUILLE 2 : Zones_individuelles (104 locaux Z001 à Z104)
    # =========================================================================
    ws2 = wb.create_sheet("Zones_individuelles")
    ws2.append([
        "ID_zone", "Niveau", "Type_piece", "Surface_sol_m2", "Hauteur_m", "Volume_m3",
        "Orientation", "Nb_occupants", "Occ_additif_batiment",
        "Surface_mur_ext_NORD_m2", "Surface_mur_ext_SUD_m2", "Surface_mur_ext_EST_m2", "Surface_mur_ext_OUEST_m2",
        "Surface_vitree_NORD_m2", "Surface_vitree_SUD_m2", "Surface_vitree_EST_m2", "Surface_vitree_OUEST_m2",
        "Surface_toiture_m2", "Surface_plancher_sol_m2", "Type_paroi",
        "Systeme_chauffage", "Systeme_refroidissement", "Ventilation",
        "Source_donnee", "Statut_donnee"
    ])
    z_num = 1
    for niv, piece, surf, orient, nb in GROUPES_ZONES:
        for _ in range(nb):
            zid = f"Z{z_num:03d}"
            row_i = z_num + 1
            is_chambre = (piece == "Chambre")
            occ = 2 if is_chambre else (25 if piece == "Salle Etude" else 50)
            additif = "Oui" if is_chambre else "Non"

            # Surfaces murs et vitrages par orientation : NE PAS INVENTER (project.txt §11)
            # Pour les façades non exposées on indique 0 ; pour les façades exposées on laisse vide (à compléter sur plans cotés)
            expos = [o.strip() for o in orient.split("+")]
            mur_n = None if "NORD" in expos else 0.0
            mur_s = None if "SUD" in expos else 0.0
            mur_e = None if "EST" in expos else 0.0
            mur_o = None if "OUEST" in expos else 0.0

            # Note : Les plans P001/P003 indiquent 1×F1 (2.08 m²) + 1×P1 (1.98 m²) = 4.06 m² sur la façade principale des chambres,
            # mais l'exigence §11 interdit d'inventer la répartition par orientation (notamment pour les chambres d'angle et salles).
            vit_n = None if "NORD" in expos else 0.0
            vit_s = None if "SUD" in expos else 0.0
            vit_e = None if "EST" in expos else 0.0
            vit_o = None if "OUEST" in expos else 0.0

            toit = surf if niv == "ETG 2" else 0.0
            sol = surf if niv == "R.D.C" else 0.0

            paroi = "Double cloison 8+8T + laine de roche (R>=1.60)"
            if niv == "ETG 2":
                paroi += " + Toiture-terrasse isolée (R>=1.75)"
            elif niv == "R.D.C":
                paroi += " + Dallage RDC sur terre-plein"

            chauf = "Aucun (à confirmer)" if is_chambre else "PAC air/air réversible (CPS Lot I, COP hyp.=3.6)"
            refroid = "Aucun (chambre non climatisée)" if is_chambre else "Split/Gainable collectif (CPS Lot I, EER hyp.=3.2)"
            vent = "VMC mécanique (CPS Lot I) + infiltration" if is_chambre else "Caisson air neuf 1500 m3/h + VMC (CPS Lot I)"
            source = "project.txt & CPS" if is_chambre else "project.txt, CPS & hypo de consmm.xlsx (occ. hyp.)"
            statut = "Donnée fournie (murs/vitrages par orientation à compléter)"

            ws2.append([
                zid, niv, piece, surf, HAUTEUR_ETAGE, f"=D{row_i}*E{row_i}",
                orient, occ, additif,
                mur_n, mur_s, mur_e, mur_o,
                vit_n, vit_s, vit_e, vit_o,
                toit, sol, paroi,
                chauf, refroid, vent,
                source, statut
            ])
            z_num += 1

    style_table(ws2)
    # Mettre en évidence les cellules à compléter (None) dans colonnes J..Q
    for r in range(2, ws2.max_row + 1):
        for col in range(10, 18):
            c = ws2.cell(row=r, column=col)
            if c.value is None:
                c.fill = MISSING_FILL

    # =========================================================================
    # FEUILLE 3 : Donnees_enveloppe
    # =========================================================================
    ws3 = wb.create_sheet("Donnees_enveloppe")
    ws3.append(["Catégorie", "Composant", "Composition_ou_spec", "Valeur", "Unité", "Source", "Statut", "Observations"])
    enveloppe_rows = [
        ("Géométrie", "Surface de référence totale (revêtements sols)", "Granito blanc 2000 + gris 1278 + antidérapant 329 + compacto 298", 3905.0, "m²", "CPS BPU / Donnees_Thermiques", "Calculée", "Ne pas confondre avec les 2 220 m² des 104 locaux listés"),
        ("Géométrie", "Surface des 104 locaux zonés", "100 chambres (2000) + 2 salles d'étude (115) + 2 salles à manger (105)", 2220.0, "m²", "project.txt §2", "Donnée fournie", "Périmètre du zonage actif"),
        ("Géométrie", "Hauteur sous plafond par niveau", "RDC + ETG 1 + ETG 2 (total 9,6 m)", 3.2, "m", "project.txt & Zonages.xlsx", "Donnée fournie", "Donnees_Thermiques cite 3,0 m indicatif sous dalle"),
        ("Murs extérieurs", "Surface murs extérieurs double cloison", "Enduit ext. + brique 8T + laine de roche + brique 8T + enduit int.", 2785.0, "m²", "CPS BPU Prix 32", "Donnée fournie", "Double cloison sur façades"),
        ("Murs extérieurs", "Résistance thermique minimale isolant murs", "Panneau semi-rigide laine de roche certifié ACERMI", 1.60, "m².K/W", "CPS Prix 32", "Donnée fournie", "Calculer U_mur complet avec Rsi, Rse et toutes les couches"),
        ("Murs", "Murs en agglomérés béton 20 cm", "Agglomérés creux béton vibré 200 mm + enduits", 1719.0, "m²", "CPS BPU", "Donnée fournie", "Murs porteurs / refends / annexes"),
        ("Toiture", "Surface toiture-terrasse isolée", "Forme pente 50mm + chape 20mm + pare-vapeur + isolant + SBS + dalots 40mm", 1381.0, "m²", "CPS BPU Prix 51", "Donnée fournie", "Exposition directe au-dessus de ETG 2"),
        ("Toiture", "Résistance thermique minimale isolant toiture", "Panneaux isolants rigides laine minérale (ACERMI)", 1.75, "m².K/W", "CPS Prix 51", "Donnée fournie", "Calculer U_toit complet avec Rsi, Rse et toutes les couches"),
        ("Plancher bas", "Surface dallage RDC sur terre-plein", "Hérissonnage 20 cm + béton armé B25 13 cm + mortier 5-6 cm + revêtement", 1047.0, "m²", "CPS BPU Prix 9-10", "Donnée fournie", "En contact avec le sol au RDC"),
        ("Planchers interm.", "Plancher corps creux 15+5 cm", "Hourdis béton 15 cm + dalle compression 5 cm", 2780.0, "m²", "CPS BPU", "Donnée fournie", "Planchers entre niveaux"),
        ("Planchers interm.", "Plancher corps creux 20+5 cm", "Hourdis béton 20 cm + dalle compression 5 cm (grandes portées)", 88.0, "m²", "CPS BPU", "Donnée fournie", "Zones de grandes portées"),
        ("Vitrages", "Surface vitrée retenue pour le modèle", "Menuiserie PVC double vitrage (F1, F2, F3, P1, P2 — 336 unités)", 480.0, "m²", "project.txt §5 & CPS BPU", "Donnée fournie", "ÉCART SIGNALÉ : somme détaillée = 488,32 m² ; cartouche plans = 483,98 m²"),
        ("Vitrages", "Coefficient thermique fenêtre Uw", "Menuiserie PVC double vitrage RAL 7012", 1.5, "W/(m².K)", "CPS Prix 82 p.85", "Donnée fournie", "Inclut cadre PVC + vitrage"),
        ("Vitrages", "Coefficient thermique vitrage Ug", "Double vitrage isolant", 1.1, "W/(m².K)", "CPS Prix 82 p.85", "Donnée fournie", "Centre de vitrage"),
        ("Protections solaires", "Brise-soleil / Lamelles verticales façade", "Lamelles elliptiques 15°–60° (250 m² métal au CPS / 2250 ml bois sur plans)", 250.0, "m²", "CPS vs Plans P007", "Donnée fournie", "Écart matériau/unité entre CPS et plans"),
        ("Portes", "Portes bois intérieures et CF 1h (PB1–PB6 CF)", "170 portes bois isoplanes/humides/CF 1h", 349.36, "m²", "Plans P001-P007", "Calculée", "PB2 = 116 portes (chambres & annexes)"),
        ("Portes", "Blocs portes métalliques isolées (PM)", "Acier 65 mm isolé laine de roche (Ud = 1,2–1,6 W/m².K)", 8.0, "m²", "CPS BPU", "Donnée fournie", "Locaux techniques / TGBT"),
    ]
    for r in enveloppe_rows:
        ws3.append(list(r))
    style_table(ws3)

    # =========================================================================
    # FEUILLE 4 : Parametres_simulation
    # =========================================================================
    ws4 = wb.create_sheet("Parametres_simulation")
    ws4.append(["Catégorie", "Paramètre", "Valeur", "Unité", "Source", "Statut", "Commentaire"])
    params_rows = [
        ("Localisation", "Ville / Pays", "Oujda, Maroc", "—", "CPS / project.txt", "Donnée fournie", "Campus UMP Oujda"),
        ("Localisation", "Latitude", 34.6506, "°N", "Zonages.xlsx (34°39'02\"N)", "Donnée fournie", "Station WMO 60115 Oujda-Angads à proximité"),
        ("Localisation", "Longitude", -1.9092, "°E", "Zonages.xlsx (1°54'33\"O)", "Donnée fournie", "Région de l'Oriental"),
        ("Localisation", "Altitude", 613, "m", "Zonages.xlsx", "Donnée fournie", "Climat semi-aride continental"),
        ("Localisation", "Zone climatique RTCM", "Z2 (Donnees_Thermiques) / Z3 (Zonages.xlsx)", "—", "Classeurs sources", "Hypothèse", "Écart à confirmer selon arrêté RTCM"),
        ("Géométrie", "Hauteur sous plafond par niveau", 3.2, "m", "project.txt §2", "Donnée fournie", "3 niveaux (RDC, ETG 1, ETG 2)"),
        ("Géométrie", "Surface vitrée totale retenue", 480.0, "m²", "project.txt §5", "Donnée fournie", "vs 488,32 m² détaillé"),
        ("Occupation", "Occupants par chambre", 2, "pers/chambre", "project.txt §3", "Donnée fournie", "200 résidents au total dans les 100 chambres"),
        ("Occupation", "Apport sensible par occupant", 70.0, "W/pers", "hypo de consmm.xlsx (ISO 7730)", "Hypothèse", "Activité sédentaire"),
        ("Occupation", "Apport latent par occupant", 45.0, "W/pers", "hypo de consmm.xlsx (ISO 7730)", "Hypothèse", "Activité sédentaire"),
        ("CVC", "Climatisation des chambres", "Non", "—", "project.txt §4 & CPS BPU", "Donnée fournie", "Aucune clim dans les 100 chambres ; 20 appareils collectifs"),
        ("CVC", "COP nominal chauffage (PAC)", 3.6, "—", "hypo de consmm.xlsx (CPS A+)", "Hypothèse", "Locaux collectifs réversibles uniquement"),
        ("CVC", "EER nominal refroidissement", 3.2, "—", "hypo de consmm.xlsx (CPS A++)", "Hypothèse", "Locaux collectifs uniquement"),
        ("Consignes", "Consigne chauffage (locaux collectifs)", 20.0, "°C", "Standard confort thermique", "Hypothèse", "À confirmer avec le maître d'ouvrage"),
        ("Consignes", "Consigne refroidissement (locaux collectifs)", 26.0, "°C", "Standard RTCM / confort été", "Hypothèse", "Non appliquée aux chambres (évolution libre)"),
        ("Ventilation", "Débit total VMC (6 caissons)", 5416.0, "m³/h", "CPS Lot I Prix 163-165", "Donnée fournie", "2x1008 + 2x900 + 2x800 m³/h (24h/24 hyp.)"),
        ("Ventilation", "Débit air neuf locaux collectifs (2 caissons)", 3000.0, "m³/h", "CPS Lot I Prix 171", "Donnée fournie", "2x1500 m³/h (12h/j hyp.)"),
        ("Infiltration", "Taux d'infiltration d'air", 0.35, "vol/h (ACH)", "Construction neuve PVC DV", "Hypothèse", "À affiner par test d'étanchéité ou norme"),
        ("Climat", "Source météo horaire 8760h", "ERA5 Oujda 2025 + suivi 2026 Infoclimat 60115", "—", "data/oujda_hourly_weather_2025.csv", "Donnée fournie", "Température, GHI, DNI, DHI, HR, vent"),
        ("Horaires", "Profil occupation chambres", "18h–08h semaine ; 14h/j moyen", "h/j", "hypo de consmm.xlsx", "Hypothèse", "Profil horaire documenté dans le simulateur"),
        ("Horaires", "Profil salles d'étude", "08h–22h (pic 8h/j éq.)", "h/j", "hypo de consmm.xlsx", "Hypothèse", "Occupation non additive aux 200 résidents"),
        ("Horaires", "Profil salles à manger", "07h-09h, 12h-14h, 19h-21h (3h/j éq.)", "h/j", "hypo de consmm.xlsx", "Hypothèse", "Occupation non additive aux 200 résidents"),
    ]
    for r in params_rows:
        ws4.append(list(r))
    style_table(ws4)
    for r in range(2, ws4.max_row + 1):
        if ws4.cell(row=r, column=6).value == "Hypothèse":
            for col in range(1, ws4.max_column + 1):
                ws4.cell(row=r, column=col).fill = HYP_FILL

    # =========================================================================
    # FEUILLE 5 : Synthese_surfaces
    # =========================================================================
    ws5 = wb.create_sheet("Synthese_surfaces")
    ws5.append(["Synthèse par niveau", "Nb_locaux", "Surface_totale_m2", "Volume_total_m3", "Part_surface_zonee"])
    ws5.append(["R.D.C", '=COUNTIF(Zones_individuelles!B:B,"R.D.C")', '=SUMIF(Zones_individuelles!B:B,"R.D.C",Zones_individuelles!D:D)', '=SUMIF(Zones_individuelles!B:B,"R.D.C",Zones_individuelles!F:F)', "=C2/$C$5"])
    ws5.append(["ETG 1", '=COUNTIF(Zones_individuelles!B:B,"ETG 1")', '=SUMIF(Zones_individuelles!B:B,"ETG 1",Zones_individuelles!D:D)', '=SUMIF(Zones_individuelles!B:B,"ETG 1",Zones_individuelles!F:F)', "=C3/$C$5"])
    ws5.append(["ETG 2", '=COUNTIF(Zones_individuelles!B:B,"ETG 2")', '=SUMIF(Zones_individuelles!B:B,"ETG 2",Zones_individuelles!D:D)', '=SUMIF(Zones_individuelles!B:B,"ETG 2",Zones_individuelles!F:F)', "=C4/$C$5"])
    ws5.append(["TOTAL NIVEAUX", "=SUM(B2:B4)", "=SUM(C2:C4)", "=SUM(D2:D4)", "=SUM(E2:E4)"])
    ws5.append([])
    ws5.append(["Synthèse par type de local", "Nb_locaux", "Surface_totale_m2", "Volume_total_m3", "Part_surface_zonee"])
    ws5.append(["Chambre", '=COUNTIF(Zones_individuelles!C:C,"Chambre")', '=SUMIF(Zones_individuelles!C:C,"Chambre",Zones_individuelles!D:D)', '=SUMIF(Zones_individuelles!C:C,"Chambre",Zones_individuelles!F:F)', "=C8/$C$11"])
    ws5.append(["Salle Etude", '=COUNTIF(Zones_individuelles!C:C,"Salle Etude")', '=SUMIF(Zones_individuelles!C:C,"Salle Etude",Zones_individuelles!D:D)', '=SUMIF(Zones_individuelles!C:C,"Salle Etude",Zones_individuelles!F:F)', "=C9/$C$11"])
    ws5.append(["Salle Manger", '=COUNTIF(Zones_individuelles!C:C,"Salle Manger")', '=SUMIF(Zones_individuelles!C:C,"Salle Manger",Zones_individuelles!D:D)', '=SUMIF(Zones_individuelles!C:C,"Salle Manger",Zones_individuelles!F:F)', "=C10/$C$11"])
    ws5.append(["TOTAL TYPES", "=SUM(B8:B10)", "=SUM(C8:C10)", "=SUM(D8:D10)", "=SUM(E8:E10)"])
    ws5.append([])
    ws5.append(["Rappel Surface de référence bâtiment (BPU)", None, 3905.0, None, "=C11/C13"])
    style_table(ws5)
    for r in (5, 11):
        for col in range(1, 6):
            ws5.cell(row=r, column=col).fill = TOTAL_FILL
            ws5.cell(row=r, column=col).font = TOTAL_FONT
    for col in range(1, 6):
        ws5.cell(row=7, column=col).fill = HEADER_FILL
        ws5.cell(row=7, column=col).font = HEADER_FONT
    for r in (2, 3, 4, 5, 8, 9, 10, 11, 13):
        ws5.cell(row=r, column=5).number_format = "0.0%"

    # =========================================================================
    # FEUILLE 6 : Parametres_a_completer
    # =========================================================================
    ws6 = wb.create_sheet("Parametres_a_completer")
    ws6.append(["Priorité", "Paramètre manquant", "Impact sur la simulation", "Où trouver / comment obtenir", "Statut actuel"])
    missing_rows = [
        ("Haute", "Surfaces de murs extérieurs par orientation et par zone", "Calcul exact des pertes par transmission Q_trans de chaque local", "Plans architecturaux cotés (DWG/PDF avec échelle) — absents des plans P001-P007", "À compléter"),
        ("Haute", "Surfaces vitrées par orientation et par zone (notamment chambres d'angle et salles)", "Calcul des apports solaires Q_solaire et pertes vitrages (règle totale = 480 m²)", "Plans menuiserie cotés + réconciliation 480 vs 488,32 m²", "À compléter"),
        ("Haute", "Facteur solaire des vitrages (g / SHGC) et facteur d'ombrage des brise-soleil", "Dimensionnement des apports solaires été/hiver (forte sensibilité à Oujda)", "Fiche technique menuiserie PVC Prix 82 + étude lamelles P007", "Hypothèse temporaire"),
        ("Haute", "Épaisseurs exactes et conductivités λ des briques 8T, enduits, hourdis et dallage", "Calcul réglementaire de U_mur, U_toit et U_plancher (ne pas utiliser R_isolant seul)", "Fiches techniques matériaux CPS / norme NM ISO 6946", "Hypothèse temporaire"),
        ("Moyenne", "Affectation exacte des 20 climatiseurs (16 splits + 4 gainables) aux locaux collectifs", "Répartition des consommations froid/chaud entre lecture, réfectoires, cuisine, bureaux", "Plans CVC détaillés (Lot I) / confirmation bureau d'études", "À confirmer"),
        ("Moyenne", "Capacité thermique intérieure C_th par zone", "Amortissement thermique et évolution horaire de T_int (méthode d'Euler)", "Calcul à partir des masses surfaciques (béton, briques, granito)", "Hypothèse temporaire"),
        ("Moyenne", "Taux d'infiltration (ACH) et débits VMC exacts par local", "Calcul des pertes de renouvellement d'air Q_vent", "Plans VMC Lot I + hypothèse étanchéité menuiseries PVC", "Hypothèse temporaire"),
        ("Moyenne", "Profils horaires détaillés (semaine, week-end, vacances universitaires)", "Réalisme de la consommation annuelle et des apports internes", "Calendrier universitaire UMP Oujda & règlement résidence", "Hypothèse temporaire"),
        ("Moyenne", "Équipements réels de la cuisine collective et de la chambre froide", "Représentent ~14% (31,4 MWh/an) du bilan préliminaire (actuellement placeholders)", "Liste d'équipements du maître d'ouvrage (hors pré-installations Prix 48)", "Placeholder"),
        ("Basse", "Confirmation zone climatique RTCM (Z2 vs Z3) et nombre exact de CESI (1x500L vs 2x500L)", "Conformité réglementaire RTCM et couverture solaire ECS", "CPS Lot Plomberie & arrêté RTCM Oujda", "Écart signalé"),
    ]
    for r in missing_rows:
        ws6.append(list(r))
    style_table(ws6)
    for r in range(2, ws6.max_row + 1):
        prio = ws6.cell(row=r, column=1).value
        if prio == "Haute":
            ws6.cell(row=r, column=1).fill = MISSING_FILL
        elif prio == "Moyenne":
            ws6.cell(row=r, column=1).fill = HYP_FILL

    wb.save(OUT_XLSX)
    shutil.copy2(OUT_XLSX, DOWNLOADS_DIR / OUT_XLSX.name)
    print(f"Generated {OUT_XLSX} and copied to {DOWNLOADS_DIR / OUT_XLSX.name}")


def build_weather_csv():
    src_json = ROOT / "data" / "oujda_hourly_2025.json"
    out_csv = ROOT / "data" / "oujda_hourly_weather_2025.csv"
    if not src_json.exists():
        print("Weather JSON missing, skipping CSV export.")
        return
    d = json.loads(src_json.read_text(encoding="utf-8"))
    h = d["hourly"]
    with open(out_csv, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["timestamp", "T_ext_C", "RH_pct", "GHI_W_m2", "DNI_W_m2", "DHI_W_m2", "Wind_kmh"])
        for i in range(len(h["time"])):
            w.writerow([
                h["time"][i],
                h["temperature_2m"][i],
                h["relative_humidity_2m"][i],
                h["shortwave_radiation"][i],
                h["direct_normal_irradiance"][i],
                h["diffuse_radiation"][i],
                h["wind_speed_10m"][i],
            ])
    shutil.copy2(out_csv, DOWNLOADS_DIR / out_csv.name)
    print(f"Generated {out_csv} ({len(h['time'])} hours) and copied to downloads.")


if __name__ == "__main__":
    build_workbook()
    build_weather_csv()
