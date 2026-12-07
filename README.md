# UMP Oujda Residence — Building Energy Simulation

Predictive numerical simulation and energy performance evaluation for the planned university residence (R+2, 100 bedrooms, 3,905 m² reference floor area) at Université Mohammed Premier (UMP), Oujda, Morocco.

## Documentation (`docs/`)

- [docs/project-brief.md](docs/project-brief.md) — Study scope, mandatory modeling rules, planned deliverables, 10-step workflow, and complete source file inventory.
- [docs/building-envelope.md](docs/building-envelope.md) — Site geometry, opaque walls, slabs, roof-terrace, PVC double glazing (F1–P2), doors (PB1–PB6 CF), shading, and cross-document discrepancies.
- [docs/zoning-and-occupancy.md](docs/zoning-and-occupancy.md) — 104-room active zoning table (2,220 m²), 32-zone architectural grouping (2,825 m²), occupancy counts (200 residents + 6 staff), and metabolic gains.
- [docs/systems-and-loads.md](docs/systems-and-loads.md) — HVAC (20 collective AC units, 0 in bedrooms), VMC/smoke extraction, lighting (909 fixtures), DHW (solar + electric), equipment, and preliminary 224.98 MWh/yr balance.
- [docs/design-system.md](docs/design-system.md) - Website palette (sampled from the render, snapped to Radix Colors), construction story, click-to-inspect, and year/month comparison.
- [docs/physics-and-climate.md](docs/physics-and-climate.md) — Governing thermal equations, Euler time-stepping, Oujda weather sources (WMO 60115), and explicit list of missing parameters to complete.

## Repository Layout

- `README.md` — Project overview and documentation index.
- `docs/` — Project documentation and extracted technical specifications.
- `scripts/` — Repeatable utility commands.
- `src/` — Application and simulation source code.
- `tests/` — Automated verification checks.

## Reference Source Files (Root)

- `project.txt` — Master project requirements and 2026 Oujda weather reference.
- `Donnees_Thermiques_Residanat_UMP_Oujda.xlsx` — Extracted envelope and geometry workbook.
- `Zonages.xlsx` — GPS coordinates, altitude, and 32-zone thermal grouping.
- `hypo de consmm.xlsx` — CPS equipment, lighting, HVAC, occupancy, and preliminary energy balance (exact duplicate: `Feuille de calcul sans titre (6).xlsx`).
- `CPS.pdf` — Contractual Technical Specification (~151 pages).
- `C.UMP_REP_Locaux Residence_JUIN_22-{A0,A3,4,5,6,7}.pdf` — Architectural plans P001, P003–P007 (exact duplicate of P004: `249_955965_...4.pdf`).

## Setup & Commands

```powershell
# Interactive website (React 19 + Three.js + GSAP + Recharts + Tailwind v4)
npm install --legacy-peer-deps
npm run dev          # Local dev server (http://localhost:5173)
npm run build        # TypeScript check + production build

# Python deliverables & validation (.venv)
.\.venv\Scripts\python.exe scripts\build_deliverables.py
.\.venv\Scripts\python.exe demarrage_simulation_UMP_Oujda.py
.\.venv\Scripts\python.exe tests\test_simulation.py

# Website data and visual checks (after npm run build)
.\.venv\Scripts\python.exe scripts\build_web_data.py      # merge 2025 + 2026 hourly weather into public/data
.\.venv\Scripts\python.exe scripts\shoot_story.py         # screenshots of the construction story and sections
.\.venv\Scripts\python.exe scripts\shoot_inspect.py       # click-to-inspect flow
.\.venv\Scripts\python.exe scripts\shoot_period.py        # year/month selectors
```
