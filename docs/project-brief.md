# Project Brief & Source Inventory

## 1. Study Overview

- **Title**: *Simulation numérique et évaluation des performances énergétiques dans le bâtiment* (Module: Efficacité énergétique)
- **Building**: Bâtiment Résidanat (R+2) — Extension du Complexe Sportif de l'Université Mohammed Premier (UMP), Oujda, Maroc
- **Project Stakeholders**:
  - Maître d'ouvrage: Université Mohammed Premier (UMP) d'Oujda
  - Architecte: Hacene Rachim (Cabinet HR, Oujda — plans dated Mars 2023)
- **Study Nature**: **Predictive design-phase simulation** (*simulation prévisionnelle en phase de conception*). The building is not yet constructed; no measured energy consumption data exists. Every input must be tagged as `donnée fournie`, `calculée`, or `hypothèse`.

## 2. Mandatory Modeling Rules (Non-Negotiable)

From `project.txt`:
1. **No AC in bedrooms**: The 100 bedrooms are **not** air-conditioned. Never assign cooling consumption to bedrooms.
2. **Ceiling height**: Use **3.2 m** per level across all 3 levels (RDC, ETG 1, ETG 2; total height 9.6 m).
3. **Glazed surface**: Use **480 m²** total glazed area in the model (per CPS BPU), while explicitly documenting the detailed plan/workbook discrepancy (488.32 m² calculated / 483.98 m² title block).
4. **Bedroom occupancy**: **2 occupants per bedroom** (200 residents across 100 bedrooms). Do not apply this automatically to study rooms or dining halls.
5. **Surface separation**: Never confuse the **2,220 m²** listed active-room zoning area (104 rooms) with the **3,905 m²** total building reference floor area (sum of floor finishes including corridors, sanitary blocks, technical rooms, and kitchen).
6. **Complete U-value calculation**: Never use insulation resistance alone as total wall/roof resistance; include $R_{si}$, $R_{se}$, and every material layer ($R = e / \lambda$).
7. **No invented facade areas**: Do not fabricate exterior wall or window areas per orientation; flag missing geometric inputs clearly.
8. **Separation of assumptions**: Keep hypotheses clearly separated from extracted CPS/plan data.
9. **Thermal vs. electrical energy**: Always distinguish building thermal demand ($\text{kWh}_{\text{th}}$) from system electrical consumption ($\text{kWh}_{\text{el}}$).

## 3. Target Simulation Outputs

- Heating demand & cooling demand ($\text{kWh}_{\text{th}}$)
- Transmission heat losses ($Q_{\text{trans}}$) and ventilation/infiltration losses ($Q_{\text{vent}}$)
- Solar gains ($Q_{\text{solaire}}$) and internal gains ($Q_{\text{internes}}$)
- Electrical consumption by system and by end-use ($\text{kWh}_{\text{el}}$)
- Specific energy intensity ($\text{kWh}/\text{m}^2/\text{an}$)
- Indoor temperature evolution over time
- Comparison of energy-efficiency improvement scenarios

## 4. Planned Deliverables & 10-Step Workflow

### Core Files Specified in `project.txt`
1. **`UMP_Oujda_zones_entree_simulation.xlsx`** with at least 6 sheets:
   - `Groupes_zones` (grouped by level, room type, unit area, orientation, count)
   - `Zones_individuelles` (104 individual rooms `Z001`–`Z104` with geometry, orientation, occupancy, surfaces, systems, source, and data status)
   - `Donnees_enveloppe` (thermal envelope data from source workbook)
   - `Parametres_simulation` (location, 3.2 m height, 480 m² glazing, 2 pers/room, no bedroom AC, setpoints, ventilation, infiltration, schedules)
   - `Synthese_surfaces` (totals by level and room type)
   - `Parametres_a_completer` (explicit list of missing facade/hourly parameters)
