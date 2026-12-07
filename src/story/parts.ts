import {
  BUILDING_CONSTANTS as B,
  CPS_ENERGY_BALANCE,
  GLAZING_SCHEDULE,
  INDIVIDUAL_ZONES,
  ROOF_LAYERS_DEFAULT,
  SLAB_LAYERS_DEFAULT,
  WALL_LAYERS_DEFAULT,
  type EnvelopeLayer,
} from "../data/projectData";
import {
  DEFAULT_SIM_PARAMS,
  RSE_ROOF,
  RSE_WALL,
  RSI_ROOF,
  RSI_SLAB,
  RSI_WALL,
  R_GROUND,
  computeAssemblyU,
  type FullSimulationOutput,
  type SimulationParams,
} from "../engine/thermalEngine";
import { layerFill, statusToProv } from "../ui/materials";
import type { Fact } from "./phases";

/** Clickable parts of the 3D model. */
export type PartId = "ground" | "floor" | "columns" | "walls" | "stairs" | "glazing" | "roof" | "collectors" | "louvers";
export type Side = "S" | "N" | "E" | "O";
export type GlazingCode = "F1" | "P1" | "F3" | "F2";

export interface PartHit {
  part: PartId;
  point: [number, number, number];
  level: number;
  side: Side;
  /** true when the hit lies on the central body (|x| < 16 m) rather than a wing */
  core: boolean;
  glazing?: GlazingCode;
}

export interface PartLayer {
  name: string;
  cm: number;
  r: number;
  color: string;
  source: Fact["source"];
}

export interface PartDetail {
  kicker: string;
  title: string;
  body: string;
  facts: Fact[];
  layers?: { items: PartLayer[]; rsi: number; rse: number; u: number };
  doc?: { src: string; caption: string };
  action?: { label: string; target: string };
}

export interface PartContext {
  sim: FullSimulationOutput | null;
  params: SimulationParams;
  tMin: number;
}

