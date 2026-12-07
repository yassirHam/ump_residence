export type DataStatus = "Donnée CPS" | "Calculée" | "Hypothèse" | "Placeholder" | "Écart signalé";

export interface ZoneGroup {
  level: "R.D.C" | "ETG 1" | "ETG 2";
  type: "Chambre" | "Salle Etude" | "Salle Manger";
  unitArea: number;
  orientation: string;
  count: number;
}

export interface IndividualZone {
  id: string;
  level: "R.D.C" | "ETG 1" | "ETG 2";
  type: "Chambre" | "Salle Etude" | "Salle Manger";
  area: number;
  height: number;
  volume: number;
  orientation: string;
  isCorner: boolean;
  occupants: number;
  additiveOccupancy: boolean;
  hasAC: boolean;
  roofExposed: boolean;
  groundContact: boolean;
  wallSurfaceStatus: string;
  glazingNote: string;
  status: DataStatus;
}

export const BUILDING_CONSTANTS = {
  projectTitle: "Bâtiment Résidanat — UMP Oujda (R+2)",
  contract: "Construction du Bâtiment Résidanat",
  owner: "Université Mohammed Premier (UMP) d'Oujda",
  architect: "Hacene Rachim (Cabinet HR, Oujda)",
  bet: "Bureau d'études techniques",
  coordinates: "34° 39' 02\" N · 1° 54' 33\" O",
  altitudeM: 613,
  levels: 3,
  ceilingHeightM: 3.2,
  totalHeightM: 9.6,
  referenceFloorAreaM2: 3905,
  zonedRoomsAreaM2: 2220,
  zonedRoomsVolumeM3: 7104,
  roofTerraceAreaM2: 1381,
  groundSlabAreaM2: 1047,
  exteriorDoubleWallAreaM2: 2785,
  retainedGlazingAreaM2: 480,
  detailedGlazingAreaM2: 488.32,
  cartoucheGlazingAreaM2: 483.98,
  windowUw: 1.5,
  glassUg: 1.1,
  wallInsulationRMin: 1.6,
  roofInsulationRMin: 1.75,
  totalBedrooms: 100,
  totalListedRooms: 104,
  occupantsPerBedroom: 2,
  totalBedroomOccupants: 200,
  totalBuildingOccupantsAdditive: 206,
  bedroomACUnits: 0,
  collectiveACUnits: 20,
  preliminaryAnnualEnergyKwh: 224981.32,
  preliminaryIntensityKwhM2: 57.61,
  peakDemandKw: 103.1,
  installedPowerKw: 215.46,
};

export const ZONING_GROUPS: ZoneGroup[] = [
  { level: "R.D.C", type: "Chambre", unitArea: 20, orientation: "SUD", count: 12 },
  { level: "R.D.C", type: "Chambre", unitArea: 20, orientation: "NORD", count: 8 },
  { level: "R.D.C", type: "Chambre", unitArea: 20, orientation: "EST+SUD", count: 1 },
  { level: "R.D.C", type: "Chambre", unitArea: 20, orientation: "EST+NORD", count: 1 },
  { level: "R.D.C", type: "Chambre", unitArea: 20, orientation: "OUEST+SUD", count: 1 },
  { level: "R.D.C", type: "Chambre", unitArea: 20, orientation: "OUEST+NORD", count: 1 },
  { level: "R.D.C", type: "Salle Etude", unitArea: 57.5, orientation: "SUD", count: 2 },
  { level: "R.D.C", type: "Salle Manger", unitArea: 52.5, orientation: "NORD", count: 2 },
  { level: "ETG 1", type: "Chambre", unitArea: 20, orientation: "SUD", count: 20 },
  { level: "ETG 1", type: "Chambre", unitArea: 20, orientation: "NORD", count: 14 },
  { level: "ETG 1", type: "Chambre", unitArea: 20, orientation: "EST+SUD", count: 1 },
  { level: "ETG 1", type: "Chambre", unitArea: 20, orientation: "EST+NORD", count: 1 },
  { level: "ETG 1", type: "Chambre", unitArea: 20, orientation: "OUEST+SUD", count: 1 },
  { level: "ETG 1", type: "Chambre", unitArea: 20, orientation: "OUEST+NORD", count: 1 },
  { level: "ETG 2", type: "Chambre", unitArea: 20, orientation: "SUD", count: 20 },
  { level: "ETG 2", type: "Chambre", unitArea: 20, orientation: "NORD", count: 14 },
  { level: "ETG 2", type: "Chambre", unitArea: 20, orientation: "EST+SUD", count: 1 },
  { level: "ETG 2", type: "Chambre", unitArea: 20, orientation: "EST+NORD", count: 1 },
  { level: "ETG 2", type: "Chambre", unitArea: 20, orientation: "OUEST+SUD", count: 1 },
  { level: "ETG 2", type: "Chambre", unitArea: 20, orientation: "OUEST+NORD", count: 1 },
];