2. **`demarrage_simulation_UMP_Oujda.py`** (commented in French; `pandas`, `numpy`, `openpyxl`):
   - Reads the Excel input file and validates 104 rooms, 2,220 m² zoned area, 3.2 m heights, bedroom occupancy, and absence of AC in bedrooms.
   - Computes zone volumes, identifies missing cells, generates zoning summary, and exports prepared CSV tables.
   - Does not compute final energy results while required inputs remain missing.

### 10-Step Progression
1. Examine source Excel workbooks and extract available data.
2. Generate simulation input workbook (`UMP_Oujda_zones_entree_simulation.xlsx`).
3. Generate Python preparation and validation script (`demarrage_simulation_UMP_Oujda.py`).
4. Explain how to complete missing parameters from architectural plans.
5. Integrate physical equations into Python.
6. Integrate hourly weather data (Oujda).
7. Build dynamic thermal zone model.
8. Integrate HVAC/lighting/equipment systems and compute consumptions.
9. Generate charts, tables, and annual results.
10. Compare energy-efficiency improvement scenarios.

## 5. Source Document Inventory (Workspace Root)

| File | Type / Content | Notes |
|---|---|---|
| `project.txt` | Full project specification (French, 418 lines) | Master requirements & 2026 Infoclimat weather link |
| `Donnees_Thermiques_Residanat_UMP_Oujda.xlsx` | 9 sheets: Dashboard, Location/Geometry, Walls, Floors, Roof, Windows, Doors, Spaces/Zoning | Primary envelope data extracted from CPS & Plans P001–P007 |
| `Zonages.xlsx` | 2 populated sheets: `Infos` (GPS, altitude, RTCM) & `Zonage` (32 thermal zones, 124 rooms, 2,825 m²) | Detailed thermal zone grouping |
| `hypo de consmm.xlsx` | 7 sheets: `Projet`, `Hypothèses`, `Éclairage`, `Climatisation`, `Équipements`, `Occupants`, `Synthèse` | Complete CPS equipment/lighting/HVAC inventory & 224.98 MWh/an preliminary estimate |
| `Feuille de calcul sans titre (6).xlsx` | Exact duplicate of `hypo de consmm.xlsx` | Identical SHA-256 (`8791acdd352ea768`) |
| `CPS.pdf` | Contractual Technical Specification (~151 pages, 74.8 MB) | BPU & technical descriptions already extracted into workbooks |
| `C.UMP_REP_Locaux Residence_JUIN_22-A0.pdf` | Plan **P001** — RDC: Revêtement, Menuiserie, Faux plafonds | Shows every F1/F2/F3/P1/P2 and PB1–PB6 opening on RDC |
| `C.UMP_REP_Locaux Residence_JUIN_22-A3.pdf` | Plan **P003** — 2ème Étage: Revêtement, Menuiserie, Faux plafonds | Typical upper floor layout (same geometry as 1er Étage) |
| `C.UMP_REP_Locaux Residence_JUIN_22-4.pdf` | Plan **P004** — RDC: Électricité, Plomberie | Lighting & plumbing layouts for RDC |
| `249_955965_C.UMP_REP_Locaux Residence_JUIN_22-4.pdf` | Exact duplicate of `...JUIN_22-4.pdf` | Identical SHA-256 (`eafa536790d41a2e`) |
| `C.UMP_REP_Locaux Residence_JUIN_22-5.pdf` | Plan **P005** — 1er Étage: Électricité, Plomberie | Lighting & plumbing layouts for R+1 |
| `C.UMP_REP_Locaux Residence_JUIN_22-6.pdf` | Plan **P006** — 2ème Étage: Électricité, Plomberie | Lighting & plumbing layouts for R+2 |
| `C.UMP_REP_Locaux Residence_JUIN_22-7.pdf` | Plan **P007** — Façades (Principale, Arrière, Gauche, Droite) | Elevations + vertical shading louvers (`Lamelles en bois`, 2,250 ml) |

> Note: Plan **P002** (1er Étage Revêtement/Menuiserie/Faux plafonds) is not present in the folder; R+1 shares the same floor-plan geometry as R+2 (Plan P003).
