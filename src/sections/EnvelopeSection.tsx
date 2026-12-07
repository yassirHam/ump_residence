import { useMemo, useState } from "react";
import { BUILDING_CONSTANTS as B, ROOF_LAYERS_DEFAULT, SLAB_LAYERS_DEFAULT, WALL_LAYERS_DEFAULT, type EnvelopeLayer } from "../data/projectData";
import { computeAssemblyU, RSE_ROOF, RSE_WALL, RSI_ROOF, RSI_SLAB, RSI_WALL, R_GROUND, type WeatherDataset } from "../engine/thermalEngine";
import { ProvenanceMark } from "../ui/Provenance";
import { LAYER_FILL as FILL, layerFill, statusToProv } from "../ui/materials";
import { Kpi, Section, SectionHead, Segmented, Slider, fr } from "../ui/kit";

type Element = "wall" | "roof" | "slab";

const CASES = [
  { id: "cold", label: "Nuit la plus froide", tExt: -2.1, tInt: 20, note: "−2,1 °C, minimum horaire 2025, consigne 20 °C" },
  { id: "jan", label: "Moyenne de janvier", tExt: 10.4, tInt: 20, note: "10,4 °C, moyenne de janvier 2025, consigne 20 °C" },
  { id: "hot", label: "Après-midi d'août", tExt: 40.5, tInt: 26, note: "40,5 °C, maximum d'août 2025, consigne 26 °C" },
] as const;

function CrossSection({ layers, rsi, rse, tExt, tInt, uValue }: { layers: EnvelopeLayer[]; rsi: number; rse: number; tExt: number; tInt: number; uValue: number }) {
  const W = 720;
  const H = 300;
  const padX = 56;
  const top = 36;
  const bottom = 236;
  const minW = 14;
  const raw = layers.map((l) => Math.max(minW, l.thicknessM * 1100));
  const scale = Math.min(1, (W - 2 * padX) / raw.reduce((a, b) => a + b, 0));
  const widths = raw.map((w) => w * scale);
  const x0 = (W - widths.reduce((a, b) => a + b, 0)) / 2;
  const rs = layers.map((l) => (l.fixedR !== undefined ? l.fixedR : l.thicknessM / l.lambda));
  const q = uValue * (tInt - tExt); // W/m2, positive = towards outside

  // Interface temperatures, exterior -> interior
  const temps: number[] = [];
  let t = tExt + q * rse;
  temps.push(t);
  rs.forEach((r) => {
    t += q * r;
    temps.push(t);
  });
  const tMin = Math.min(tExt, tInt) - 2;
  const tMax = Math.max(tExt, tInt) + 2;
  const yOf = (temp: number) => bottom - ((temp - tMin) / (tMax - tMin)) * (bottom - top);

  const xs: number[] = [x0];
  widths.forEach((w) => xs.push(xs[xs.length - 1] + w));
  const pts = [[x0 - 48, yOf(tExt)], ...xs.map((x, i) => [x, yOf(temps[i])]), [xs[xs.length - 1] + 48, yOf(tInt)]];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Coupe de la paroi et profil de température à travers les couches">
      <text x={x0 - 48} y={20} fill="var(--color-mute)" fontSize="11.5">
        Extérieur {fr(tExt, 1)} °C
      </text>
      <text x={xs[xs.length - 1] + 48} y={20} fill="var(--color-mute)" fontSize="11.5" textAnchor="end">
        Intérieur {fr(tInt, 1)} °C
      </text>
      {layers.map((l, i) => (
        <g key={l.name}>
          <rect x={xs[i]} y={top} width={widths[i]} height={bottom - top} fill={layerFill(l)} opacity={0.92} />
          {l.name.toLowerCase().includes("isolant") && (
            <path
              d={Array.from({ length: 14 }, (_, k) => {
                const y = top + 8 + k * 14;
                return `M${xs[i] + 3},${y} q${widths[i] / 4},-6 ${widths[i] / 2 - 3},0 t${widths[i] / 2 - 3},0`;
              }).join(" ")}
              stroke="#11130c"
              strokeOpacity={0.25}
              fill="none"
            />
          )}
          <line x1={xs[i]} x2={xs[i]} y1={top} y2={bottom} stroke="#11130c" strokeOpacity={0.6} />
        </g>
      ))}
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={q >= 0 ? "var(--color-ember-hi)" : "var(--color-track-hi)"} strokeWidth={2.2} />
      {xs.map((x, i) => (
        <g key={i}>
          <circle cx={x} cy={yOf(temps[i])} r={3} fill="var(--color-night)" stroke={q >= 0 ? "var(--color-ember-hi)" : "var(--color-track-hi)"} strokeWidth={1.6} />
          {(i === 0 || i === xs.length - 1 || Math.abs(temps[i] - temps[i - 1]) > 2.5) && (
            <text x={x} y={yOf(temps[i]) - 9} fill="var(--color-paper)" fontSize="11" textAnchor="middle" className="num">
              {fr(temps[i], 1)}°
            </text>
          )}
        </g>
      ))}
      {layers.map((l, i) => (
        <text key={l.name} x={xs[i] + widths[i] / 2} y={bottom + 18} fill="var(--color-mute)" fontSize="10.5" textAnchor="middle" className="num">
          {fr(l.thicknessM * 100, l.thicknessM < 0.01 ? 1 : 0)}
        </text>
      ))}
      <text x={W / 2} y={bottom + 36} fill="var(--color-mute)" fontSize="11" textAnchor="middle">
        Épaisseurs en cm. La chute de température dans chaque couche est proportionnelle à sa résistance.
      </text>
      <g transform={`translate(${W / 2}, ${H - 4})`}>
        <text fill={q >= 0 ? "var(--color-ember-hi)" : "var(--color-track-hi)"} fontSize="12" textAnchor="middle" className="num">
          {q >= 0 ? "Flux sortant" : "Flux entrant"} {fr(Math.abs(q), 1)} W/m²
        </text>
      </g>
    </svg>
  );
}