export const INDIVIDUAL_ZONES: IndividualZone[] = (() => {
  const list: IndividualZone[] = [];
  let idx = 1;
  for (const g of ZONING_GROUPS) {
    for (let i = 0; i < g.count; i++) {
      const isRoom = g.type === "Chambre";
      list.push({
        id: `Z${String(idx).padStart(3, "0")}`,
        level: g.level,
        type: g.type,
        area: g.unitArea,
        height: 3.2,
        volume: Number((g.unitArea * 3.2).toFixed(1)),
        orientation: g.orientation,
        isCorner: g.orientation.includes("+"),
        occupants: isRoom ? 2 : g.type === "Salle Etude" ? 25 : 50,
        additiveOccupancy: isRoom,
        hasAC: !isRoom,
        roofExposed: g.level === "ETG 2",
        groundContact: g.level === "R.D.C",
        wallSurfaceStatus: "À compléter (plans cotés)",
        glazingNote: isRoom ? "Plans P001/P003: 1×F1 + 1×P1 (4,06 m²)" : "Grandes baies F3 + F1 (RDC)",
        status: isRoom ? "Donnée CPS" : "Hypothèse",
      });
      idx++;
    }
  }
  return list;
})();

export interface EnvelopeLayer {
  name: string;
  thicknessM: number;
  lambda: number;
  fixedR?: number;
  color: string;
  status: DataStatus;
  note: string;
}

export const WALL_LAYERS_DEFAULT: EnvelopeLayer[] = [
  { name: "Enduit extérieur monocouche / ciment", thicknessM: 0.02, lambda: 1.15, color: "#D6CBB8", status: "Donnée CPS", note: "20 mm (CPS Prix enduit)" },
  { name: "Brique creuse terre cuite 8T (ext.)", thicknessM: 0.1, lambda: 0.48, color: "#B85C3A", status: "Hypothèse", note: "Épaisseur/λ std 8T (CPS: 8T)" },
  { name: "Isolant laine de roche ACERMI", thicknessM: 0.06, lambda: 0.0375, fixedR: 1.6, color: "#E8B949", status: "Donnée CPS", note: "R ≥ 1,60 m²·K/W (CPS Prix 32)" },
  { name: "Brique creuse terre cuite 8T (int.)", thicknessM: 0.1, lambda: 0.48, color: "#C66B47", status: "Hypothèse", note: "Paroi intérieure double cloison" },
  { name: "Enduit intérieur mortier ciment", thicknessM: 0.02, lambda: 1.15, color: "#E6E1D8", status: "Donnée CPS", note: "15 mm dressage + 5 mm finition" },
];

export const ROOF_LAYERS_DEFAULT: EnvelopeLayer[] = [
  { name: "Protection lourde dalots béton + sable", thicknessM: 0.05, lambda: 1.6, color: "#9AA5B4", status: "Donnée CPS", note: "40 mm béton + 10 mm sable (1 361 m²)" },
  { name: "Étanchéité SBS bicouche (3 + 4 mm)", thicknessM: 0.007, lambda: 0.23, color: "#2D3748", status: "Donnée CPS", note: "7 mm bitume élastomère" },
  { name: "Isolant rigide toiture-terrasse ACERMI", thicknessM: 0.065, lambda: 0.037, fixedR: 1.75, color: "#E8923C", status: "Donnée CPS", note: "R ≥ 1,75 m²·K/W (CPS Prix 51)" },
  { name: "Pare-vapeur + forme de pente béton", thicknessM: 0.073, lambda: 1.4, color: "#7B8794", status: "Donnée CPS", note: "50 mm béton + 20 mm chape + SBS" },
  { name: "Plancher corps creux 15+5 cm", thicknessM: 0.2, lambda: 1.15, color: "#616E7C", status: "Donnée CPS", note: "Hourdis 15 cm + dalle BA 5 cm" },
  { name: "Plénum + faux plafond staff lisse 20 mm", thicknessM: 0.02, lambda: 0.35, fixedR: 0.22, color: "#EAE5DC", status: "Hypothèse", note: "Plénum ventilé faiblement + staff" },
];

