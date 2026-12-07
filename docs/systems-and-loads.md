# HVAC, Lighting, DHW & Equipment Systems

Primary source: `hypo de consmm.xlsx` (extracted from `CPS.pdf` Lots E, F, G, H, I, J, K and Plumbing, BPU pp. 143–148).

## 1. Preliminary Annual Energy Balance (`Synthèse`)

Reference floor area: **3,905 m²** | Operating days: **365 days/yr** (hypothesis) | Power factor: **$\cos\varphi = 0.9$** (CPS Prix 105).

| End-Use Category | Installed Power (kW) | Simultaneity | Peak Demand (kW) | Annual Energy (kWh/yr) | Share (%) | Intensity (kWh/m²/yr) |
|---|---:|---:|---:|---:|---:|---:|
| Lighting (incl. emergency & sensors) | 28.74 | 0.80 | 22.99 | 57,111.1 | 25.4% | 14.63 |
| Power Outlets (normal & 3-phase) | 52.10 | 0.40 | 20.84 | 48,289.5 | 21.5% | 12.37 |
| Air Conditioning (splits & ducted) | 29.67 | 0.80 | 23.74 | 32,530.8 | 14.5% | 8.33 |
| Kitchen & Cold Room (*placeholder*) | 27.50 | 0.60 | 16.50 | 31,390.0 | 14.0% | 8.04 |
| IT, UPS Losses & Security (SSI/CCTV) | 2.50 | 1.00 | 2.50 | 21,910.6 | 9.7% | 5.61 |
| Ventilation (VMC & fresh air) | 2.95 | 1.00 | 2.95 | 21,204.5 | 9.4% | 5.43 |
| DHW & Sanitary (electric backup + dryers) | 17.20 | 0.50 | 8.60 | 6,810.9 | 3.0% | 1.74 |
| Elevators (2 units) | 8.30 | 0.60 | 4.98 | 5,548.0 | 2.5% | 1.42 |
| Smoke Extraction (emergency tests only) | 46.50 | 0.00 | 0.00 | 186.0 | 0.1% | 0.05 |
| **TOTAL** | **215.46** | — | **103.10** | **224,981.3** | **100.0%** | **57.61** |

- Peak apparent power: **114.55 kVA** | Consumption per occupant (206 pers): **1,092.1 kWh/pers/yr**.
- Average installed internal-gain densities (over 3,905 m²): Lighting **7.36 W/m²**; Outlets + IT + Security **13.87 W/m²**.
- **Important**: Heating/cooling hours below are preliminary placeholders (800 h/yr cooling, 500 h/yr heating) to be replaced by dynamic simulation outputs.

## 2. Air Conditioning (`Climatisation` — CPS Lot I, pp. 117–123)

- **Critical Rule**: **Bedrooms (100 units) have NO air conditioning.** The 20 AC units below serve collective spaces only (reading rooms, dining halls, kitchen/offices; exact zone mapping to confirm).
- *Discrepancy note*: `Donnees_Thermiques_Residanat_UMP_Oujda.xlsx` (`8_Espaces_Zonage`) erroneously attributes splits to bedrooms and cites 26 splits; CPS BPU (`hypo de consmm.xlsx`) is authoritative (**20 units total**).
- **Assumed Efficiencies** (CPS p. 117 classes A++ cooling / A+ heating): **$\text{EER} = 3.2$**, **$\text{COP} = 3.6$**, conversion $1\ \text{BTU/h} = 0.29307\ \text{W}$.

| CPS Prix | Equipment | Qty | Unit Cooling (BTU/h) | Total Cooling (kW) | Reversible | Elec. Cooling (kW) | Elec. Heating (kW) |
|---|---|---:|---:|---:|---|---:|---:|
| 152 | Split Plynth 9,000 BTU | 4 | 9,000 | 10.55 | Yes | 3.30 | 2.93 |
| 153 | Split Plynth 12,000 BTU | 2 | 12,000 | 7.03 | Yes | 2.20 | 1.95 |
| 154 | Split Plynth 18,000 BTU | 6 | 18,000 | 31.65 | Yes | 9.89 | 8.79 |
| 155 | Split Cassette 12,000 BTU | 4 | 12,000 | 14.07 | Yes | 4.40 | 3.91 |
| 156 | Ducted AC 18,000 BTU | 2 | 18,000 | 10.55 | No | 3.30 | 0.00 |
| 157 | Ducted AC 36,000 BTU | 2 | 36,000 | 21.10 | No | 6.59 | 0.00 |
| **TOTAL** | **16 Splits + 4 Ducted** | **20** | — | **94.95** | — | **29.67** | **17.58** |

## 3. Ventilation & Smoke Extraction (CPS Lots H & I, pp. 113–123)

Specific fan power (hypotheses; CPS specifies airflows only): **0.35 W/(m³/h)** for VMC/fresh air, **0.50 W/(m³/h)** for smoke extraction (400 °C/2 h).

