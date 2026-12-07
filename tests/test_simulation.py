"""Automated verification suite for UMP Oujda simulation deliverables."""
from pathlib import Path
import json
import openpyxl
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent


def test_excel_deliverable_structure():
    xlsx = ROOT / "UMP_Oujda_zones_entree_simulation.xlsx"
    assert xlsx.exists(), "UMP_Oujda_zones_entree_simulation.xlsx missing"
    wb = openpyxl.load_workbook(xlsx, data_only=False)
    expected_sheets = {
        "Groupes_zones",
        "Zones_individuelles",
        "Donnees_enveloppe",
        "Parametres_simulation",
        "Synthese_surfaces",
        "Parametres_a_completer",
    }
    assert expected_sheets.issubset(set(wb.sheetnames))

    df = pd.read_excel(xlsx, sheet_name="Zones_individuelles", engine="openpyxl")
    assert len(df) == 104, f"Expected 104 rooms, got {len(df)}"
    assert abs(df["Surface_sol_m2"].sum() - 2220.0) < 1e-6
    assert (df["Hauteur_m"] == 3.2).all()

    chambres = df[df["Type_piece"] == "Chambre"]
    assert len(chambres) == 100
    assert (chambres["Nb_occupants"] == 2).all()
    assert chambres["Systeme_refroidissement"].str.lower().str.contains("aucun|non climatis").all()


def test_weather_json_and_web_assets():
    w = json.loads((ROOT / "public" / "data" / "oujda-weather.json").read_text(encoding="utf-8"))
    assert len(w["hourly"]["t"]) == 8760
    assert len(w["monthly2025"]) == 12
    assert len(w["monthly2026"]) >= 11

    required_images = [
        "hero-render.webp",
        "site-map.webp",
        "rdc-revetement.webp",
        "rdc-electricite.webp",
        "etg2-menuiserie.webp",
        "etg2-electricite.webp",
        "facade-principale.webp",
        "facade-arriere.webp",
    ]
    for img in required_images:
        assert (ROOT / "public" / "plans" / img).exists(), f"Missing image {img}"


if __name__ == "__main__":
    test_excel_deliverable_structure()
    test_weather_json_and_web_assets()
    print("ALL TESTS PASSED")
