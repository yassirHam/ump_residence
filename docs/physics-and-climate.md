# Physical Equations, Climate Data & Missing Inputs

Primary source: `project.txt` (§5, §6, §9, §11).

## 1. Governing Thermal Equations

### Conduction & Envelope U-Value
- Layer thermal resistance ($\text{m}^2\cdot\text{K/W}$):
  $$R_i = \frac{e_i}{\lambda_i}$$
  where $e_i$ is layer thickness ($\text{m}$) and $\lambda_i$ is thermal conductivity ($\text{W/(m}\cdot\text{K)}$).
- Total wall/roof resistance including interior and exterior surface resistances:
  $$R_{\mathrm{tot}} = R_{si} + \sum_i R_i + R_{se}$$
- Thermal transmittance ($\text{W/(m}^2\cdot\text{K)}$):
  $$U = \frac{1}{R_{\mathrm{tot}}}$$
- Transmission heat flow ($\text{W}$):
  $$Q_{\mathrm{trans}} = U \, A \, (T_{\mathrm{int}} - T_{\mathrm{ext}})$$

### Ventilation & Infiltration Losses
$$Q_{\mathrm{vent}} = \rho_{\mathrm{air}} \, c_p \, \dot{V} \, (T_{\mathrm{int}} - T_{\mathrm{ext}})$$
- $\rho_{\mathrm{air}} \approx 1.2\ \text{kg/m}^3$, $c_p \approx 1005\ \text{J/(kg}\cdot\text{K)}$
- $\dot{V}$: volumetric airflow rate in $\text{m}^3/\text{s}$ (convert $\text{m}^3/\text{h}$ by dividing by 3,600)

### Internal Gains (Occupants, Lighting, Equipment)
$$Q_{\mathrm{occupants}} = N \, q_{\mathrm{personne}}$$
- Default sedentary sensible gain from `hypo de consmm.xlsx`: $q_{\mathrm{sensible}} = 70\ \text{W/pers}$ (latent: $45\ \text{W/pers}$).
- Total internal gains: $Q_{\mathrm{internes}} = Q_{\mathrm{occupants}} + Q_{\mathrm{eclairage}} + Q_{\mathrm{equipements}}$.

### Dynamic Zone Thermal Balance (1-Node RC Model)
$$C_{\mathrm{th}} \frac{dT_{\mathrm{int}}}{dt} = Q_{\mathrm{solaire}} + Q_{\mathrm{internes}} + Q_{\mathrm{chauffage}} - Q_{\mathrm{refroidissement}} - Q_{\mathrm{trans}} - Q_{\mathrm{vent}}$$
- Explicit Euler time integration (step $\Delta t$, e.g. $3600\ \text{s}$ or smaller for stability $\Delta t < C_{\mathrm{th}} / H_{\mathrm{tot}}$):
  $$T_{\mathrm{int}}(t + \Delta t) = T_{\mathrm{int}}(t) + \frac{\Delta t}{C_{\mathrm{th}}} \left( Q_{\mathrm{solaire}} + Q_{\mathrm{internes}} + Q_{\mathrm{chauffage}} - Q_{\mathrm{refroidissement}} - Q_{\mathrm{trans}} - Q_{\mathrm{vent}} \right)$$

### Thermal Demand vs. Electrical Consumption
$$E_{\mathrm{chauffage,elec}} = \frac{E_{\mathrm{chauffage,thermique}}}{\mathrm{COP}}, \qquad E_{\mathrm{refroidissement,elec}} = \frac{E_{\mathrm{refroidissement,thermique}}}{\mathrm{EER}}$$
- Default values from `hypo de consmm.xlsx` (hypotheses based on CPS A+/A++ classes): $\mathrm{COP} = 3.6$, $\mathrm{EER} = 3.2$.
- **Bedrooms**: $Q_{\mathrm{refroidissement}} = 0$ (no AC installed; free-floating in summer).

## 2. Climate & Weather Data (Oujda, Morocco)

- **Location**: Oujda, Morocco (`34°39'02" N, 1°54'33" W`, altitude 613 m), semi-arid Mediterranean/continental climate.
- **Required Hourly Variables**:
  - Outdoor dry-bulb temperature $T_{\mathrm{ext}}$ (°C)
  - Global horizontal irradiance (GHI), direct normal irradiance (DNI), diffuse horizontal irradiance (DHI) ($\text{W/m}^2$)
  - Relative humidity (%) and wind speed ($\text{m/s}$, optional)
- **Referenced Weather Sources**:
  - 2026 Oujda station data (WMO 60115 — Oujda-Angads) noted in `project.txt` (not downloaded, no station data is used): https://www.infoclimat.fr/climatologie/annee/2026/oujda/valeurs/60115.html
  - 2026 hourly series (temperature, GHI, DNI, DHI, RH) from the Open-Meteo archive (archive-api.open-meteo.com; reanalysis, model not recorded in the files, grid point 34.6221 N, 1.9318 W, 622 m, about 4 km from the site), 1 January 2026 to 5 December 2026 23:00, stored in `data/oujda_hourly_2026.json` and merged into `public/data/oujda-weather.json` as `hourly2026`. For full-year runs the missing hours are completed with 2025 and excluded from displayed figures (see docs/design-system.md).
  - Standard EPW file for Oujda (Oujda-Angads, WMO 60115) for full 8,760-hour TMY simulation.

## 3. Missing Parameters to Complete Before Final Simulation

These items are **not** explicitly provided in the CPS or plans and must be measured from scaled plans, confirmed by the project owner, or explicitly flagged as documented hypotheses:

1. **Per-zone exterior wall areas by orientation** (N, S, E, W) — architectural plans P001–P007 have no dimension lines or numeric scale.
2. **Per-zone glazed areas by orientation** — note that each bedroom has 1 × F1 (2.08 m²) + 1 × P1 (1.98 m²) = 4.06 m² on Plans P001/P003, but corner-room facade splits and reconciliation with the retained 480 m² total must be confirmed.
3. **Glazing solar factor ($g$ / SHGC)** and shading reduction factor for the vertical louvers (`Lamelles`).
4. **Exact material thicknesses & conductivities ($\lambda$)** for hollow bricks (8T), renders, concrete slabs, and roof layers to compute complete $U_{\mathrm{mur}}$, $U_{\mathrm{toit}}$, and $U_{\mathrm{plancher}}$ (plus $R_{si}, R_{se}$).
5. **Zone thermal capacitance ($C_{\mathrm{th}}$)** (heavy masonry/concrete construction).
6. **Infiltration rate** (ACH) and per-zone mechanical ventilation rates ($\dot{V}$).
7. **Temperature setpoints** (heating/cooling) for conditioned collective zones, and exact assignment of the 20 AC units to specific collective rooms.
8. **Hourly schedules** (occupancy, lighting, equipment) for weekdays, weekends, and holidays.
9. **Hourly weather file** (EPW or CSV for Oujda WMO 60115).
10. **Kitchen & cold-room equipment specifications** (currently placeholders in `hypo de consmm.xlsx`).
11. **RTCM climate zone verification** (Z2 vs. Z3 discrepancy between workbooks).

## 4. Rejected EnergyPlus Report (2026-12-07)

`rapport-simulation-thermique-residanat.htm.html` (EnergyPlus 8.3, external tool) is not used anywhere in the website. It was rejected because it does not match the project documentation: Melilla (Spain) weather file instead of Oujda, 5,803 m² instead of 3,905 m², 11 ground-floor zones about 0.1 m high, cooled bedrooms although the CPS installs no AC in bedrooms, and ideal district hot water instead of the CPS solar water heaters.