export const SLAB_LAYERS_DEFAULT: EnvelopeLayer[] = [
  { name: "Revêtement granito poli + mortier", thicknessM: 0.065, lambda: 1.4, color: "#CBD2D9", status: "Donnée CPS", note: "50 mm mortier + 15 mm granito blanc" },
  { name: "Dallage béton armé B25", thicknessM: 0.13, lambda: 2.3, color: "#7B8794", status: "Donnée CPS", note: "13 cm BA (CPS Prix 9-10)" },
  { name: "Hérissonnage pierres sèches damées", thicknessM: 0.2, lambda: 1.2, color: "#52606D", status: "Donnée CPS", note: "20 cm sur terre-plein (1 047 m²)" },
];

export const GLAZING_SCHEDULE = [
  { code: "F1", label: "Fenêtre coulissante 2 vantaux", w: 1.6, h: 1.3, qty: 105, unitArea: 2.08, totalCalc: 218.4, cartouche: 214.24, location: "Chambres, lecture, réfectoires (RDC, R+1, R+2)" },
  { code: "P1", label: "Porte-fenêtre accès balcons/loggias", w: 0.9, h: 2.2, qty: 103, unitArea: 1.98, totalCalc: 203.94, cartouche: 203.94, location: "100 chambres + 3 accès RDC" },
  { code: "F3", label: "Grande baie vitrée collective", w: 4.0, h: 2.5, qty: 4, unitArea: 10.0, totalCalc: 40.0, cartouche: 40.0, location: "Façade principale RDC (lecture / réfectoires)" },
  { code: "P2", label: "Grande porte-fenêtre double", w: 3.0, h: 2.5, qty: 2, unitArea: 7.5, totalCalc: 15.0, cartouche: 15.0, location: "Façades latérales corps central RDC" },
  { code: "F2", label: "Châssis haut / imposte", w: 0.3, h: 0.3, qty: 122, unitArea: 0.09, totalCalc: 10.98, cartouche: 10.8, location: "Sanitaires, vestiaires, cuisine (R+2)" },
];

export interface CpsEndUse {
  id: string;
  label: string;
  shortLabel: string;
  installedKw: number;
  simultaneity: number;
  peakKw: number;
  annualKwh: number;
  sharePct: number;
  intensityKwhM2: number;
  color: string;
  status: DataStatus;
  isPlaceholder?: boolean;
  note: string;
}

