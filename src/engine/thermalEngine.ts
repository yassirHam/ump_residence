import { EnvelopeLayer, WALL_LAYERS_DEFAULT, ROOF_LAYERS_DEFAULT, SLAB_LAYERS_DEFAULT } from "../data/projectData";

export interface WeatherDataset {
  meta: {
    station: string;
    lat: number;
    lon: number;
    altitude: number;
    sourceHourly: string;
    source2026: string;
    tMin: number;
    tMax: number;
    tMean: number;
    annualGhiKwhM2: number;
  };
  monthly2025: {
    month: string;
    tMean: number;
    tMin: number;
    tMax: number;
    ghiKwhM2: number;
    rhMean: number;
    hdd18: number;
    cdd24: number;
  }[];
  monthly2026: {
    month: string;
    tMean2026: number;
    tMin2026: number;
    tMax2026: number;
    ghiKwhM2_2026: number;
  }[];
  hourly: {
    t: number[];
    ghi: number[];
    dni: number[];
    dhi: number[];
    rh: number[];
  };
  /** Real 2026 hourly series, from 1 January to `until` (shorter than 8 760 h). */
  hourly2026?: {
    until: string;
    t: number[];
    ghi: number[];
    dni: number[];
    dhi: number[];
    rh: number[];
  } | null;
}

export type Year = 2025 | 2026;

/** Conditioned archetypes are scaled by this factor to stand for all 20 collective AC units (hypothesis). */
export const COLLECTIVE_SCALE = 1.8;

export interface YearWeather {
  year: Year;
  /** 8 760 hourly values, ready for the simulation */
  hourly: WeatherDataset["hourly"];
  /** Number of real hours at the start of the series; the rest is completed from 2025 */
  realHours: number;
  until: string;
}

/**
 * Hourly series for one year. 2026 is real up to its last available hour;
 * the missing tail is completed with the same hours of 2025 so the simulation
 * can run a full year. The UI flags those hours.
 */
export function weatherForYear(weather: WeatherDataset, year: Year): YearWeather {
  const n = 8760;
  if (year === 2025 || !weather.hourly2026) {
    return { year: 2025, hourly: weather.hourly, realHours: n, until: "2025-12-31T23:00" };
  }
  const h26 = weather.hourly2026;
  const real = Math.min(n, h26.t.length);
  const fill = (k: keyof WeatherDataset["hourly"]) => h26[k].slice(0, real).concat(weather.hourly[k].slice(real, n));
  return {
    year: 2026,
    hourly: { t: fill("t"), ghi: fill("ghi"), dni: fill("dni"), dhi: fill("dhi"), rh: fill("rh") },
    realHours: real,
    until: h26.until,
  };
}

export const MONTH_DAYS_365 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** First hour index of each month in a 365-day year */
export const MONTH_START_HOUR = MONTH_DAYS_365.reduce<number[]>((acc, d, i) => (acc.push(i === 0 ? 0 : acc[i - 1] + MONTH_DAYS_365[i - 1] * 24), acc), []);

export interface SimulationParams {
  wallInsulationR: number;     // m².K/W (CPS min = 1.60)
  roofInsulationR: number;     // m².K/W (CPS min = 1.75)
  windowUw: number;            // W/(m².K) (CPS = 1.50)
  glazingShgc: number;         // Solar factor g (hypothesis = 0.58)
  shadingFactor: number;       // 0..1 fraction of solar passing louvers (0.65 = 35% blocked)
  infiltrationAch: number;     // vol/h (hypothesis = 0.35)
  nightVentilationAch: number; // extra summer night ACH in bedrooms (0 = off, up to 4.0)
  heatSetpoint: number;        // °C (collective spaces = 20)
  coolSetpoint: number;        // °C (collective spaces = 26)
  copHeating: number;          // CPS A+ hypothesis = 3.6
  eerCooling: number;          // CPS A++ hypothesis = 3.2
  occupantsPerRoom: number;    // Mandatory = 2
}

