# Thermal Zoning & Occupancy

Primary sources: `project.txt`, `Zonages.xlsx`, and `hypo de consmm.xlsx` (`Occupants` sheet).

## 1. Active-Room Zoning Specification (`project.txt`)

This is the authoritative room list for generating the **104 individual zones** (`Z001`–`Z104`) in `UMP_Oujda_zones_entree_simulation.xlsx`:

| Level | Room Type | Unit Area (m²) | Orientation | Count | Total Area (m²) | Ceiling Height (m) | Total Volume (m³) |
|---|---|---:|---|---:|---:|---:|---:|
| R.D.C | Chambre | 20.0 | SUD | 12 | 240.0 | 3.2 | 768.0 |
| R.D.C | Chambre | 20.0 | NORD | 8 | 160.0 | 3.2 | 512.0 |
| R.D.C | Chambre | 20.0 | EST+SUD | 1 | 20.0 | 3.2 | 64.0 |
| R.D.C | Chambre | 20.0 | EST+NORD | 1 | 20.0 | 3.2 | 64.0 |
| R.D.C | Chambre | 20.0 | OUEST+SUD | 1 | 20.0 | 3.2 | 64.0 |
| R.D.C | Chambre | 20.0 | OUEST+NORD | 1 | 20.0 | 3.2 | 64.0 |
| R.D.C | Salle Etude | 57.5 | SUD | 2 | 115.0 | 3.2 | 368.0 |
| R.D.C | Salle Manger | 52.5 | NORD | 2 | 105.0 | 3.2 | 336.0 |
| ETG 1 | Chambre | 20.0 | SUD | 20 | 400.0 | 3.2 | 1,280.0 |
| ETG 1 | Chambre | 20.0 | NORD | 14 | 280.0 | 3.2 | 896.0 |
| ETG 1 | Chambre | 20.0 | EST+SUD | 1 | 20.0 | 3.2 | 64.0 |
| ETG 1 | Chambre | 20.0 | EST+NORD | 1 | 20.0 | 3.2 | 64.0 |
| ETG 1 | Chambre | 20.0 | OUEST+SUD | 1 | 20.0 | 3.2 | 64.0 |
| ETG 1 | Chambre | 20.0 | OUEST+NORD | 1 | 20.0 | 3.2 | 64.0 |
| ETG 2 | Chambre | 20.0 | SUD | 20 | 400.0 | 3.2 | 1,280.0 |
| ETG 2 | Chambre | 20.0 | NORD | 14 | 280.0 | 3.2 | 896.0 |
| ETG 2 | Chambre | 20.0 | EST+SUD | 1 | 20.0 | 3.2 | 64.0 |
| ETG 2 | Chambre | 20.0 | EST+NORD | 1 | 20.0 | 3.2 | 64.0 |
| ETG 2 | Chambre | 20.0 | OUEST+SUD | 1 | 20.0 | 3.2 | 64.0 |
| ETG 2 | Chambre | 20.0 | OUEST+NORD | 1 | 20.0 | 3.2 | 64.0 |
| **TOTAL** | **100 Chambres + 2 Étude + 2 Manger** | — | — | **104** | **2,220.0** | **3.2** | **7,104.0** |

### Summary by Level (`project.txt`)
- **R.D.C**: 24 chambres (480 m²) + 2 salles d'étude (115 m²) + 2 salles à manger (105 m²) = **28 rooms, 700 m²** (in contact with ground slab).
- **ETG 1**: 38 chambres = **38 rooms, 760 m²** (intermediate floor).
- **ETG 2**: 38 chambres = **38 rooms, 760 m²** (directly exposed to roof-terrace).
- **Corner rooms** (2 facades exposed: `EST+SUD`, `EST+NORD`, `OUEST+SUD`, `OUEST+NORD`): 4 per floor = **12 corner bedrooms** total; must track exterior wall and glazing areas separately per facade orientation.

## 2. Extended Thermal Zone Grouping (`Zonages.xlsx`)