export const CPS_ENERGY_BALANCE: CpsEndUse[] = [
  {
    id: "lighting",
    label: "Éclairage (LED, secours & détecteurs)",
    shortLabel: "Éclairage",
    installedKw: 28.74,
    simultaneity: 0.8,
    peakKw: 22.99,
    annualKwh: 57111.1,
    sharePct: 25.4,
    intensityKwhM2: 14.63,
    color: "#E8923C",
    status: "Calculée",
    note: "909 luminaires (400 spots 50W + 100 panels 40W + extérieurs) · heures/j hypothèse",
  },
  {
    id: "outlets",
    label: "Prises de courant (normales & 3×32A)",
    shortLabel: "Prises",
    installedKw: 52.1,
    simultaneity: 0.4,
    peakKw: 20.84,
    annualKwh: 48289.5,
    sharePct: 21.5,
    intensityKwhM2: 12.37,
    color: "#60A5FA",
    status: "Hypothèse",
    note: "214 prises normales (chambres incluses) + 4 prises triphasées 32A",
  },
  {
    id: "hvac",
    label: "Climatisation (locaux collectifs uniquement)",
    shortLabel: "Climatisation",
    installedKw: 29.67,
    simultaneity: 0.8,
    peakKw: 23.74,
    annualKwh: 32530.8,
    sharePct: 14.5,
    intensityKwhM2: 8.33,
    color: "#38B2AC",
    status: "Calculée",
    note: "20 appareils (16 splits réversibles + 4 gainables) · 0 clim dans les 100 chambres",
  },
  {
    id: "kitchen",
    label: "Cuisine collective & chambre froide",
    shortLabel: "Cuisine/Froid",
    installedKw: 27.5,
    simultaneity: 0.6,
    peakKw: 16.5,
    annualKwh: 31390.0,
    sharePct: 14.0,
    intensityKwhM2: 8.04,
    color: "#E05A47",
    status: "Placeholder",
    isPlaceholder: true,
    note: "PLACEHOLDER : pré-installations Prix 48 uniquement ; fiches équipements à valider",
  },
  {
    id: "it",
    label: "Informatique, onduleurs & sécurité (SSI/CCTV)",
    shortLabel: "IT & SSI",
    installedKw: 2.5,
    simultaneity: 1.0,
    peakKw: 2.5,
    annualKwh: 21910.6,
    sharePct: 9.7,
    intensityKwhM2: 5.61,
    color: "#A78BFA",
    status: "Hypothèse",
    note: "19 switches, 12 bornes Wi-Fi, 34 caméras IP, 4 onduleurs (η=94%), centrale incendie",
  },
  {
    id: "vmc",
    label: "Ventilation mécanique (VMC & air neuf)",
    shortLabel: "Ventilation",
    installedKw: 2.95,
    simultaneity: 1.0,
    peakKw: 2.95,
    annualKwh: 21204.5,
    sharePct: 9.4,
    intensityKwhM2: 5.43,
    color: "#34D399",
    status: "Calculée",
    note: "6 caissons VMC (5 416 m³/h, 24h/24) + 2 caissons air neuf (3 000 m³/h, 12h/j)",
  },
  {
    id: "dhw",
    label: "Eau chaude sanitaire (appoint élec.) & sanitaires",
    shortLabel: "ECS & Sanit.",
    installedKw: 17.2,
    simultaneity: 0.5,
    peakKw: 8.6,
    annualKwh: 6810.9,
    sharePct: 3.0,
    intensityKwhM2: 1.74,
    color: "#FBBF24",
    status: "Hypothèse",
    note: "2×50L élec. + 1×500L solaire + 2×300L solaires + 6 sèche-mains (apport solaire non compté)",
  },
  {
    id: "elevators",
    label: "Ascenseurs régénératifs (2 appareils)",
    shortLabel: "Ascenseurs",
    installedKw: 8.3,
    simultaneity: 0.6,
    peakKw: 4.98,
    annualKwh: 5548.0,
    sharePct: 2.5,
    intensityKwhM2: 1.42,
    color: "#94A3B8",
    status: "Hypothèse",
    note: "2× 6 pers. / 480 kg / 1,0 m/s sans local machine (marche + veille)",
  },
  {
    id: "smoke",
    label: "Désenfumage (essais périodiques secours)",
    shortLabel: "Désenfumage",
    installedKw: 46.5,
    simultaneity: 0.0,
    peakKw: 0.0,
    annualKwh: 186.0,
    sharePct: 0.1,
    intensityKwhM2: 0.05,
    color: "#64748B",
    status: "Calculée",
    note: "93 000 m³/h total (10 caissons 400°C/2h) · 4 h/an d'essais (dimensionnement GE)",
  },
];

export const AC_EQUIPMENT = [
  { prix: "152", model: "Split-system Plynth 9 000 BTU", qty: 4, btu: 9000, coolKw: 10.55, reversible: true, elecCoolKw: 3.3, elecHeatKw: 2.93 },
  { prix: "153", model: "Split-system Plynth 12 000 BTU", qty: 2, btu: 12000, coolKw: 7.03, reversible: true, elecCoolKw: 2.2, elecHeatKw: 1.95 },
  { prix: "154", model: "Split-system Plynth 18 000 BTU", qty: 6, btu: 18000, coolKw: 31.65, reversible: true, elecCoolKw: 9.89, elecHeatKw: 8.79 },
  { prix: "155", model: "Split-system Cassette 12 000 BTU", qty: 4, btu: 12000, coolKw: 14.07, reversible: true, elecCoolKw: 4.4, elecHeatKw: 3.91 },
  { prix: "156", model: "Climatiseur gainable 18 000 BTU", qty: 2, btu: 18000, coolKw: 10.55, reversible: false, elecCoolKw: 3.3, elecHeatKw: 0 },
  { prix: "157", model: "Climatiseur gainable 36 000 BTU", qty: 2, btu: 36000, coolKw: 21.1, reversible: false, elecCoolKw: 6.59, elecHeatKw: 0 },
];