| CPS Prix | Equipment | Qty | Unit Flow (m³/h) | Total Flow (m³/h) | Elec. Power (kW) | Hours/yr (Hyp.) | Category |
|---|---|---:|---:|---:|---:|---:|---|
| 163 | VMC box 1,008 m³/h | 2 | 1,008 | 2,016 | 0.706 | 8,760 | Ventilation |
| 164 | VMC box 900 m³/h | 2 | 900 | 1,800 | 0.630 | 8,760 | Ventilation |
| 165 | VMC box 800 m³/h | 2 | 800 | 1,600 | 0.560 | 8,760 | Ventilation |
| 171 | Fresh air box 1,500 m³/h | 2 | 1,500 | 3,000 | 1.050 | 4,380 | Ventilation |
| 144 | Smoke make-up air 7,000–8,000 m³/h | 4 | 7,500 | 30,000 | 15.000 | 4 | Smoke extraction |
| 142 | Smoke extraction 12,000–13,000 m³/h | 4 | 12,500 | 50,000 | 25.000 | 4 | Smoke extraction |
| 143 | Smoke extraction 6,000–7,000 m³/h | 2 | 6,500 | 13,000 | 6.500 | 4 | Smoke extraction |

- Passive terminals (Prix 172–174): 50 × 30 m³/h, 16 × 60 m³/h, 8 × 90 m³/h VMC grilles (total nominal exhaust = 3,180 m³/h); 4 manual smoke vents (Prix 151).

## 4. Lighting (`Éclairage` — CPS Lot E, pp. 92–96, 144)

| CPS Prix | Fixture | Qty | Unit Power (W) | Installed (kW) | Hours/day (Hyp.) | Energy (kWh/yr) |
|---|---|---:|---:|---:|---:|---:|
| 105 | Recessed LED Panel 60×60 cm | 100 | 40.0 | 4.000 | 8.0 | 11,680.0 |
| 106 | Recessed LED Spot 70 W (white) | 13 | 70.0 | 0.910 | 5.0 | 1,660.8 |
| 107 | Recessed LED Spot 50 W (black) | 400 | 50.0 | 20.000 | 5.0 | 36,500.0 |
| 108 | Waterproof LED Spot (wet rooms) | 84 | 35.0 | 2.940 | 3.0 | 3,219.3 |
| 109 | Wall LED Sconce Type 3 GN | 18 | 12.0 | 0.216 | 6.0 | 473.0 |
| 110 | Exterior Wall LED Type 4 EXT | 112 | 2.8 | 0.314 | 11.0 | 1,259.1 |
| 111 | Vanity LED Strip | 15 | 7.1 | 0.107 | 3.0 | 116.6 |
| 112 | Emergency Ambient BAES 360 lm | 9 | 3.0 | 0.027 | 24.0 | 236.5 |
| 113 | Emergency Exit BAES LED 70 lm | 140 | 1.5 | 0.210 | 24.0 | 1,839.6 |
| 102 | Presence Detectors (control aux.) | 18 | 0.8 | 0.014 | 24.0 | 126.1 |
| **TOTAL** | — | **909** | — | **28.738** | — | **57,111.1** |

> CPS conflict (audit 2026-12-07): CPS p.93 and BPU p.144 give 20 W for the Prix 106/107 spots; the workbook uses 70/50 W. At 20 W, lighting falls to about 34.0 MWh/yr and the total to about 201.9 MWh/yr. CPS p.133 gives 2,750 W per hand dryer (workbook: 1,200 W). Both are listed in the website discrepancies, not yet applied.

## 5. Domestic Hot Water (DHW / ECS) & Other Equipment (`Équipements`)

### DHW & Sanitary (CPS p. 148)
- **Prix 203**: 2 × 50 L electric water heaters (1.5 kW each hyp., 2 h/day → 2,190 kWh/yr)
- **Prix 204**: 1 × 500 L solar water heater — electric backup (3.0 kW hyp., 1.5 h/day → 1,642.5 kWh/yr)
- **Prix 205**: 2 × 300 L solar water heaters — electric backup (2.0 kW each hyp., 1.5 h/day → 2,190 kWh/yr)
  - *Discrepancy note*: `Donnees_Thermiques` (`8_Espaces_Zonage`) states `2×500L + 2×300L (1,600 L)`; CPS BPU (`hypo de consmm.xlsx`) lists `1×500L + 2×300L (1,100 L solar + 100 L electric)`.
- **Prix 207**: 6 × electric hand dryers (1.2 kW each hyp., 0.3 h/day → 788.4 kWh/yr)

### Outlets, Elevators, IT, Security & Kitchen Placeholders
- **Power outlets**: 214 normal outlets (Prix 99; 150 W × 0.3 UF × 10 h/d → 35,149.5 kWh/yr) + 4 × 3-phase 32 A outlets (Prix 100; 5 kW × 0.3 UF × 6 h/d → 13,140 kWh/yr).
- **Elevators (Prix 104)**: 2 × 6-person / 480 kg / 1.0 m/s regenerative MRL lifts (4 kW drive × 1 h/d + 150 W standby × 24 h/d → 5,548 kWh/yr).
- **UPS losses**: 3 × 5 kVA (Prix 103, $\eta = 94\%$, 50% load → 405 W losses) + 1 × 1 kVA CCTV UPS (Prix 183 → 27 W losses).
- **IT & Security (24/7)**: 19 network switches (Prix 122, 136–138, 179), 12 Wi-Fi APs (Prix 141), 34 IP cameras (Prix 176–177), 1 monitor, 1 NVR, 3 access controllers (Prix 140), 1 fire panel ECS-CMSI (Prix 114), 404 detectors (Prix 115–116).
- **High-uncertainty placeholders (not detailed in CPS)**: Collective kitchen pre-installation (Prix 48: assumed 25 kW × 0.5 × 4 h/d = 18,250 kWh/yr) and cold room (assumed 2.5 kW × 0.6 × 24 h/d = 13,140 kWh/yr). Out of CPS scope: booster pumps and personal resident appliances beyond outlets.