export function EnvelopeSection({
  weather,
  wallR,
  roofR,
  windowUw,
  onWallR,
  onRoofR,
}: {
  weather: WeatherDataset | null;
  wallR: number;
  roofR: number;
  windowUw: number;
  onWallR: (v: number) => void;
  onRoofR: (v: number) => void;
}) {
  const [element, setElement] = useState<Element>("wall");
  const [caseId, setCaseId] = useState<(typeof CASES)[number]["id"]>("cold");
  const thermalCase = CASES.find((c) => c.id === caseId)!;

  const wall = useMemo(() => computeAssemblyU(WALL_LAYERS_DEFAULT, RSI_WALL, RSE_WALL, wallR), [wallR]);
  const roof = useMemo(() => computeAssemblyU(ROOF_LAYERS_DEFAULT, RSI_ROOF, RSE_ROOF, roofR), [roofR]);
  const slab = useMemo(() => computeAssemblyU(SLAB_LAYERS_DEFAULT, RSI_SLAB, R_GROUND), []);

  const cfg = {
    wall: { layers: WALL_LAYERS_DEFAULT.map((l) => (l.fixedR !== undefined ? { ...l, fixedR: wallR } : l)), rsi: RSI_WALL, rse: RSE_WALL, res: wall, area: B.exteriorDoubleWallAreaM2, label: "Murs extérieurs" },
    roof: { layers: ROOF_LAYERS_DEFAULT.map((l) => (l.name.toLowerCase().includes("isolant") ? { ...l, fixedR: roofR } : l)), rsi: RSI_ROOF, rse: RSE_ROOF, res: roof, area: B.roofTerraceAreaM2, label: "Toiture-terrasse" },
    slab: { layers: [...SLAB_LAYERS_DEFAULT].reverse(), rsi: RSI_SLAB, rse: R_GROUND, res: slab, area: B.groundSlabAreaM2, label: "Plancher bas" },
  }[element];

  const hdd = weather?.monthly2025.reduce((a, m) => a + m.hdd18, 0) ?? 1041;

  const breakdown = [
    { id: "wall", label: "Murs", u: wall.uValue, a: B.exteriorDoubleWallAreaM2, color: FILL.brick },
    { id: "win", label: "Vitrages", u: windowUw, a: B.retainedGlazingAreaM2, color: "var(--color-track-hi)" },
    { id: "roof", label: "Toiture", u: roof.uValue, a: B.roofTerraceAreaM2, color: FILL.insulation },
    { id: "slab", label: "Plancher bas", u: slab.uValue, a: B.groundSlabAreaM2, color: FILL.concrete },
  ].map((x) => ({ ...x, h: x.u * x.a }));
  const hTotal = breakdown.reduce((a, b) => a + b.h, 0);

  return (
    <Section id="enveloppe">
      <SectionHead
        title={
          <>
            Ce que retient
            <br />
            l'enveloppe
          </>
        }
        aside={
          <p className="text-[13px] leading-relaxed text-mute">
            Méthode NM ISO 6946 : U = 1 / (Rsi + Σ e/λ + Rse). Couches et épaisseurs du CPS et du classeur Données thermiques ; λ des briques 8T supposés.
          </p>
        }
      >
        Le cahier des charges impose une résistance minimale à l'isolant, pas à la paroi. Le calcul ajoute chaque couche et les échanges de surface. Modifiez
        l'isolant : la coupe, le flux et la simulation plus bas se recalculent.
      </SectionHead>

      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="mb-6 flex flex-wrap gap-3">
            <Segmented
              label="Paroi"
              value={element}
              onChange={setElement}
              options={[
                { value: "wall", label: "Murs" },
                { value: "roof", label: "Toiture" },
                { value: "slab", label: "Plancher bas" },
              ]}
            />
            <Segmented label="Situation" value={caseId} onChange={setCaseId} options={CASES.map((c) => ({ value: c.id, label: c.label }))} />
          </div>
          <CrossSection layers={cfg.layers} rsi={cfg.rsi} rse={cfg.rse} tExt={thermalCase.tExt} tInt={thermalCase.tInt} uValue={cfg.res.uValue} />
          <p className="mt-2 text-[12.5px] text-mute">{thermalCase.note}.</p>

          <table className="mt-10 w-full text-left text-[13.5px]">
            <caption className="sr-only">Composition de la paroi {cfg.label}</caption>
            <thead className="text-[12px] text-mute">
              <tr className="border-b border-rule">
                <th className="py-2 font-normal">Couche, de l'extérieur vers l'intérieur</th>
                <th className="py-2 text-right font-normal">e (cm)</th>
                <th className="py-2 text-right font-normal">λ (W/m·K)</th>
                <th className="py-2 text-right font-normal">R (m²·K/W)</th>
              </tr>
            </thead>
            <tbody className="num divide-y divide-rule">
              <tr className="text-mute">
                <td className="py-2">Résistance superficielle {element === "slab" ? "côté sol (équivalent)" : "extérieure"}</td>
                <td />
                <td />
                <td className="py-2 text-right">{fr(cfg.rse, 2)}</td>
              </tr>
              {cfg.layers.map((l) => {
                const r = l.fixedR !== undefined ? l.fixedR : l.thicknessM / l.lambda;
                return (
                  <tr key={l.name}>
                    <td className="py-2 text-soft">
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-[1px] align-middle" style={{ background: layerFill(l) }} />
                      <ProvenanceMark kind={statusToProv(l.status)} /> <span className="ml-1">{l.name}</span>
                    </td>
                    <td className="py-2 text-right text-paper">{fr(l.thicknessM * 100, l.thicknessM < 0.01 ? 1 : 1)}</td>
                    <td className="py-2 text-right text-paper">{l.fixedR !== undefined ? "—" : fr(l.lambda, 3)}</td>
                    <td className="py-2 text-right text-paper">{fr(r, 3)}</td>
                  </tr>
                );
              })}
              <tr className="text-mute">
                <td className="py-2">Résistance superficielle intérieure</td>
                <td />
                <td />
                <td className="py-2 text-right">{fr(cfg.rsi, 2)}</td>
              </tr>
              <tr className="border-t border-rule-strong">
                <td className="py-2.5 text-paper">Résistance totale  /  coefficient U</td>
                <td />
                <td />
                <td className="py-2.5 text-right text-paper">
                  {fr(cfg.res.rTotal, 2)}  /  <span className="text-timber-hi">{fr(cfg.res.uValue, 3)}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <aside className="lg:col-span-4">
          <div className="space-y-1">
            <Slider label="R isolant des murs" value={wallR} min={1.0} max={5} step={0.05} unit="m²·K/W" onChange={onWallR} source="fourni" hint="Minimum CPS 1,60" />
            <Slider label="R isolant de toiture" value={roofR} min={1.0} max={6} step={0.05} unit="m²·K/W" onChange={onRoofR} source="fourni" hint="Minimum CPS 1,75" />
          </div>
          <div className="mt-8 grid grid-cols-2 gap-6">
            <Kpi label={`U ${cfg.label.toLowerCase()}`} value={fr(cfg.res.uValue, 3)} unit="W/m²·K" source="calcule" tone="timber" />
            <Kpi label="Surface" value={fr(cfg.area)} unit="m²" source="fourni" />
            <Kpi
              label="Déperdition à cet instant"
              value={fr((cfg.res.uValue * cfg.area * Math.abs(thermalCase.tInt - thermalCase.tExt)) / 1000, 1)}
              unit="kW"
              source="calcule"
              tone={thermalCase.tExt > thermalCase.tInt ? "track" : "ember"}
            />
            <Kpi label="Indicateur annuel, DJU 18" value={fr((cfg.res.uValue * cfg.area * hdd * 24) / 1000)} unit="kWh" source="calcule" note="U·A·DJU·24, sans apports ni inertie" />
          </div>

          <div className="mt-12">
            <p className="display-tight text-lg text-paper">Où part la chaleur</p>
            <p className="mt-1 text-[13px] text-mute">Coefficient de transmission H = Σ U·A, ponts thermiques non comptés.</p>
            <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full">
              {breakdown.map((b) => (
                <div key={b.id} style={{ width: `${(b.h / hTotal) * 100}%`, background: b.color }} title={`${b.label} ${fr(b.h)} W/K`} />
              ))}
            </div>
            <dl className="num mt-4 divide-y divide-rule text-[13.5px]">
              {breakdown.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-1.5">
                  <dt className="flex items-center gap-2 text-soft">
                    <span className="h-2.5 w-2.5 rounded-[1px]" style={{ background: b.color }} />
                    {b.label}
                    <span className="text-mute">
                      {fr(b.u, 2)} × {fr(b.a)} m²
                    </span>
                  </dt>
                  <dd className="text-paper">
                    {fr(b.h)} W/K <span className="ml-1 text-mute">{fr((b.h / hTotal) * 100)} %</span>
                  </dd>
                </div>
              ))}
              <div className="flex items-center justify-between py-1.5">
                <dt className="text-paper">Total</dt>
                <dd className="text-paper">{fr(hTotal)} W/K</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </Section>
  );
}