export const DISCREPANCIES = [
  {
    topic: "Surface vitrée extérieure",
    retained: "480,00 m² (CPS BPU Prix 82 & project.txt)",
    conflict: "488,32 m² (somme L×h×Qté) · 483,98 m² (cartouche plans P001-P007)",
    rule: "Conserver 480 m² dans le modèle et tracer l'écart de +8,32 m² (+1,7%).",
  },
  {
    topic: "Climatisation des 100 chambres",
    retained: "0 appareil en chambre (20 appareils collectifs au CPS BPU)",
    conflict: "Donnees_Thermiques (feuille 8) mentionne à tort des splits en chambres (26 splits)",
    rule: "Règle impérative : les chambres sont non climatisées (évolution libre en été).",
  },
  {
    topic: "Zone climatique RTCM (Oujda)",
    retained: "Zone Z2 (RTCM Oujda par défaut dans Donnees_Thermiques)",
    conflict: "Zonages.xlsx (feuille Infos) indique Zone Z3",
    rule: "Signaler l'écart réglementaire ; série horaire de réanalyse Open-Meteo en attendant les relevés de la station Oujda-Angads (WMO 60115).",
  },
  {
    topic: "Capacité ECS solaire (CESI)",
    retained: "1×500 L + 2×300 L (1 100 L solaire + 2×50 L élec., CPS Prix 203-205)",
    conflict: "Donnees_Thermiques (feuille 8) mentionne 2×500 L + 2×300 L (1 600 L)",
    rule: "Retenir les quantités contractuelles du bordereau des prix (CPS p.148).",
  },
  {
    topic: "Brise-soleil / Lamelles de façade",
    retained: "250 m² métalliques inclinables 15°–60° (CPS)",
    conflict: "2 250 ml « Lamelles en bois » sur les plans architecturaux P007",
    rule: "Paramétrer le facteur d'ombrage solaire de façon interactive dans le simulateur.",
  },
  {
    topic: "Occupation par chambre",
    retained: "2 occupants / chambre (200 résidents, project.txt & feuille Occupants)",
    conflict: "Cellule B25 de l'onglet Hypothèses (hypo de consmm.xlsx) affiche 1,0 pers/chambre",
    rule: "Appliquer strictement 2 personnes par chambre conformément au cahier des charges.",
  },
  {
    topic: "Puissance des spots LED (Prix 106-107)",
    retained: "70 W et 50 W (hypo de consmm, feuille Éclairage D6-D7), utilisés dans le bilan de 224,98 MWh",
    conflict: "CPS p.93 et BPU p.144 : « Spot encastré LED 20W 2000lm »",
    rule: "À trancher : à 20 W, l'éclairage passe d'environ 57,1 à 34,0 MWh/an et le bilan à environ 201,9 MWh/an.",
  },
  {
    topic: "Sèche-mains (Prix 207)",
    retained: "6 × 1 200 W (hypo de consmm, feuille Équipements E27)",
    conflict: "CPS p.133 : « puissance électrique de 2750 W »",
    rule: "À trancher : à 2 750 W, la puissance installée passe de 7,2 à 16,5 kW (environ 1,8 MWh/an au lieu de 0,8).",
  },
  {
    topic: "Chauffe-eau 300 L (Prix 205)",
    retained: "2 × 300 L solaires (BPU p.148)",
    conflict: "CPS p.7 et p.132 : « chauffe-eau électrique 300 L »",
    rule: "Le CPS se contredit : faire confirmer par le BET si les 300 L sont solaires ou électriques.",
  },
];

export const MISSING_PARAMETERS = [
  { priority: "Haute", item: "Surfaces de murs extérieurs par orientation (N/S/E/O) et par zone", impact: "Calcul exact de Q_trans par local (plans P001-P007 sans cotations)", status: "232 cellules à compléter" },
  { priority: "Haute", item: "Facteur solaire vitrage (g / SHGC) & masque solaire des lamelles", impact: "Forte sensibilité sur Q_solaire et surchauffe estivale à Oujda", status: "Hypothèse paramétrable" },
  { priority: "Haute", item: "Épaisseurs & conductivités λ exactes des briques 8T et dalles", impact: "Calcul du coefficient U complet avec Rsi et Rse (NM ISO 6946)", status: "Calculateur intégré" },
  { priority: "Moyenne", item: "Affectation exacte des 20 climatiseurs aux locaux collectifs", impact: "Répartition chaud/froid entre salles d'étude, réfectoires et cuisine", status: "À confirmer (Bureau d'études techniques)" },
  { priority: "Moyenne", item: "Fiches techniques cuisine collective & chambre froide", impact: "Pèsent 14% (31,4 MWh/an) dans le bilan électrique préliminaire", status: "Placeholders" },
  { priority: "Moyenne", item: "Profils horaires réels & calendrier universitaire UMP", impact: "Fermetures estivales / week-ends / profils d'éclairage", status: "Profils documentés" },
];