export const DEFAULT_SIM_PARAMS: SimulationParams = {
  wallInsulationR: 1.6,
  roofInsulationR: 1.75,
  windowUw: 1.5,
  glazingShgc: 0.58,
  shadingFactor: 0.65,
  infiltrationAch: 0.35,
  nightVentilationAch: 0.0,
  heatSetpoint: 20.0,
  coolSetpoint: 26.0,
  copHeating: 3.6,
  eerCooling: 3.2,
  occupantsPerRoom: 2,
};

// Surface resistances per NM ISO 6946 (m².K/W)
export const RSI_WALL = 0.13;
export const RSE_WALL = 0.04;
export const RSI_ROOF = 0.10;
export const RSE_ROOF = 0.04;
export const RSI_SLAB = 0.17;
export const R_GROUND = 0.50; // Equivalent soil thermal coupling

export function computeAssemblyU(
  layers: EnvelopeLayer[],
  rsi: number,
  rse: number,
  overrideInsulationR?: number
): { rLayers: { name: string; r: number }[]; rTotal: number; uValue: number } {
  const rLayers = layers.map((l) => {
    let r = l.fixedR !== undefined ? l.fixedR : l.thicknessM / l.lambda;
    if (overrideInsulationR !== undefined && l.name.toLowerCase().includes("isolant")) {
      r = overrideInsulationR;
    }
    return { name: l.name, r: Number(r.toFixed(3)) };
  });
  const sumR = rLayers.reduce((acc, x) => acc + x.r, 0);
  const rTotal = rsi + sumR + rse;
  return {
    rLayers,
    rTotal: Number(rTotal.toFixed(3)),
    uValue: Number((1 / rTotal).toFixed(3)),
  };
}

export interface ZoneArchetypeResult {
  id: string;
  name: string;
  level: string;
  conditioned: boolean;
  areaM2: number;
  countInBuilding: number;
  heatingThKwh: number;
  coolingThKwh: number;
  heatingElKwh: number;
  coolingElKwh: number;
  maxIndoorTemp: number;
  minIndoorTemp: number;
  hoursAbove28: number;
  hoursAbove30: number;
  hoursBelow18: number;
  // 7-day August heatwave & 7-day January cold snap hourly traces
  augustWeek: { hour: number; label: string; tExt: number; tInt: number; ghi: number }[];
  januaryWeek: { hour: number; label: string; tExt: number; tInt: number; ghi: number }[];
  monthlyHeatTh: number[];
  monthlyCoolTh: number[];
  monthlyTMean: number[];
  /** Indoor temperature for every hour of the year */
  tIntHourly: Float32Array;
  /** Heating and cooling thermal need for every hour (Wh, one zone) */
  heatHourly: Float32Array;
  coolHourly: Float32Array;
}

export interface FullSimulationOutput {
  uWall: number;
  uRoof: number;
  uSlab: number;
  uWindow: number;
  archetypes: ZoneArchetypeResult[];
  // Whole-building scaled totals (100 unconditioned bedrooms + 2 study + 2 dining halls + collective envelope)
  buildingHeatingThMwh: number;
  buildingCoolingThMwh: number;
  buildingHeatingElMwh: number;
  buildingCoolingElMwh: number;
  /** Outdoor temperature used by this run, one value per hour */
  tExtHourly: number[];
  bedroomMaxTempAugust: number;
  bedroomHoursAbove28: number;
  bedroomHoursBelow18: number;
  monthlyBalance: {
    month: string;
    heatingThKwh: number;
    coolingThKwh: number;
    heatingElKwh: number;
    coolingElKwh: number;
    tExtMean: number;
    tBedEtg2Mean: number;
    tStudyMean: number;
  }[];
  annualFluxesMwh: {
    name: string;
    valueMwh: number;
    type: "gain" | "loss";
  }[];
}