const fr = (n: number, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

export const LEVEL_NAMES = ["rez-de-chaussée", "1er étage", "2e étage"];
const LEVEL_KEYS = ["R.D.C", "ETG 1", "ETG 2"] as const;
const SIDE_NAMES: Record<Side, string> = { S: "sud", N: "nord", E: "est", O: "ouest" };

const PART_NAMES: Record<PartId, string> = {
  ground: "Dallage sur terre-plein",
  floor: "Plancher intermédiaire",
  columns: "Poteaux",
  walls: "Murs extérieurs",
  stairs: "Cage d'escalier",
  glazing: "Menuiserie",
  roof: "Toiture-terrasse",
  collectors: "Capteurs solaires",
  louvers: "Lamelles brise-soleil",
};

const GLAZING_NAMES: Record<GlazingCode, string> = {
  F1: "Fenêtre F1",
  P1: "Porte-fenêtre P1",
  F3: "Baie F3",
  F2: "Châssis haut F2",
};

export function hoverLabel(h: PartHit): string {
  if (h.part === "glazing" && h.glazing) return `${GLAZING_NAMES[h.glazing]}, ${LEVEL_NAMES[h.level]}`;
  if (h.part === "floor" || h.part === "columns") return `${PART_NAMES[h.part]}, ${LEVEL_NAMES[h.level]}`;
  if (h.part === "walls" || h.part === "louvers") return `${PART_NAMES[h.part]}, façade ${SIDE_NAMES[h.side]}`;
  return PART_NAMES[h.part];
}

function layersOf(layers: EnvelopeLayer[], rsi: number, rse: number, insulationR?: number): PartDetail["layers"] {
  const res = computeAssemblyU(layers, rsi, rse, insulationR);
  return {
    items: layers.map((l, i) => ({
      name: l.name,
      cm: l.thicknessM * 100,
      r: res.rLayers[i].r,
      color: layerFill(l),
      source: statusToProv(l.status),
    })),
    rsi,
    rse,
    u: res.uValue,
  };
}

function levelStats(level: number) {
  const z = INDIVIDUAL_ZONES.filter((x) => x.level === LEVEL_KEYS[level]);
  return {
    rooms: z.filter((x) => x.type === "Chambre").length,
    count: z.length,
    area: z.reduce((a, x) => a + x.area, 0),
    residents: z.filter((x) => x.type === "Chambre").reduce((a, x) => a + x.occupants, 0),
  };
}

type RoomKind = "chambre" | "etude" | "repas" | "sanitaires";

function roomBehind(h: PartHit): RoomKind {
  if (h.glazing === "F3") return "etude";
  if (h.glazing === "F2") return "sanitaires";
  if (h.level === 0 && h.side === "N" && h.core) return "repas";
  return "chambre";
}

function roomFacts(h: PartHit, ctx: PartContext): Fact[] {
  const kind = roomBehind(h);
  const sim = ctx.sim;
  if (kind === "sanitaires") {
    return [{ label: "Local desservi", value: "Sanitaires", unit: "hors zonage", source: "fourni" }];
  }
  if (kind === "chambre") {
    const facts: Fact[] = [
      { label: "Local desservi", value: `Chambre ${SIDE_NAMES[h.side]}`, unit: "20 m²", source: "fourni" },
      { label: "Résidents  /  climatisation", value: "2  /  aucune", source: "fourni" },
    ];
    if (sim) {
      const a = h.side === "S" ? sim.archetypes[0] : sim.archetypes[1];
      facts.push(
        { label: `Maximum simulé, ${a.name.split("—")[1]?.trim() ?? a.name}`, value: fr(a.maxIndoorTemp, 1), unit: "°C", source: "calcule" },
        { label: "Heures au-dessus de 28 °C", value: fr(a.hoursAbove28), unit: "h/an", source: "calcule" }
      );
    }
    return facts;
  }
  const a = sim ? (kind === "etude" ? sim.archetypes[2] : sim.archetypes[3]) : null;
  const facts: Fact[] = [
    {
      label: "Local desservi",
      value: kind === "etude" ? "Salle d'étude" : "Salle à manger",
      unit: kind === "etude" ? "57,5 m²" : "52,5 m²",
      source: "fourni",
    },
    { label: "Climatisation", value: "Appareil collectif", source: "hypothese" },
  ];
  if (a) {
    facts.push(
      { label: "Besoin de chauffage simulé, par salle", value: fr(a.heatingThKwh), unit: "kWh th/an", source: "calcule" },
      { label: "Besoin de froid simulé, par salle", value: fr(a.coolingThKwh), unit: "kWh th/an", source: "calcule" }
    );
  }
  return facts;
}

export function partDetail(h: PartHit, ctx: PartContext): PartDetail {
  const p = ctx.params ?? DEFAULT_SIM_PARAMS;
  const level = LEVEL_NAMES[h.level];
  const dT = 20 - ctx.tMin;

  switch (h.part) {
    case "glazing": {
      const code = h.glazing ?? "F1";
      const g = GLAZING_SCHEDULE.find((x) => x.code === code)!;
      const lossW = p.windowUw * g.unitArea * dT;
      return {
        kicker: `${level}, façade ${SIDE_NAMES[h.side]}`,
        title: `${GLAZING_NAMES[code]} : ${g.label.toLowerCase()}`,
        body: `Menuiserie PVC double vitrage. ${g.location}. Le modèle retient 480 m² vitrés au total, contre 488,32 m² au détail des menuiseries.`,
        facts: [
          { label: "Dimensions", value: `${fr(g.w, 2)} × ${fr(g.h, 2)}`, unit: "m", source: "fourni" },
          { label: "Surface unitaire  /  quantité", value: `${fr(g.unitArea, 2)} m²  /  ${g.qty}`, source: "fourni" },
          { label: "Uw  /  Ug", value: `${fr(p.windowUw, 2)}  /  1,10`, unit: "W/m²·K", source: "fourni" },
          { label: "Facteur solaire g", value: fr(p.glazingShgc, 2), source: "hypothese" },
          { label: `Perte à ${fr(ctx.tMin, 1)} °C dehors, 20 °C dedans`, value: fr(lossW), unit: "W", source: "calcule" },
          ...roomFacts(h, ctx),
        ],
        doc: { src: h.level === 0 ? "/plans/rdc-menuiserie.webp" : "/plans/etg2-menuiserie.webp", caption: h.level === 0 ? "Menuiseries du rez-de-chaussée, P001" : "Menuiseries du 2e étage, P003" },
        action: { label: "Régler le vitrage dans le simulateur", target: "simulation" },
      };
    }
    case "walls": {
      const layers = layersOf(WALL_LAYERS_DEFAULT, RSI_WALL, RSE_WALL, p.wallInsulationR);
      const h0 = layers!.u * B.exteriorDoubleWallAreaM2;
      return {
        kicker: `Façade ${SIDE_NAMES[h.side]}, ${level}`,
        title: "Double cloison isolée",
        body: "Deux parois de brique creuse 8T enserrent un panneau de laine de roche. Le U vaut pour la paroi complète, résistances superficielles comprises.",
        facts: [
          { label: "Surface des murs extérieurs", value: fr(B.exteriorDoubleWallAreaM2), unit: "m²", source: "fourni" },
          { label: "R isolant retenu", value: fr(p.wallInsulationR, 2), unit: "m²·K/W", source: "fourni" },
          { label: "U paroi complète", value: fr(layers!.u, 3), unit: "W/m²·K", source: "calcule" },
          { label: "Coefficient H = U·A", value: fr(h0), unit: "W/K", source: "calcule" },
          { label: `Perte totale à ${fr(ctx.tMin, 1)} °C`, value: fr((h0 * dT) / 1000, 1), unit: "kW", source: "calcule" },
        ],
        layers,
        doc: { src: h.side === "N" ? "/plans/facade-arriere.webp" : "/plans/facade-principale.webp", caption: h.side === "N" ? "Façade arrière, P007" : "Façade principale, P007" },
        action: { label: "Modifier l'isolant des murs", target: "enveloppe" },
      };
    }
    case "roof": {
      const layers = layersOf(ROOF_LAYERS_DEFAULT, RSI_ROOF, RSE_ROOF, p.roofInsulationR);
      return {
        kicker: "Au-dessus du 2e étage",
        title: "Toiture-terrasse isolée",
        body: "Protection lourde, étanchéité bicouche, isolant rigide, forme de pente et plancher corps creux. Les 38 chambres du 2e étage sont directement dessous.",
        facts: [
          { label: "Surface", value: fr(B.roofTerraceAreaM2), unit: "m²", source: "fourni" },
          { label: "R isolant retenu", value: fr(p.roofInsulationR, 2), unit: "m²·K/W", source: "fourni" },
          { label: "U toiture complète", value: fr(layers!.u, 3), unit: "W/m²·K", source: "calcule" },
          { label: "Coefficient H = U·A", value: fr(layers!.u * B.roofTerraceAreaM2), unit: "W/K", source: "calcule" },
          ...(ctx.sim
            ? [{ label: "Maximum simulé, chambre sud sous toiture", value: fr(ctx.sim.archetypes[0].maxIndoorTemp, 1), unit: "°C", source: "calcule" as const }]
            : []),
        ],
        layers,
        doc: { src: "/plans/etg2-faux-plafonds.webp", caption: "Faux plafonds du 2e étage, P003" },
        action: { label: "Modifier l'isolant de toiture", target: "enveloppe" },
      };
    }
    case "ground": {
      const layers = layersOf(SLAB_LAYERS_DEFAULT, RSI_SLAB, R_GROUND);
      return {
        kicker: "Sous le rez-de-chaussée",
        title: "Dallage sur terre-plein",
        body: "Hérissonnage de pierres sèches, dallage en béton armé et revêtement granito. Aucun isolant n'est prévu sous le dallage. La résistance du sol est une valeur équivalente supposée.",
        facts: [
          { label: "Surface", value: fr(B.groundSlabAreaM2), unit: "m²", source: "fourni" },
          { label: "U plancher bas, sol inclus", value: fr(layers!.u, 2), unit: "W/m²·K", source: "calcule" },
          { label: "Résistance équivalente du sol", value: fr(R_GROUND, 2), unit: "m²·K/W", source: "hypothese" },
          { label: "Locaux posés dessus", value: `${levelStats(0).count}`, unit: "locaux zonés", source: "fourni" },
        ],
        layers: { ...layers!, items: [...layers!.items].reverse() },
        doc: { src: "/plans/rdc-revetement.webp", caption: "Revêtements du rez-de-chaussée, P001" },
      };
    }
    case "floor":
    case "columns": {
      const s = levelStats(h.level);
      const isFloor = h.part === "floor";
      return {
        kicker: LEVEL_NAMES[h.level].replace(/^./, (c) => c.toUpperCase()),
        title: isFloor ? `Plancher haut du ${level}` : `Structure du ${level}`,
        body: isFloor
          ? "Plancher corps creux 15 + 5 cm entre deux niveaux. Il sépare des zones du même bâtiment : le modèle ne lui attribue pas de pertes vers l'extérieur."
          : "Les poteaux portent les planchers sur trois niveaux. Leur trame de 4 m est une représentation : les plans fournis ne cotent pas la structure.",
        facts: [
          { label: "Hauteur sous plafond", value: "3,20", unit: "m", source: "fourni" },
          { label: "Locaux zonés à ce niveau", value: fr(s.count), unit: `dont ${s.rooms} chambres`, source: "fourni" },
          { label: "Surface zonée", value: fr(s.area), unit: "m²", source: "calcule" },
          { label: "Volume zoné", value: fr(s.area * 3.2), unit: "m³", source: "calcule" },
          { label: "Résidents", value: fr(s.residents), source: "fourni" },
          ...(isFloor ? [] : [{ label: "Trame structurelle", value: "4,0", unit: "m", source: "hypothese" as const }]),
        ],
        doc: {
          src: h.level === 0 ? "/plans/rdc-faux-plafonds.webp" : "/plans/etg2-faux-plafonds.webp",
          caption: h.level === 0 ? "Faux plafonds du rez-de-chaussée, P001" : "Faux plafonds du 2e étage, P003",
        },
        action: { label: "Voir les locaux de ce niveau", target: "zones" },
      };
    }
    case "stairs": {
      const smoke = CPS_ENERGY_BALANCE.find((u) => u.id === "smoke")!;
      return {
        kicker: `Pignon ${SIDE_NAMES[h.side]}`,
        title: "Cage d'escalier d'extrémité",
        body: "Les deux pignons arrondis abritent les escaliers. Comme les circulations et les sanitaires, ils ne font pas partie des 104 locaux zonés.",
        facts: [
          { label: "Surface de référence", value: fr(B.referenceFloorAreaM2), unit: "m²", source: "calcule" },
          { label: "Surface des locaux zonés", value: fr(B.zonedRoomsAreaM2), unit: "m²", source: "fourni" },
          { label: "Surface non zonée", value: fr(B.referenceFloorAreaM2 - B.zonedRoomsAreaM2), unit: "m²", source: "calcule" },
          { label: "Désenfumage installé", value: fr(smoke.installedKw, 1), unit: "kW", source: "fourni" },
        ],
        doc: { src: "/plans/etg2-menuiserie.webp", caption: "Plan du 2e étage, P003" },
      };
    }
    case "collectors": {
      const dhw = CPS_ENERGY_BALANCE.find((u) => u.id === "dhw")!;
      return {
        kicker: "Sur la toiture-terrasse",
        title: "Capteurs solaires pour l'eau chaude",
        body: "Le CPS prévoit un chauffe-eau solaire de 500 L et deux de 300 L, chacun avec appoint électrique, plus deux chauffe-eau électriques de 50 L. Le nombre et la pose des capteurs dessinés ici sont indicatifs.",
        facts: [
          { label: "Stockage solaire", value: "1 × 500 + 2 × 300", unit: "L", source: "fourni" },
          { label: "Chauffe-eau électriques", value: "2 × 50", unit: "L", source: "fourni" },
          { label: "Électricité ECS et sanitaires", value: fr(dhw.annualKwh / 1000, 1), unit: "MWh/an", source: "hypothese" },
          { label: "Inclinaison", value: "34,65", unit: "° (latitude)", source: "hypothese" },
          { label: "Rayonnement horizontal annuel", value: "1 907", unit: "kWh/m²", source: "calcule" },
        ],
        action: { label: "Voir le bilan électrique", target: "bilan" },
      };
    }
    case "louvers":
      return {
        kicker: `Façade ${SIDE_NAMES[h.side]}, ${level}`,
        title: "Lamelles verticales",
        body: "Les plans dessinent des lamelles en bois, le CPS des lames métalliques orientables. Leur effet sur le soleil entrant reste une hypothèse, réglable dans le simulateur.",
        facts: [
          { label: "Lamelles sur les plans P007", value: "2 250", unit: "ml", source: "fourni" },
          { label: "Lames au CPS", value: "250", unit: "m²", source: "fourni" },
          { label: "Orientation des lames", value: "15 à 60", unit: "°", source: "fourni" },
          { label: "Part du soleil transmise, réglage actuel", value: fr(p.shadingFactor, 2), source: "hypothese" },
          ...(ctx.sim ? [{ label: "Heures > 28 °C, chambre sud 2e", value: fr(ctx.sim.bedroomHoursAbove28), unit: "h/an", source: "calcule" as const }] : []),
        ],
        doc: { src: "/plans/facade-principale.webp", caption: "Façade principale, P007" },
        action: { label: "Régler l'ombrage dans le simulateur", target: "simulation" },
      };
  }
}
