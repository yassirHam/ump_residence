# Building Envelope & Geometry

Primary sources: `Donnees_Thermiques_Residanat_UMP_Oujda.xlsx`, `Zonages.xlsx`, `hypo de consmm.xlsx`, Plans P001–P007, and `project.txt`.

## 1. Site & Global Geometry

| Parameter | Value | Unit | Source / Status |
|---|---:|---|---|
| Location | Commune d'Oujda, Préfecture Oujda-Angad, Oriental, Morocco | — | Extracted (CPS) |
| Site Position | North edge of UMP sports complex, longitudinal axis parallel to north road | — | Extracted (Plans) |
| Coordinates | `34° 39' 02" N, 1° 54' 33" W` (34.6506° N, -1.9092° E) | ° | `Zonages.xlsx` (`Infos`) |
| Altitude | 613 | m | `Zonages.xlsx` (`Infos`) |
| RTCM Climate Zone | **Discrepancy**: `Zonages.xlsx` states **Z3**; `Donnees_Thermiques` cites **Z2** by default | — | Flagged (verify RTCM zoning for Oujda) |
| Number of Levels | 3 (RDC, ETG 1, ETG 2 / R+2) | levels | Extracted |
| Ceiling Height (Model Rule) | **3.2** (total height **9.6**) | m | `project.txt` & `Zonages.xlsx` (`Donnees_Thermiques` notes 3.0 m indicative under-slab) |
| Total Reference Floor Area | **3,905** | m² | Calculated from BPU floor finishes |
| Listed Active-Room Area | **2,220** | m² | `project.txt` (104 rooms) |
| Roof-Terrace Footprint | **1,381** | m² | Extracted (BPU insulation & vapor barrier) |
| Ground-Floor Slab Area (RDC) | **1,047** | m² | Extracted (BPU Prix 9–10) |
| Exterior Double-Wall Area | **2,785** | m² | Extracted (BPU Prix 32) |
| Glazed Area (Model Rule) | **480.00** | m² | `project.txt` & CPS BPU (vs 488.32 m² detailed / 483.98 m² plan cartouche) |
| Plan Dimensions ($L \times l$) | Missing | m | Architectural plans P001–P007 lack dimension lines and numeric scale |
| Main Facade Orientations | North / South (longitudinal facades), East / West (gable ends) | — | `Zonages.xlsx` & `project.txt` |

## 2. Vertical Opaque Walls (`3_Murs_Parois`)

| Element | Layer Composition (Exterior → Interior) | Thickness / Thermal Spec | Quantity | Unit |
|---|---|---|---:|---|
| Exterior double walls (facades) | 1. Exterior render (monocouche 12–18 mm or cement 20 mm)<br>2. Outer hollow clay brick 8T<br>3. Semi-rigid rockwool insulation (ACERMI, Prix 32)<br>4. Inner hollow clay brick 8T<br>5. Interior cement mortar plaster (20 mm) | $R_{\text{isolant}} \ge 1.60\ \text{m}^2\cdot\text{K/W}$ (total thickness not dimensioned) | 2,785 | m² |
| Concrete block walls (20 cm) | 20 cm vibrated hollow concrete blocks + mortar + renders | 200 mm (excl. renders) | 1,719 | m² |
| Interior single partitions (8T) | 8-hole hollow clay bricks + interior plaster | ~100–120 mm | 440 | m² |
| Interior single partitions (6T) | 6-hole hollow clay bricks + interior plaster | ~70–90 mm | 396 | m² |
| Monocouche facade render | NF EN 998-1, class OC2, fire A1 | 12–18 mm | 3,087 | m² |
| Exterior cement mortar render | Slurry + 15 mm leveling (CPJ 35) + 5 mm finish | 20 mm | 3,479 | m² |
| Interior plaster (walls & ceilings) | 15 mm leveling + 5 mm finish | 20 mm | 11,904 | m² |
| Ceramic wall tiles | 60×60 or 60×30 cm (sanitary blocks, kitchen) | $\ge 12$ mm | 750 | m² |
| Taza stone cladding | Raw/bush-hammered stone on C2TE S1 adhesive | 20 mm | 47 | m² |
| Solar shading louvers | Elliptical vertical blades (15°–60°); Plans: wood (`2,250 ml`), CPS: metal (`250 m²`) | 100–600 mm blades | 250 m² / 2,250 ml | — |

## 3. Floors & Slabs (`4_Sols_Planchers`)

| Element | Layer Composition (Bottom → Top) | Thickness | Area | Unit |
|---|---|---|---:|---|
| Ground-floor slab on grade (RDC) | 1. Dry-stone hardcore (20 cm)<br>2. Reinforced concrete slab B25 (13 cm)<br>3. Mortar bed (5–6 cm) + floor finish (1–1.5 cm) | ~39–40.5 cm | 1,047 | m² |
| Intermediate hollow-core slab (15+5) | 15 cm concrete hourdis + 5 cm RC topping + screed/finish | 20 cm raw / ~27 cm finished | 2,780 | m² |
| Long-span hollow-core slab (20+5) | 20 cm concrete hourdis + 5 cm RC topping | 25 cm raw | 88 | m² |
| Wet-room waterproofing | 2-layer SBS bitumen membrane (2.5 + 2.5 mm) | ~5 mm | 270 | m² |

