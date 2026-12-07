import { useMemo, useState } from "react";
import { INDIVIDUAL_ZONES, type IndividualZone } from "../data/projectData";
import { ProvenanceMark } from "../ui/Provenance";
import { Section, SectionHead, Segmented, fr } from "../ui/kit";

type Level = IndividualZone["level"];
type Mode = "orientation" | "systems" | "exposure";

const LEVELS: { value: Level; label: string }[] = [
  { value: "R.D.C", label: "Rez-de-chaussée" },
  { value: "ETG 1", label: "1er étage" },
  { value: "ETG 2", label: "2e étage" },
];

type Slot = IndividualZone | "gap";

/** Arrange a level's zones the way the plan does: west on the left, south row at the bottom. */
function layout(level: Level): { north: Slot[]; south: Slot[] } {
  const z = INDIVIDUAL_ZONES.filter((x) => x.level === level);
  const pick = (type: IndividualZone["type"], o: string) => z.filter((x) => x.type === type && x.orientation === o);
  const S = pick("Chambre", "SUD");
  const N = pick("Chambre", "NORD");
  const [ws] = pick("Chambre", "OUEST+SUD");
  const [wn] = pick("Chambre", "OUEST+NORD");
  const [es] = pick("Chambre", "EST+SUD");
  const [en] = pick("Chambre", "EST+NORD");
  if (level === "R.D.C") {
    const study = pick("Salle Etude", "SUD");
    const dining = pick("Salle Manger", "NORD");
    return {
      south: [ws, ...S.slice(0, 6), study[0], study[1], ...S.slice(6), es],
      north: [wn, ...N.slice(0, 4), dining[0], "gap", dining[1], ...N.slice(4), en],
    };
  }
  const half = Math.ceil(N.length / 2);
  return {
    south: [ws, ...S, es],
    north: [wn, ...N.slice(0, half), "gap", "gap", ...N.slice(half), en],
  };
}

function fillFor(z: IndividualZone, mode: Mode): string {
  if (mode === "systems") return z.hasAC ? "var(--color-track-hi)" : "var(--color-grid)";
  if (mode === "exposure") return z.roofExposed ? "var(--color-ember)" : z.groundContact ? "var(--color-zone-ground)" : "var(--color-zone-mid)";
  if (z.orientation === "SUD") return "var(--color-timber)";
  if (z.orientation === "NORD") return "var(--color-track-deep)";
  return z.orientation.includes("SUD") ? "var(--color-timber-hi)" : "var(--color-track-hi)";
}

const LEGENDS: Record<Mode, { c: string; l: string }[]> = {
  orientation: [
    { c: "var(--color-timber)", l: "Sud" },
    { c: "var(--color-track-deep)", l: "Nord" },
    { c: "var(--color-timber-hi)", l: "Angle avec sud" },
    { c: "var(--color-track-hi)", l: "Angle avec nord" },
  ],
  systems: [
    { c: "var(--color-track-hi)", l: "Climatisé, salle collective" },
    { c: "var(--color-grid)", l: "Sans climatisation" },
  ],
  exposure: [
    { c: "var(--color-ember)", l: "Sous la toiture-terrasse" },
    { c: "var(--color-zone-ground)", l: "Sur terre-plein" },
    { c: "var(--color-zone-mid)", l: "Étage intermédiaire" },
  ],
};

const roomWeight = (slots: Slot[]) => slots.reduce((a, s) => a + (s === "gap" ? 0 : s.area / 20), 0);