`Zonages.xlsx` (`Zonage` sheet) groups the full building program into **32 thermal zones** covering **124 rooms** and **2,825 m²** (excluding unquantified corridors; remaining difference to 3,905 m² is circulations, stairwells, and walls):
- **RDC (10 zones, `RDC-Z01` to `RDC-Z10`)**:
  - 4 corner bedrooms (`Z01`, `Z03`, `Z07`, `Z10`, 20 m² each)
  - 2 north blocks (`Z02`, `Z06`: 4 chambres + sanitaires + vestiaires, 6 rooms / 120 m² each)
  - 2 south blocks (`Z04`, `Z09`: 6 chambres sud, 120 m² each)
  - `Z05`: 2 salles d'étude sud + 2 locaux techniques (4 rooms, 230 m² listed)
  - `Z08`: 2 cafétéria/salles à manger nord + cuisine + chambre froide + sanitaires/vestiaires personnel (6 rooms, 315 m² listed)
- **ETG 1 (11 zones, `ETG1-Z01` to `ETG1-Z11`)**:
  - 4 corner bedrooms (`Z01`–`Z04`), `Z05` (4 chambres N + toilettes, 120 m²), `Z06` (7 chambres S, 140 m²), `Z07` (Couloir, area unlisted), `Z08` (6 chambres N + toilettes, 160 m²), `Z09` (6 chambres N, 120 m²), `Z10` (6 chambres S, 120 m²), `Z11` (6 chambres S, 120 m²).
- **ETG 2 (11 zones, `ETG2-Z01` to `ETG2-Z11`)**: Identical to ETG 1, directly below roof-terrace.

> Note: In `Zonages.xlsx`, ETG 1 and ETG 2 list 19 South bedrooms (7+6+6) + 16 North bedrooms (4+6+6) + 4 corner = 39 bedrooms if summed literally, whereas CPS, Plans P003/P005/P006, `Donnees_Thermiques`, `hypo de consmm.xlsx`, and `project.txt` all confirm **38 bedrooms per upper floor** (20 S + 14 N + 4 corner = 38; total = **100 bedrooms**). Use `project.txt` / CPS (100 bedrooms) as authoritative.

## 3. Occupancy & Metabolic Internal Gains (`hypo de consmm.xlsx` — `Occupants`)

All occupancy figures are **hypotheses** (CPS gives room counts, not bed/staff capacity). Sedentary metabolic rates per ISO 7730 / ASHRAE: **70 W/pers sensible**, **45 W/pers latent** (115 W/pers total).

| Zone | Rooms (CPS) | Occupants / Room (Hyp.) | Total Occupants | Sensible Gain (kW) | Latent Gain (kW) | Presence (h/day) | Additive to Building Total? |
|---|---:|---:|---:|---:|---:|---:|---|
| Chambres RDC | 24 | 2 | 48 | 3.36 | 2.16 | 14.0 | Yes |
| Chambres ETG 1 | 38 | 2 | 76 | 5.32 | 3.42 | 14.0 | Yes |
| Chambres ETG 2 | 38 | 2 | 76 | 5.32 | 3.42 | 14.0 | Yes |
| Salles de lecture (RDC) | 2 | 25 | 50 | 3.50 | 2.25 | 8.0 | No (same residents) |
| Réfectoires (RDC) | 2 | 50 | 100 | 7.00 | 4.50 | 3.0 | No (same residents) |
| Cuisine – personnel | 1 | 6 | 6 | 0.42 | 0.27 | 8.0 | Yes |
| **TOTAL (Additive)** | — | — | **206** | **14.42** | **9.27** | — | — |

- Average building-wide occupant gain density (over 3,905 m²): **3.69 W/m² sensible**, **2.37 W/m² latent**.
- Minor internal inconsistency in `hypo de consmm.xlsx`: `Hypothèses` cell `B25` reads `1.0 pers/chambre`, but the `Occupants` sheet and `project.txt` both use **2.0 pers/chambre** (retain **2 pers/chambre**).
- **Hourly schedules still required** (must be documented as hypotheses): weekday vs. weekend profiles, sleep hours, absence/holiday periods, study-room hours, dining-hall meal hours.