### Floor Finishes Breakdown (Sum = 3,905 m²)
- **Granito poli blanc 100%** (bedrooms, reading rooms, dining halls; 50 mm mortar + 15 mm wear layer): **2,000 m²**
- **Granito poli ciment gris** (corridors, circulations; 40–50 mm lean concrete + 15 mm wear layer): **1,278 m²**
- **Carreaux antidérapants R11** (sanitary blocks, showers, kitchen; 60×60 cm, $\ge 10$ mm): **329 m²**
- **Carreaux Compacto** (halls / specific spaces; 60×120 or 60×60 cm, $\ge 12$ mm): **298 m²**

## 4. Roof-Terrace & Suspended Ceilings (`5_Toiture_Plafonds`)

| Element | Layer Composition (Bottom → Top) | Thickness / Thermal Spec | Area | Unit |
|---|---|---|---:|---|
| Slope concrete & leveling screed | Concrete 250 kg/m³ (slope $\ge 1\%$) + 20 mm mortar screed | 50 mm + 20 mm | 1,381 | m² |
| Vapor barrier | EIF + EAC (1.2 kg/m²) + 2.5 mm SBS bitumen sheet | ~3.5 mm | 1,381 | m² |
| Roof thermal insulation | Rigid mineral/rockwool boards (Rockwool/Isover, ACERMI, Prix 51) | $R_{\text{isolant}} \ge 1.75\ \text{m}^2\cdot\text{K/W}$ | 1,381 | m² |
| 2-layer SBS waterproofing | 3 mm + 4 mm elastomeric bitumen membranes | 7 mm | 1,478 | m² |
| Heavy protection | EAC + 10 mm sand bed + 1×1 m cast concrete pavers | 40 mm + 10 mm sand | 1,361 | m² |
| Smooth staff suspended ceiling | High-hardness gypsum staff (NF P 72.302) + plenum | 20 mm + plenum | 3,275 | m² |
| Modular 60×60 suspended ceiling | Self-supporting rockwool tiles (Armstrong, EN 13162) | $R = 1.10\ \text{m}^2\cdot\text{K/W}$ | 380 (342 on plans) | m² |

## 5. Exterior Windows & Glazing (`6_Fenetres_Vitrages`)

All exterior glazing is **PVC double glazing** (RAL 7012, CPS Prix 82, p. 85):
- Window thermal transmittance: **$U_w = 1.5\ \text{W/(m}^2\cdot\text{K)}$**
- Center-of-glass transmittance: **$U_g = 1.1\ \text{W/(m}^2\cdot\text{K)}$**
- Solar heat gain coefficient ($g$ / SHGC): **Missing** in CPS (must be documented as an assumption in simulation).

| Code | Type | Width (m) | Height (m) | Qty | Unit Area (m²) | Calc. Area (m²) | Plan Cartouche (m²) | Location |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **F1** | 2-leaf sliding window | 1.60 | 1.30 | 105 | 2.08 | 218.40 | 214.24 | Front & rear facades (bedrooms, reading, dining; all levels) |
| **F2** | High transom window | 0.30 | 0.30 | 122 | 0.09 | 10.98 | 10.80 | Rear facade (sanitary blocks, changing rooms, kitchen; all levels) |
| **F3** | Large glazed bay | 4.00 | 2.50 | 4 | 10.00 | 40.00 | 40.00 | Main facade (RDC reading rooms / dining halls) |
| **P1** | Balcony French door | 0.90 | 2.20 | 103 | 1.98 | 203.94 | 203.94 | Front & rear facades (100 bedrooms + 3 RDC) |
| **P2** | Large double glazed door | 3.00 | 2.50 | 2 | 7.50 | 15.00 | 15.00 | Lateral facades of central core (RDC halls/circulations) |
| **TOTAL** | **PVC Double Glazing** | — | — | **336** | — | **488.32** | **483.98** | **Model rule: retain 480.00 m² (CPS BPU)** |

> Plan inspection note (P001 & P003): Each standard bedroom has **1 × F1 (2.08 m²) + 1 × P1 (1.98 m²) = 4.06 m²** of glazing on its main facade.

## 6. Doors (`7_Portes_Menuiseries`)

- **Wood doors (PB1–PB6 CF)**: 170 units totaling **349.36 m²** (PB1: 8 × 0.9×2.2 m exterior/wet corridor exits; PB2: 116 × 0.9×2.2 m bedrooms/annexes; PB3: 26 × 0.8×2.2 m sanitary; PB4 CF: 8 × 1.5×2.2 m 1h fire-rated stairwells; PB5: 6 × 1.5×2.2 m dining/reading rooms; PB6 CF: 6 × 0.9×2.2 m 1h fire-rated technical rooms).
- **Insulated metallic doors (PM)**: **8.00 m²** in BPU (65 mm rockwool-insulated steel leaf, $U_d \approx 1.2\text{–}1.6\ \text{W/(m}^2\cdot\text{K)}$, technical rooms / TGBT; unit dimensions and count missing).