interface ArchetypeConfig {
  id: string;
  name: string;
  level: string;
  conditioned: boolean;
  areaM2: number;
  heightM: number;
  extWallAreaM2: number; // Illustrative geometric estimate per archetype until dimensioned plans arrive
  glazingAreaM2: number;
  roofAreaM2: number;
  slabAreaM2: number;
  solarOrientationFactor: number; // Ratio of vertical facade irradiance to horizontal GHI
  ventM3h: number;
  occupants: number;
  lightingW: number;
  equipW: number;
  countInBuilding: number;
  scheduleType: "bedroom" | "study" | "dining";
}

const ARCHETYPES: ArchetypeConfig[] = [
  {
    id: "bed-etg2-s",
    name: "Chambre ETG 2 — SUD (sous toiture)",
    level: "ETG 2",
    conditioned: false, // MANDATORY RULE: 0 AC IN BEDROOMS
    areaM2: 20,
    heightM: 3.2,
    extWallAreaM2: 11.2,
    glazingAreaM2: 4.06, // 1xF1 + 1xP1 on Plan P003
    roofAreaM2: 20,
    slabAreaM2: 0,
    solarOrientationFactor: 0.72,
    ventM3h: 30,
    occupants: 2,
    lightingW: 100,
    equipW: 120,
    countInBuilding: 38, // Represents 38 roof-exposed ETG 2 bedrooms (weighted S/N average adjustment below)
    scheduleType: "bedroom",
  },
  {
    id: "bed-etg1-n",
    name: "Chambre ETG 1 — NORD (intermédiaire)",
    level: "ETG 1",
    conditioned: false, // MANDATORY RULE: 0 AC IN BEDROOMS
    areaM2: 20,
    heightM: 3.2,
    extWallAreaM2: 11.2,
    glazingAreaM2: 4.06,
    roofAreaM2: 0,
    slabAreaM2: 0,
    solarOrientationFactor: 0.28,
    ventM3h: 30,
    occupants: 2,
    lightingW: 100,
    equipW: 120,
    countInBuilding: 62, // Represents 38 ETG 1 + 24 RDC bedrooms
    scheduleType: "bedroom",
  },
  {
    id: "study-rdc-s",
    name: "Salle d'Étude RDC — SUD (climatisée)",
    level: "R.D.C",
    conditioned: true,
    areaM2: 57.5,
    heightM: 3.2,
    extWallAreaM2: 24.0,
    glazingAreaM2: 20.0, // 2x F3 (10 m² each) on Plan P001
    roofAreaM2: 0,
    slabAreaM2: 57.5,
    solarOrientationFactor: 0.72,
    ventM3h: 375,
    occupants: 25,
    lightingW: 480,
    equipW: 650,
    countInBuilding: 2,
    scheduleType: "study",
  },
  {
    id: "dining-rdc-n",
    name: "Salle à Manger RDC — NORD (climatisée)",
    level: "R.D.C",
    conditioned: true,
    areaM2: 52.5,
    heightM: 3.2,
    extWallAreaM2: 22.0,
    glazingAreaM2: 14.0,
    roofAreaM2: 0,
    slabAreaM2: 52.5,
    solarOrientationFactor: 0.30,
    ventM3h: 450,
    occupants: 50,
    lightingW: 440,
    equipW: 500,
    countInBuilding: 2,
    scheduleType: "dining",
  },
];

const RHO_AIR = 1.2;  // kg/m³
const CP_AIR = 1005;  // J/(kg·K)
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_NAMES = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];

function getOccupancyFraction(type: "bedroom" | "study" | "dining", hourOfDay: number): number {
  if (type === "bedroom") {
    // Sleep + evening study: present 19h–08h, low during day
    if (hourOfDay >= 21 || hourOfDay < 8) return 1.0;
    if (hourOfDay >= 18 && hourOfDay < 21) return 0.7;
    return 0.15;
  }
  if (type === "study") {
    if (hourOfDay >= 9 && hourOfDay < 21) return 0.65;
    if (hourOfDay >= 21 && hourOfDay < 23) return 0.4;
    return 0.0;
  }
  // dining halls: breakfast 7-9, lunch 12-14, dinner 19-21
  if ((hourOfDay >= 7 && hourOfDay < 9) || (hourOfDay >= 12 && hourOfDay < 14) || (hourOfDay >= 19 && hourOfDay < 21)) {
    return 0.85;
  }
  return 0.05;
}