function Row({ slots, span, y, h, mode, sel, onSel }: { slots: Slot[]; span: number; y: number; h: number; mode: Mode; sel: string; onSel: (id: string) => void }) {
  const gaps = slots.filter((s) => s === "gap").length;
  const gapW = gaps ? Math.max(0.5, (span - roomWeight(slots)) / gaps) : 0;
  const weight = (s: Slot) => (s === "gap" ? gapW : s.area / 20);
  const total = slots.reduce((a, s) => a + weight(s), 0);
  const W = 1000;
  const gap = 3;
  let x = 0;
  return (
    <g>
      {slots.map((s, i) => {
        const w = (weight(s) / total) * W;
        const x0 = x;
        x += w;
        if (s === "gap") return null;
        const on = s.id === sel;
        return (
          <g key={s.id} onClick={() => onSel(s.id)} onMouseEnter={() => onSel(s.id)} className="cursor-pointer" role="button" aria-label={`${s.id}, ${s.type}, ${s.orientation}`} tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSel(s.id)}>
            <rect x={x0 + gap / 2} y={y} width={w - gap} height={h} fill={fillFor(s, mode)} stroke={on ? "var(--color-paper)" : "transparent"} strokeWidth={2} rx={1.5} />
            {w > 30 && (
              <text x={x0 + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize={w > 60 ? 12 : 9.5} fill={mode === "systems" && !s.hasAC ? "var(--color-mute)" : mode === "exposure" && !s.roofExposed ? "var(--color-paper)" : "var(--color-night)"} className="num pointer-events-none">
                {s.type === "Chambre" ? s.id.slice(1) : s.type === "Salle Etude" ? "Étude" : "Repas"}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

export function ZonesSection() {
  const [level, setLevel] = useState<Level>("ETG 2");
  const [mode, setMode] = useState<Mode>("orientation");
  const [sel, setSel] = useState("Z067");
  const rows = useMemo(() => layout(level), [level]);
  const span = Math.max(roomWeight(rows.north), roomWeight(rows.south));
  const zone = INDIVIDUAL_ZONES.find((z) => z.id === sel) ?? INDIVIDUAL_ZONES[0];
  const lv = INDIVIDUAL_ZONES.filter((z) => z.level === level);
  const totals = {
    n: lv.length,
    area: lv.reduce((a, z) => a + z.area, 0),
    vol: lv.reduce((a, z) => a + z.volume, 0),
    occ: lv.filter((z) => z.additiveOccupancy).reduce((a, z) => a + z.occupants, 0),
  };

  return (
    <Section id="zones">
      <SectionHead
        title={
          <>
            104 locaux,
            <br />
            un par un
          </>
        }
        aside={
          <p className="text-[13px] leading-relaxed text-mute">
            Disposition reprise des plans P001 et P003 : ouest à gauche, façade sud en bas. Identifiants Z001 à Z104 du classeur d'entrée de simulation.
          </p>
        }
      >
        Survolez ou sélectionnez un local pour lire sa fiche. Les chambres font toutes 20 m² sur 3,20 m de haut, pour deux résidents, et aucune n'est
        climatisée.
      </SectionHead>

      <div className="mb-8 flex flex-wrap gap-3">
        <Segmented label="Niveau" value={level} onChange={setLevel} options={LEVELS} />
        <Segmented
          label="Coloration"
          value={mode}
          onChange={setMode}
          options={[
            { value: "orientation", label: "Orientation" },
            { value: "systems", label: "Climatisation" },
            { value: "exposure", label: "Exposition" },
          ]}
        />
      </div>

      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="overflow-x-auto">
            <svg viewBox="-24 -26 1048 262" className="h-auto w-full min-w-[720px]" role="group" aria-label={`Locaux du niveau ${level}`}>
              <text x={-20} y={-10} fontSize={11} fill="var(--color-mute)">
                Nord
              </text>
              <text x={-20} y={232} fontSize={11} fill="var(--color-mute)">
                Sud
              </text>
              <text x={-22} y={110} fontSize={11} fill="var(--color-mute)">
                O
              </text>
              <text x={1012} y={110} fontSize={11} fill="var(--color-mute)">
                E
              </text>
              <Row slots={rows.north} span={span} y={0} h={86} mode={mode} sel={sel} onSel={setSel} />
              <rect x={0} y={92} width={1000} height={30} fill="none" stroke="var(--color-rule)" strokeDasharray="3 4" />
              <text x={500} y={111} textAnchor="middle" fontSize={11} fill="var(--color-mute)">
                Circulation, sanitaires et locaux non zonés
              </text>
              <Row slots={rows.south} span={span} y={128} h={86} mode={mode} sel={sel} onSel={setSel} />
            </svg>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-soft">
            {LEGENDS[mode].map((l) => (
              <span key={l.l} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-[1px]" style={{ background: l.c, outline: l.c === "var(--color-grid)" ? "1px solid var(--color-rule-strong)" : undefined }} />
                {l.l}
              </span>
            ))}
          </div>
          <dl className="num mt-10 grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              ["Locaux", fr(totals.n)],
              ["Surface", `${fr(totals.area)} m²`],
              ["Volume", `${fr(totals.vol)} m³`],
              ["Résidents", fr(totals.occ)],
            ].map(([k, v]) => (
              <div key={k} className="border-t border-rule pt-3">
                <dt className="text-[13px] text-soft">{k}</dt>
                <dd className="display-tight mt-1 text-2xl text-paper">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <aside className="lg:col-span-4" aria-live="polite">
          <p className="num display text-6xl text-paper">{zone.id}</p>
          <p className="mt-2 text-[15px] text-soft">
            {zone.type === "Chambre" ? "Chambre" : zone.type === "Salle Etude" ? "Salle d'étude" : "Salle à manger"}, {zone.level}, {zone.orientation.toLowerCase()}
          </p>
          <dl className="num mt-6 divide-y divide-rule border-y border-rule text-[13.5px]">
            {[
              ["Surface au sol", `${fr(zone.area, 1)} m²`, "fourni"],
              ["Hauteur sous plafond", "3,20 m", "fourni"],
              ["Volume", `${fr(zone.volume, 1)} m³`, "calcule"],
              ["Occupants", zone.type === "Chambre" ? "2" : `${zone.occupants} en pointe`, zone.type === "Chambre" ? "fourni" : "hypothese"],
              ["Climatisation", zone.hasAC ? "Oui, appareil collectif" : "Non", zone.hasAC ? "hypothese" : "fourni"],
              ["Toiture au-dessus", zone.roofExposed ? "Oui" : "Non", "calcule"],
              ["Sur terre-plein", zone.groundContact ? "Oui" : "Non", "calcule"],
              ["Vitrage", zone.glazingNote, "fourni"],
              ["Murs extérieurs par façade", "À relever sur plans cotés", "hypothese"],
            ].map(([k, v, s]) => (
              <div key={k} className="flex items-baseline justify-between gap-4 py-2">
                <dt className="flex items-center gap-2 text-soft">
                  <ProvenanceMark kind={s as "fourni" | "calcule" | "hypothese"} />
                  {k}
                </dt>
                <dd className="text-right text-paper">{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </Section>
  );
}
