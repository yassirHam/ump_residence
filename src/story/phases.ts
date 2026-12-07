import { BUILDING_CONSTANTS as B, GLAZING_SCHEDULE, WALL_LAYERS_DEFAULT, ROOF_LAYERS_DEFAULT, SLAB_LAYERS_DEFAULT } from "../data/projectData";
import { computeAssemblyU, RSI_WALL, RSE_WALL, RSI_ROOF, RSE_ROOF, RSI_SLAB, R_GROUND } from "../engine/thermalEngine";
import type { Provenance } from "../ui/Provenance";

export interface Fact {
  label: string;
  value: string;
  unit?: string;
  source: Provenance;
}

export interface Phase {
  id: string;
  name: string;
  title: string;
  body: string;
  facts: Fact[];
  /** Real document shown in the phase panel */
  doc?: { src: string; caption: string };
  /** Scroll progress range inside the pinned story, 0..1 */
  start: number;
  end: number;
}

const fmt = (n: number, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

const uWall = computeAssemblyU(WALL_LAYERS_DEFAULT, RSI_WALL, RSE_WALL).uValue;
const uRoof = computeAssemblyU(ROOF_LAYERS_DEFAULT, RSI_ROOF, RSE_ROOF).uValue;
const uSlab = computeAssemblyU(SLAB_LAYERS_DEFAULT, RSI_SLAB, R_GROUND).uValue;
const f1 = GLAZING_SCHEDULE.find((g) => g.code === "F1")!;
const p1 = GLAZING_SCHEDULE.find((g) => g.code === "P1")!;

export const PHASES: Phase[] = [
  {
    id: "site",
    name: "Le terrain",
    title: "Une parcelle au nord du complexe sportif",
    body:
      "La résidence s'implante en bordure nord du complexe sportif de l'Université Mohammed Premier. Le plan de masse la place en barre est–ouest : deux longues façades au nord et au sud, des pignons courts face au soleil rasant.",
    facts: [
      { label: "Latitude, longitude", value: "34,651 N  1,909 O", source: "fourni" },
      { label: "Altitude", value: fmt(B.altitudeM), unit: "m", source: "fourni" },
      { label: "Météo horaire", value: "Open-Meteo", unit: "réanalyse, point à 4 km", source: "hypothese" },
    ],
    doc: { src: "/plans/site-map.webp", caption: "Plan de masse, planche P001" },
    start: 0,
    end: 0.1,
  },
  {
    id: "trace",
    name: "Le tracé",
    title: "Le plan posé sur le sol",
    body:
      "Le zonage retient 104 locaux : 100 chambres de 20 m², 2 salles d'étude et 2 salles à manger. Ces 2 220 m² ne couvrent pas les circulations, sanitaires et locaux techniques : la surface de référence du bâtiment est de 3 905 m².",
    facts: [
      { label: "Locaux zonés", value: "104", source: "fourni" },
      { label: "Surface des locaux zonés", value: fmt(B.zonedRoomsAreaM2), unit: "m²", source: "fourni" },
      { label: "Surface de référence", value: fmt(B.referenceFloorAreaM2), unit: "m²", source: "calcule" },
    ],
    doc: { src: "/plans/etg2-menuiserie.webp", caption: "Plan menuiseries 2e étage, planche P003" },
    start: 0.1,
    end: 0.2,
  },
  {
    id: "slab",
    name: "Le dallage",
    title: "Dallage sur terre-plein",
    body:
      "Le rez-de-chaussée repose sur 20 cm de hérissonnage en pierres sèches, 13 cm de béton armé et un revêtement granito. Sans isolant sous dallage, c'est la paroi opaque la moins résistante du bâtiment.",
    facts: [
      { label: "Plancher bas", value: fmt(B.groundSlabAreaM2), unit: "m²", source: "fourni" },
      { label: "Composition", value: "20 + 13 + 6,5", unit: "cm", source: "fourni" },
      { label: "U plancher bas, sol inclus", value: fmt(uSlab, 2), unit: "W/m²·K", source: "calcule" },
    ],
    doc: { src: "/plans/rdc-revetement.webp", caption: "Revêtements du rez-de-chaussée, planche P001" },
    start: 0.2,
    end: 0.3,
  },
  {
    id: "structure",
    name: "La structure",
    title: "Trois niveaux de 3,20 m",
    body:
      "Poteaux et planchers montent niveau par niveau. Chaque étage offre 3,20 m sous plafond, la hauteur imposée au modèle. Le rez-de-chaussée accueille 24 chambres et les salles collectives, les étages 38 chambres chacun.",
    facts: [
      { label: "Niveaux", value: "R+2", source: "fourni" },
      { label: "Hauteur sous plafond", value: "3,20", unit: "m", source: "fourni" },
      { label: "Volume des locaux zonés", value: fmt(B.zonedRoomsVolumeM3), unit: "m³", source: "calcule" },
    ],
    doc: { src: "/plans/rdc-faux-plafonds.webp", caption: "Faux plafonds du rez-de-chaussée, planche P001" },
    start: 0.3,
    end: 0.46,
  },
  {
    id: "walls",
    name: "Les murs",
    title: "Double cloison isolée",
    body:
      "Brique creuse 8T, laine de roche, brique 8T, enduits intérieur et extérieur. Le coefficient U se calcule sur la paroi complète, résistances superficielles comprises, pas sur le seul isolant.",
    facts: [
      { label: "Murs extérieurs", value: fmt(B.exteriorDoubleWallAreaM2), unit: "m²", source: "fourni" },
      { label: "R isolant minimal", value: "1,60", unit: "m²·K/W", source: "fourni" },
      { label: "U paroi complète", value: fmt(uWall, 3), unit: "W/m²·K", source: "calcule" },
    ],
    doc: { src: "/plans/facade-principale.webp", caption: "Façade principale, planche P007" },
    start: 0.46,
    end: 0.58,
  },
  {
    id: "glazing",
    name: "Les menuiseries",
    title: "PVC double vitrage",
    body:
      "Chaque chambre reçoit une fenêtre F1 et une porte-fenêtre P1. Le détail des menuiseries totalise 488,32 m² ; le modèle retient 480 m², valeur imposée, et garde l'écart en note.",
    facts: [
      { label: "Surface vitrée retenue", value: "480", unit: "m²", source: "fourni" },
      { label: "Uw fenêtre  /  Ug vitrage", value: "1,5  /  1,1", unit: "W/m²·K", source: "fourni" },
      { label: `F1 ${fmt(f1.w, 2)} × ${fmt(f1.h, 2)}  ·  P1 ${fmt(p1.w, 2)} × ${fmt(p1.h, 2)}`, value: `${f1.qty} + ${p1.qty}`, unit: "unités", source: "fourni" },
    ],
    doc: { src: "/plans/rdc-menuiserie.webp", caption: "Menuiseries du rez-de-chaussée, planche P001" },
    start: 0.58,
    end: 0.68,
  },
  {
    id: "roof",
    name: "La toiture",
    title: "Toiture-terrasse isolée",
    body:
      "Plancher corps creux, forme de pente, isolant rigide, étanchéité bicouche, protection lourde. Les capteurs solaires alimentent un ballon de 500 L et deux de 300 L pour l'eau chaude sanitaire.",
    facts: [
      { label: "Toiture-terrasse", value: fmt(B.roofTerraceAreaM2), unit: "m²", source: "fourni" },
      { label: "R isolant minimal", value: "1,75", unit: "m²·K/W", source: "fourni" },
      { label: "U toiture complète", value: fmt(uRoof, 3), unit: "W/m²·K", source: "calcule" },
    ],
    doc: { src: "/plans/etg2-faux-plafonds.webp", caption: "Faux plafonds 2e étage, planche P003" },
    start: 0.68,
    end: 0.78,
  },
  {
    id: "louvers",
    name: "Les brise-soleil",
    title: "Lamelles verticales",
    body:
      "Les plans dessinent 2 250 ml de lamelles en bois ; le CPS chiffre 250 m² de lames métalliques orientables de 15° à 60°. Les deux documents divergent, donc le facteur d'ombrage reste un paramètre du simulateur.",
    facts: [
      { label: "Lamelles sur plans", value: "2 250", unit: "ml", source: "fourni" },
      { label: "Lames au CPS", value: "250", unit: "m²", source: "fourni" },
      { label: "Part du soleil transmise", value: "0,65", source: "hypothese" },
    ],
    doc: { src: "/plans/facade-arriere.webp", caption: "Façade arrière, planche P007" },
    start: 0.78,
    end: 0.88,
  },
  {
    id: "done",
    name: "Le bâtiment",
    title: "Résidanat UMP Oujda",
    body:
      "100 chambres, 200 résidents, aucune climatisation en chambre. Le bilan électrique préliminaire du CPS donne 225 MWh par an. La suite de la page simule ce que le bâtiment vit heure par heure.",
    facts: [
      { label: "Résidents", value: "200", unit: "2 par chambre", source: "fourni" },
      { label: "Bilan électrique préliminaire", value: fmt(B.preliminaryAnnualEnergyKwh / 1000, 1), unit: "MWh/an", source: "calcule" },
      { label: "Intensité", value: fmt(B.preliminaryIntensityKwhM2, 1), unit: "kWh/m²·an", source: "calcule" },
    ],
    doc: { src: "/plans/hero-render.webp", caption: "Perspective de l'architecte, planche P001" },
    start: 0.88,
    end: 1,
  },
];

export function phaseAt(p: number): number {
  for (let i = PHASES.length - 1; i >= 0; i--) if (p >= PHASES[i].start) return i;
  return 0;
}