export function runDynamicSimulation(weather: WeatherDataset, params: SimulationParams): FullSimulationOutput {
  const uWall = computeAssemblyU(WALL_LAYERS_DEFAULT, RSI_WALL, RSE_WALL, params.wallInsulationR).uValue;
  const uRoof = computeAssemblyU(ROOF_LAYERS_DEFAULT, RSI_ROOF, RSE_ROOF, params.roofInsulationR).uValue;
  const uSlab = computeAssemblyU(SLAB_LAYERS_DEFAULT, RSI_SLAB, R_GROUND).uValue;
  const uWindow = params.windowUw;

  const tExtArr = weather.hourly.t;
  const ghiArr = weather.hourly.ghi;
  const nHours = tExtArr.length;

  // Map hour index -> month index (0..11)
  const hourToMonth = new Int8Array(nHours);
  let cursor = 0;
  for (let m = 0; m < 12; m++) {
    const hrs = MONTH_DAYS[m] * 24;
    for (let k = 0; k < hrs && cursor < nHours; k++, cursor++) {
      hourToMonth[cursor] = m;
    }
  }

  // August heatwave window (Aug 10–16: day 221..227) & January cold window (Jan 12–18: day 11..17)
  const augStart = 221 * 24;
  const augEnd = augStart + 7 * 24;
  const janStart = 11 * 24;
  const janEnd = janStart + 7 * 24;

  const archetypes: ZoneArchetypeResult[] = [];

  let totalTransLossWh = 0;
  let totalVentLossWh = 0;
  let totalSolarGainWh = 0;
  let totalInternalGainWh = 0;

  for (const cfg of ARCHETYPES) {
    const volume = cfg.areaM2 * cfg.heightM;
    // Heavy Moroccan masonry/concrete capacitance (~165 kJ/(m²·K))
    const cTh = cfg.areaM2 * 165_000;
    const hTrans =
      uWall * cfg.extWallAreaM2 +
      uWindow * cfg.glazingAreaM2 +
      uRoof * cfg.roofAreaM2 +
      uSlab * cfg.slabAreaM2 * 0.55; // Ground damping factor

    let tInt = 19.5;
    let heatThWh = 0;
    let coolThWh = 0;
    let maxT = -99;
    let minT = 99;
    let hAbove28 = 0;
    let hAbove30 = 0;
    let hBelow18 = 0;

    const mHeat = new Array(12).fill(0);
    const mCool = new Array(12).fill(0);
    const mTSum = new Array(12).fill(0);
    const tIntHourly = new Float32Array(nHours);
    const heatHourly = new Float32Array(nHours);
    const coolHourly = new Float32Array(nHours);
    const mCounts = new Array(12).fill(0);

    const augWeek: ZoneArchetypeResult["augustWeek"] = [];
    const janWeek: ZoneArchetypeResult["januaryWeek"] = [];

    const occCount = cfg.scheduleType === "bedroom" ? params.occupantsPerRoom : cfg.occupants;

    for (let h = 0; h < nHours; h++) {
      const m = hourToMonth[h];
      const hod = h % 24;
      const tExt = tExtArr[h];
      const ghi = ghiArr[h];

      const occFrac = getOccupancyFraction(cfg.scheduleType, hod);
      const qOcc = occCount * 70 * occFrac; // 70 W sensible/pers (ISO 7730)
      const qLight = (hod >= 18 || hod < 7 ? 0.65 : 0.15) * cfg.lightingW * Math.max(occFrac, 0.1);
      const qEquip = cfg.equipW * (0.3 + 0.7 * occFrac);
      const qInt = qOcc + qLight + qEquip;

      // Solar gain through glazing (with brise-soleil shading factor)
      const qSol = ghi * cfg.solarOrientationFactor * cfg.glazingAreaM2 * params.glazingShgc * params.shadingFactor;

      // Ventilation + infiltration + optional summer night ventilation (when tExt < tInt - 1 and tInt > 24)
      let extraNightM3h = 0;
      if (!cfg.conditioned && params.nightVentilationAch > 0 && (hod >= 21 || hod < 7) && tInt > 24 && tExt < tInt - 1) {
        extraNightM3h = params.nightVentilationAch * volume;
      }
      const vDotM3s = (cfg.ventM3h + params.infiltrationAch * volume + extraNightM3h) / 3600;
      const hVent = RHO_AIR * CP_AIR * vDotM3s;

      // 2 sub-steps of 1800s for rock-solid explicit Euler stability
      const subSteps = 2;
      const dt = 3600 / subSteps;
      let stepHeatWh = 0;
      let stepCoolWh = 0;

      for (let s = 0; s < subSteps; s++) {
        const qTrans = hTrans * (tInt - tExt);
        const qVent = hVent * (tInt - tExt);

        // Free-floating step
        let tNext = tInt + (dt / cTh) * (qSol + qInt - qTrans - qVent);
        let qHeat = 0;
        let qCool = 0;

        if (cfg.conditioned && occFrac > 0.05) {
          if (tNext < params.heatSetpoint) {
            qHeat = ((params.heatSetpoint - tNext) * cTh) / dt;
            tNext = params.heatSetpoint;
          } else if (tNext > params.coolSetpoint) {
            qCool = ((tNext - params.coolSetpoint) * cTh) / dt;
            tNext = params.coolSetpoint;
          }
        }

        tInt = tNext;
        stepHeatWh += (qHeat * dt) / 3600;
        stepCoolWh += (qCool * dt) / 3600;

        totalTransLossWh += Math.max(0, qTrans) * (dt / 3600) * cfg.countInBuilding;
        totalVentLossWh += Math.max(0, qVent) * (dt / 3600) * cfg.countInBuilding;
        totalSolarGainWh += qSol * (dt / 3600) * cfg.countInBuilding;
        totalInternalGainWh += qInt * (dt / 3600) * cfg.countInBuilding;
      }

      heatThWh += stepHeatWh;
      coolThWh += stepCoolWh;
      mHeat[m] += stepHeatWh / 1000;
      mCool[m] += stepCoolWh / 1000;
      mTSum[m] += tInt;
      tIntHourly[h] = tInt;
      heatHourly[h] = stepHeatWh;
      coolHourly[h] = stepCoolWh;
      mCounts[m] += 1;

      if (tInt > maxT) maxT = tInt;
      if (tInt < minT) minT = tInt;
      if (tInt > 28) hAbove28++;
      if (tInt > 30) hAbove30++;
      if (tInt < 18) hBelow18++;

      if (h >= augStart && h < augEnd) {
        const dayN = Math.floor((h - augStart) / 24) + 10;
        augWeek.push({
          hour: h - augStart,
          label: `${dayN} Aoû ${String(hod).padStart(2, "0")}h`,
          tExt: Number(tExt.toFixed(1)),
          tInt: Number(tInt.toFixed(1)),
          ghi: Math.round(ghi),
        });
      }
      if (h >= janStart && h < janEnd) {
        const dayN = Math.floor((h - janStart) / 24) + 12;
        janWeek.push({
          hour: h - janStart,
          label: `${dayN} Jan ${String(hod).padStart(2, "0")}h`,
          tExt: Number(tExt.toFixed(1)),
          tInt: Number(tInt.toFixed(1)),
          ghi: Math.round(ghi),
        });
      }
    }

    const heatingThKwh = heatThWh / 1000;
    const coolingThKwh = coolThWh / 1000;

    archetypes.push({
      id: cfg.id,
      name: cfg.name,
      level: cfg.level,
      conditioned: cfg.conditioned,
      areaM2: cfg.areaM2,
      countInBuilding: cfg.countInBuilding,
      heatingThKwh: Number(heatingThKwh.toFixed(0)),
      coolingThKwh: Number(coolingThKwh.toFixed(0)),
      heatingElKwh: Number((heatingThKwh / params.copHeating).toFixed(0)),
      coolingElKwh: Number((coolingThKwh / params.eerCooling).toFixed(0)),
      maxIndoorTemp: Number(maxT.toFixed(1)),
      minIndoorTemp: Number(minT.toFixed(1)),
      hoursAbove28: hAbove28,
      hoursAbove30: hAbove30,
      hoursBelow18: hBelow18,
      augustWeek: augWeek,
      tIntHourly,
      heatHourly,
      coolHourly,
      januaryWeek: janWeek,
      monthlyHeatTh: mHeat.map((x) => Number(x.toFixed(0))),
      monthlyCoolTh: mCool.map((x) => Number(x.toFixed(0))),
      monthlyTMean: mTSum.map((s, i) => Number((s / Math.max(1, mCounts[i])).toFixed(1))),
    });
  }

  // Scale to full building (collective conditioned spaces: 2 study + 2 dining + administrative/kitchen conditioned factor 1.8x to represent all 20 CPS collective units)
  const collectiveScale = COLLECTIVE_SCALE;
  let buildingHeatingThKwh = 0;
  let buildingCoolingThKwh = 0;

  const monthlyBalance = MONTH_NAMES.map((month, m) => {
    let mH = 0;
    let mC = 0;
    for (const a of archetypes) {
      if (a.conditioned) {
        mH += a.monthlyHeatTh[m] * a.countInBuilding * collectiveScale;
        mC += a.monthlyCoolTh[m] * a.countInBuilding * collectiveScale;
      }
    }
    buildingHeatingThKwh += mH;
    buildingCoolingThKwh += mC;
    return {
      month,
      heatingThKwh: Math.round(mH),
      coolingThKwh: Math.round(mC),
      heatingElKwh: Math.round(mH / params.copHeating),
      coolingElKwh: Math.round(mC / params.eerCooling),
      tExtMean: Number((tExtArr.slice(MONTH_START_HOUR[m], MONTH_START_HOUR[m] + MONTH_DAYS[m] * 24).reduce((a, b) => a + b, 0) / (MONTH_DAYS[m] * 24)).toFixed(1)),
      tBedEtg2Mean: archetypes[0].monthlyTMean[m],
      tStudyMean: archetypes[2].monthlyTMean[m],
    };
  });

  return {
    uWall,
    uRoof,
    uSlab,
    uWindow,
    archetypes,
    buildingHeatingThMwh: Number((buildingHeatingThKwh / 1000).toFixed(1)),
    buildingCoolingThMwh: Number((buildingCoolingThKwh / 1000).toFixed(1)),
    buildingHeatingElMwh: Number((buildingHeatingThKwh / 1000 / params.copHeating).toFixed(1)),
    buildingCoolingElMwh: Number((buildingCoolingThKwh / 1000 / params.eerCooling).toFixed(1)),
    tExtHourly: tExtArr,
    bedroomMaxTempAugust: archetypes[0].maxIndoorTemp,
    bedroomHoursAbove28: archetypes[0].hoursAbove28,
    bedroomHoursBelow18: archetypes[0].hoursBelow18,
    monthlyBalance,
    annualFluxesMwh: [
      { name: "Pertes transmission", valueMwh: Number((totalTransLossWh / 1e6).toFixed(1)), type: "loss" },
      { name: "Pertes ventilation/inf.", valueMwh: Number((totalVentLossWh / 1e6).toFixed(1)), type: "loss" },
      { name: "Apports solaires", valueMwh: Number((totalSolarGainWh / 1e6).toFixed(1)), type: "gain" },
      { name: "Apports internes", valueMwh: Number((totalInternalGainWh / 1e6).toFixed(1)), type: "gain" },
    ],
  };
}

