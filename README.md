# UMP Oujda Residence — Interactive 3D Construction & Building Energy Simulation

[![Live Demo](https://img.shields.io/badge/Live_Demo-ump--residence.vercel.app-E8923C?style=for-the-badge)](https://ump-residence.vercel.app)
[![React 19](https://img.shields.io/badge/React-19-131922?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![Three.js](https://img.shields.io/badge/Three.js-R3F-131922?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org)
[![Python 3.11](https://img.shields.io/badge/Python-3.11-131922?style=for-the-badge&logo=python&logoColor=3776AB)](https://www.python.org)

Predictive numerical simulation, interactive 3D architectural construction story, and dynamic 8,760-hour thermal performance platform for the planned university residence (`R+2`, 100 bedrooms, 3,905 m² reference floor area) at **Université Mohammed Premier (UMP), Oujda, Morocco**.

<p align="center">
  <img src="docs/screenshots/01-hero-reveal.png" alt="UMP Oujda Residence — Hero & Architectural Reveal" width="100%" />
</p>

---

## Key Project Metrics

| Parameter | Verified Value | Notes |
|---|---|---|
| **Location & Climate** | Oujda, Morocco (`34°39'02"N, 1°54'33"W`, 613 m) | Real 8,760 h ERA5 2025 + 2026 YTD (WMO 60115) |
| **Building Program** | 3 levels (`RDC`, `ETG 1`, `ETG 2`) · Height `3.2 m` / floor (`9.6 m` total) | Design-phase predictive study |
| **Reference vs. Zoned Area** | **3,905 m²** total reference · **2,220 m²** active zoned (`7,104 m³`) | 104 individual rooms (`Z001`–`Z104`) |
| **Occupancy & HVAC Rule** | 100 bedrooms (200 residents) · **0 AC units in bedrooms** | 20 collective AC units (`COP 3.6` / `EER 3.2`) |
| **Thermal Envelope** | Double wall `2,785 m²` (`R ≥ 1.60`) · Roof `1,381 m²` (`R ≥ 1.75`) | Ground slab `1,047 m²` · Glazing `480 m²` (`Uw = 1.5`) |
| **Preliminary CPS Balance** | **224.98 MWh/yr** (`57.6 kWh/m²/yr`) | `215.5 kW` installed · `103.1 kW` peak demand |

---

## Visual Showcase

### 3D Scroll Construction Story & Click-to-Inspect Twin
The building assembles floor-by-floor from architectural blueprints (`P001`–`P007`) to the completed `R+2` residence with rounded wings, vertical solar shading louvers, and rooftop solar thermal collectors. Click any structural element to inspect its real material layers and thermal properties.

| 3D Floor-by-Floor Construction | Click-to-Inspect Facade & Layers |
|---|---|
| ![3D Construction Assembly](docs/screenshots/02-3d-construction.png) | ![3D Click-to-Inspect Facade](docs/screenshots/03-3d-inspect-facade.png) |

### Oujda Real Climate Telemetry & 8,760-Hour Dynamic Thermal Simulator
Interactive 1-node RC explicit Euler solver running live over 8,760 real hourly Oujda records (`T_min = -2.1 °C`, `T_max = 40.8 °C`, `GHI_max = 989 W/m²`), comparing free-floating bedroom temperatures against conditioned collective spaces (`20–26 °C`).

| Oujda Climate (2025 Hourly + 2026 YTD) | Dynamic Euler Thermal Simulation (8,760 h) |
|---|---|
| ![Oujda Climate Dashboard](docs/screenshots/04-climate-oujda.png) | ![Dynamic Thermal Simulation](docs/screenshots/05-thermal-simulation.png) |

### Thermal Envelope U-Value Calculator & CPS Energy Balance
Complete multi-layer wall, roof-terrace, and ground-slab $U$-value computation ($R_{si} + \sum e/\lambda + R_{se}$), full 9-category CPS electrical breakdown (`224.98 MWh/yr`), and 5-scenario energy improvement comparator.

| Envelope Layer & U-Value Calculator | CPS Preliminary Electrical Balance |
|---|---|
| ![Thermal Envelope U-Value Calculator](docs/screenshots/06-envelope-uvalue.png) | ![CPS Electrical Balance](docs/screenshots/07-cps-balance.png) |

<p align="center">
  <img src="docs/screenshots/08-scenarios.png" alt="5-Scenario Energy Improvement Comparator" width="88%" />
</p>

---

## Quick Start

### 1. Run the Interactive Web App Locally
```bash
npm install --legacy-peer-deps
npm run dev          # Local dev server (http://localhost:5173)
npm run build        # TypeScript check + production bundle
```

### 2. Run the Python Simulation & Validation Scripts
```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install openpyxl pandas numpy pillow

# Generate the 6-sheet Excel input workbook & 8,760 h weather CSV
python scripts/build_deliverables.py

# Validate all 104 rooms, 2,220 m², 3.2 m height, 0 bedroom AC & export 6 CSVs
python demarrage_simulation_UMP_Oujda.py

# Run automated verification suite
python tests/test_simulation.py
```

---

## Documentation (`docs/`)

- [docs/guide_scripts_simulation_UMP_Oujda.pdf](docs/guide_scripts_simulation_UMP_Oujda.pdf) — Complete French engineering guide explaining every Python script, climate calculation, thermal equation, and dashboard chart ([LaTeX source](docs/guide_scripts_simulation_UMP_Oujda.tex)).
- [docs/project-brief.md](docs/project-brief.md) — Study scope, mandatory modeling rules, deliverables, and 10-step workflow.
- [docs/building-envelope.md](docs/building-envelope.md) — Geometry, opaque walls, slabs, roof-terrace, PVC double glazing (`F1`–`P2`), doors, and shading.
- [docs/zoning-and-occupancy.md](docs/zoning-and-occupancy.md) — 104-room zoning (`2,220 m²`), occupancy counts, and metabolic gains.
- [docs/systems-and-loads.md](docs/systems-and-loads.md) — HVAC (20 collective units, 0 in bedrooms), VMC, lighting (909 fixtures), DHW, and preliminary `224.98 MWh/yr` balance.
- [docs/physics-and-climate.md](docs/physics-and-climate.md) — Governing thermal equations, explicit Euler integration, and Oujda climate references.

---

## Repository Layout

- `src/` — React 19 + TypeScript + Three.js (`@react-three/fiber`) + GSAP + Recharts web application and `thermalEngine.ts`.
- `public/` — Cropped architectural plans (`public/plans/`), 3D story textures (`public/story/`), compact Oujda weather dataset (`public/data/oujda-weather.json`), and downloadable deliverables (`public/downloads/`).
- `demarrage_simulation_UMP_Oujda.py` — Main Python validation and CSV export script.
- `scripts/` — Deliverable builder, weather processor, architectural plan cropping, and visual QA scripts.
- `tests/` — Automated Python verification suite (`tests/test_simulation.py`).
- `docs/` — Engineering documentation, LaTeX/PDF guide, and website screenshots.
