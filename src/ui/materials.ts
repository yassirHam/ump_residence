import type { DataStatus, EnvelopeLayer } from "../data/projectData";
import type { Provenance } from "./Provenance";

/* Muted, material-like fills: bricks warm, insulation timber, concretes olive greys */
export const LAYER_FILL = {
  plaster: "#d9d6cb",
  brick: "#8f5a43",
  insulation: "#cbb99f",
  concrete: "#6f746b",
  dark: "#2f312e",
  stone: "#555b52",
};

export function layerFill(l: EnvelopeLayer): string {
  const n = l.name.toLowerCase();
  if (n.includes("isolant")) return LAYER_FILL.insulation;
  if (n.includes("brique")) return LAYER_FILL.brick;
  if (n.includes("enduit") || n.includes("staff") || n.includes("granito")) return LAYER_FILL.plaster;
  if (n.includes("étanchéité")) return LAYER_FILL.dark;
  if (n.includes("hérisson")) return LAYER_FILL.stone;
  return LAYER_FILL.concrete;
}

export const statusToProv = (s: DataStatus): Provenance => (s === "Donnée CPS" ? "fourni" : s === "Calculée" ? "calcule" : "hypothese");