export interface ConstructionStage {
  step: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  metrics: { label: string; value: string }[];
  baseImage: string;
  xrayImage?: string;
  baseLabel: string;
  xrayLabel?: string;
  assemblyTarget: number;
}

export const CONSTRUCTION_STAGES: ConstructionStage[] = [
  {
    step: "01",
    tag: "Implantation & Climat",
    title: "Ancrage sur le complexe sportif d'Oujda",
    subtitle: "34° 39' 02\" N · 1° 54' 33\" O · Altitude 613 m",
    description:
      "Implanté en bordure nord du complexe sportif de l'UMP, le bâtiment s'étire selon un axe longitudinal Est–Ouest. Cette géométrie expose les deux longues façades au Nord et au Sud tout en minimisant les pignons Est et Ouest face au soleil rasant semi-aride de l'Oriental.",
    metrics: [
      { label: "Emprise terrasse", value: "1 381 m²" },
      { label: "Amplitude Oujda", value: "-2,1°C → 40,8°C" },
      { label: "Irradiation GHI", value: "1 910+ kWh/m²/an" },
    ],
    baseImage: "/plans/site-map.webp",
    baseLabel: "Plan de situation — Complexe Sportif UMP Oujda (P001)",
    assemblyTarget: 0.12,
  },
  {
    step: "02",
    tag: "Infrastructure & RDC",
    title: "Dallage sur terre-plein et cœur collectif",
    subtitle: "R.D.C — 24 chambres · 2 salles d'étude · 2 réfectoires · Cuisine",
    description:
      "Le rez-de-chaussée repose sur un dallage armé de 1 047 m² (hérissonnage 20 cm + béton B25 13 cm). Il concentre l'ensemble des locaux collectifs climatisés (20 appareils CPS) au centre et 24 chambres non climatisées dans les ailes latérales. Passez le curseur sur le plan pour activer la lentille X-Ray Électricité (P004).",
    metrics: [
      { label: "Dallage bas RDC", value: "1 047 m²" },
      { label: "Locaux actifs RDC", value: "28 locaux (700 m²)" },
      { label: "Volume RDC (3,2 m)", value: "2 240 m³" },
    ],
    baseImage: "/plans/rdc-revetement.webp",
    xrayImage: "/plans/rdc-electricite.webp",
    baseLabel: "Plan P001 — RDC Revêtements & Zonage",
    xrayLabel: "Lentille X-Ray P004 — RDC Électricité & Luminaires",
    assemblyTarget: 0.38,
  },
  {
    step: "03",
    tag: "Élévation R+1 & R+2",
    title: "Double cloison isolée et 76 chambres d'étage",
    subtitle: "ETG 1 (38 ch.) + ETG 2 (38 ch.) · 2 785 m² de façades isolées",
    description:
      "Les deux étages supérieurs reproduisent une trame symétrique de 38 chambres par niveau (20 m² chacune, 2 occupants, 0 climatisation). L'enveloppe verticale associe double cloison en briques creuses 8T+8T et panneau de laine de roche ACERMI (R ≥ 1,60 m²·K/W). Le 2e étage subit l'exposition directe de la toiture-terrasse.",
    metrics: [
      { label: "Murs double cloison", value: "2 785 m²" },
      { label: "Isolant murs ACERMI", value: "R ≥ 1,60 m²·K/W" },
      { label: "Chambres R+1 & R+2", value: "76 ch. (152 rés.)" },
    ],
    baseImage: "/plans/etg2-menuiserie.webp",
    xrayImage: "/plans/etg2-electricite.webp",
    baseLabel: "Plan P003 — 2ème Étage Menuiserie (F1 + P1 par chambre)",
    xrayLabel: "Lentille X-Ray P006 — 2ème Étage Électricité & Réseaux",
    assemblyTarget: 0.68,
  },
  {
    step: "04",
    tag: "Enveloppe, Vitrages & Brise-Soleil",
    title: "Façades équipées PVC double vitrage et lamelles",
    subtitle: "480 m² vitrés (Uw = 1,5 W/m²·K) · Toiture isolée R ≥ 1,75 m²·K/W",
    description:
      "Les 336 menuiseries PVC double vitrage (Uw = 1,5 ; Ug = 1,1 W/m²·K) sont rythmées par des lamelles verticales elliptiques (2 250 ml bois sur plans / 250 m² métal au CPS) protégeant les baies des surchauffes solaires. En toiture-terrasse (1 381 m²), l'isolation rigide R ≥ 1,75 et les capteurs solaires ECS achèvent la fermeture thermique.",
    metrics: [
      { label: "Vitrage retenu", value: "480 m² (Uw 1,5)" },
      { label: "Isolant toiture", value: "R ≥ 1,75 m²·K/W" },
      { label: "ECS Solaire (CPS)", value: "1×500 L + 2×300 L" },
    ],
    baseImage: "/plans/facade-principale.webp",
    xrayImage: "/plans/facade-arriere.webp",
    baseLabel: "Plan P007 — Façade Principale & Lamelles verticales",
    xrayLabel: "Comparaison P007 — Façade Arrière (Sanitaires & Chambres Nord)",
    assemblyTarget: 0.88,
  },
  {
    step: "05",
    tag: "Bâtiment Achevé",
    title: "Résidanat UMP Oujda — Synthèse en phase conception",
    subtitle: "3 905 m² surface de référence · 100 chambres · 200 résidents · 224,98 MWh/an (prélim.)",
    description:
      "Le bâtiment complet réunit 100 chambres (2 000 m²), 2 salles d'étude (115 m²), 2 réfectoires (105 m²), cuisine, blocs sanitaires et circulations sur 3 905 m² de planchers finis. L'enjeu énergétique central révélé par la simulation : maîtriser le confort d'été dans les chambres non climatisées et optimiser les 225 MWh/an de charges électriques.",
    metrics: [
      { label: "Surface référence", value: "3 905 m²" },
      { label: "Bilan CPS prélim.", value: "57,6 kWh/m²/an" },
      { label: "Puissance appelée", value: "103,1 kW (114,6 kVA)" },
    ],
    baseImage: "/plans/hero-render.webp",
    baseLabel: "Perspective architecturale — Cabinet Hacene Rachim (P001)",
    assemblyTarget: 1.0,
  },
];