export interface ScenarioSummary {
  id: string;
  name: string;
  shortName: string;
  description: string;
  hvacElMwh: number;
  coolingThMwh: number;
  heatingThMwh: number;
  maxBedTemp: number;
  discomfortHours28: number;
  savingsPct: number;
  params: SimulationParams;
}

export const SCENARIO_CONFIGS: { id: string; name: string; shortName: string; desc: string; params: SimulationParams }[] = [
    {
      id: "base",
      name: "Référence (Base)",
      shortName: "Base",
      desc: "Murs R=1,60 · Toit R=1,75 · Uw=1,5 · g=0,58 · Ombrage 35% · Pas de surventilation",
      params: { ...DEFAULT_SIM_PARAMS },
    },
    {
      id: "insul",
      name: "S1 — Isolation renforcée",
      shortName: "S1 Isolation+",
      desc: "Laine de roche murs R=2,80 · Toiture R=3,50 · Étanchéité renforcée (0,25 ACH)",
      params: { ...DEFAULT_SIM_PARAMS, wallInsulationR: 2.8, roofInsulationR: 3.5, infiltrationAch: 0.25 },
    },
    {
      id: "shading",
      name: "S2 — Brise-Soleil & Vitrage Solaire",
      shortName: "S2 Solaire",
      desc: "Lamelles orientées optimisées (65% masquage) + vitrage contrôle solaire g=0,38, Uw=1,2",
      params: { ...DEFAULT_SIM_PARAMS, shadingFactor: 0.35, glazingShgc: 0.38, windowUw: 1.2 },
    },
    {
      id: "nightvent",
      name: "S3 — Surventilation Nocturne Passive",
      shortName: "S3 Night-Vent",
      desc: "Ventilation nocturne naturelle (3,0 ACH) des 100 chambres quand T_ext < T_int",
      params: { ...DEFAULT_SIM_PARAMS, nightVentilationAch: 3.0 },
    },
    {
      id: "bioclim",
      name: "S4 — Bouquet Bioclimatique Complet",
      shortName: "S4 Bioclim.",
      desc: "Isolation RTCM+ + Brise-soleil 65% + Vitrage g=0,38 + Surventilation 3,5 ACH + PAC COP 4,2 / EER 4,0",
      params: {
        ...DEFAULT_SIM_PARAMS,
        wallInsulationR: 2.8,
        roofInsulationR: 3.5,
        windowUw: 1.2,
        glazingShgc: 0.38,
        shadingFactor: 0.35,
        infiltrationAch: 0.25,
        nightVentilationAch: 3.5,
        copHeating: 4.2,
        eerCooling: 4.0,
      },
    },
];

export function runScenarioSuite(weather: WeatherDataset): ScenarioSummary[] {
  const configs = SCENARIO_CONFIGS;
  let baseHvac = 1;
  return configs.map((c, idx) => {
    const res = runDynamicSimulation(weather, c.params);
    const hvacEl = Number((res.buildingHeatingElMwh + res.buildingCoolingElMwh).toFixed(1));
    if (idx === 0) baseHvac = Math.max(0.1, hvacEl);
    const savingsPct = idx === 0 ? 0 : Math.round(((baseHvac - hvacEl) / baseHvac) * 100);
    return {
      id: c.id,
      name: c.name,
      shortName: c.shortName,
      description: c.desc,
      hvacElMwh: hvacEl,
      coolingThMwh: res.buildingCoolingThMwh,
      heatingThMwh: res.buildingHeatingThMwh,
      maxBedTemp: res.bedroomMaxTempAugust,
      discomfortHours28: res.bedroomHoursAbove28,
      savingsPct,
      params: c.params,
    };
  });
}