export const TEN_STEPS_ROADMAP = [
  { step: 1, title: "Audit des classeurs Excel & plans PDF", status: "Terminé", detail: "3 classeurs uniques + 6 plans P001–P007 extraits, 6 écarts documentés dans docs/." },
  { step: 2, title: "Classeur d'entrée UMP_Oujda_zones_entree_simulation.xlsx", status: "Terminé", detail: "6 feuilles générées, 104 locaux Z001–Z104, formules Excel natives." },
  { step: 3, title: "Script Python demarrage_simulation_UMP_Oujda.py", status: "Terminé", detail: "Exécuté et validé (104 locaux, 2 220 m², 7 104 m³, 0 clim chambres, 6 CSV exportés)." },
  { step: 4, title: "Protocole de complétion des 232 cellules de façades", status: "Documenté", detail: "Guides de relevé par orientation et réconciliation 480 vs 488,32 m²." },
  { step: 5, title: "Implémentation des équations physiques", status: "Interactif", detail: "R=e/λ, U=1/Rtot, Q_trans, Q_vent, Q_occ, Euler 1-nœud, COP/EER actifs en direct." },
  { step: 6, title: "Intégration météo horaire Oujda (8 760 h + 2026)", status: "Intégré", detail: "Réanalyse Open-Meteo 2025 (T_ext, GHI, DNI, DHI, HR) et 2026 jusqu'au 5 décembre." },
  { step: 7, title: "Modèle thermique dynamique par zone", status: "Interactif", detail: "Résolution horaire Euler sur 4 zones représentatives (chambres libres + collectifs CVC)." },
  { step: 8, title: "Intégration équipements & bilans électriques", status: "Intégré", detail: "Distinction kWh thermiques vs kWh électriques + tableau complet CPS 224,98 MWh/an." },
  { step: 9, title: "Graphiques, tableaux & synthèse annuelle", status: "Interactif", detail: "Courbes horaires, bilans mensuels, flux thermiques et explorateur 104 zones." },
  { step: 10, title: "Comparaison de 5 scénarios d'amélioration", status: "Interactif", detail: "RTCM+, brise-soleil, vitrage bas-émissif + surventilation nocturne, bouquet bioclimatique." },
];
