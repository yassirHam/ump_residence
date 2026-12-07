import { useEffect, useMemo } from "react";
import { Area, Bar, BarChart, Brush, CartesianGrid, Cell, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { COLLECTIVE_SCALE, DEFAULT_SIM_PARAMS, MONTH_START_HOUR, type FullSimulationOutput, type SimulationParams, type Year } from "../engine/thermalEngine";
import { MONTHS_SHORT, dayLabel, hourLabel, hourRange, periodLabel, type MonthSel, type YearMode } from "../lib/period";
import { PeriodPicker } from "../ui/PeriodPicker";
import { Measure, ToggleLegend, useToggleSet } from "../ui/charts";
import { AXIS, CHART, ChartTooltip, Section, SectionHead, Slider, fr } from "../ui/kit";
import { ProvenanceMark } from "../ui/Provenance";

export type Sims = Record<Year, FullSimulationOutput | null>;

interface PeriodResult {
  hours: number;
  maxBed: number;
  over28: number;
  under18: number;
  heatMwh: number;
  coolMwh: number;
  elecMwh: number;
}

/** Statistics of one simulated year over a period, limited to real weather hours. */
function periodResult(sim: FullSimulationOutput, month: MonthSel, realHours: number, p: SimulationParams): PeriodResult | null {
  const [a, b0] = hourRange(month);
  const b = Math.min(b0, realHours);
  if (b <= a) return null;
  const bed = sim.archetypes[0].tIntHourly;
  let maxBed = -Infinity;
  let over28 = 0;
  let under18 = 0;
  let heat = 0;
  let cool = 0;
  const cond = sim.archetypes.filter((x) => x.conditioned);
  for (let h = a; h < b; h++) {
    const t = bed[h];
    if (t > maxBed) maxBed = t;
    if (t > 28) over28++;
    if (t < 18) under18++;
    for (const z of cond) {
      heat += z.heatHourly[h] * z.countInBuilding * COLLECTIVE_SCALE;
      cool += z.coolHourly[h] * z.countInBuilding * COLLECTIVE_SCALE;
    }
  }
  const heatMwh = heat / 1e6;
  const coolMwh = cool / 1e6;
  return { hours: b - a, maxBed, over28, under18, heatMwh, coolMwh, elecMwh: heatMwh / p.copHeating + coolMwh / p.eerCooling };
}

const ZONES = [
  { key: "ext", label: "Extérieur", color: CHART.soft },
  { key: "s2", label: "Chambre sud, 2e", color: CHART.heat },
  { key: "n1", label: "Chambre nord, 1er", color: CHART.sun },
  { key: "st", label: "Salle d'étude", color: CHART.cool, dashed: true },
  { key: "di", label: "Salle à manger", color: CHART.leaf, dashed: true },
];
const ZONE_IDX: Record<string, number> = { s2: 0, n1: 1, st: 2, di: 3 };

export function SimulationSection({
  params,
  onParams,
  sims,
  realHours2026,
  year,
  month,
  onYear,
  onMonth,
}: {
  params: SimulationParams;
  onParams: (p: SimulationParams) => void;
  sims: Sims;
  realHours2026: number;
  year: YearMode;
  month: MonthSel;
  onYear: (y: YearMode) => void;
  onMonth: (m: MonthSel) => void;
}) {
  const set = <K extends keyof SimulationParams>(k: K) => (v: SimulationParams[K]) => onParams({ ...params, [k]: v });
  const years: Year[] = year === "compare" ? [2025, 2026] : [year];
  const main: Year = year === "compare" ? 2026 : year;
  const other: Year | null = year === "compare" ? 2025 : null;
  const realHours = (y: Year) => (y === 2026 ? realHours2026 : 8760);
  // Comparing two years doubles the lines: start from the essentials (outside + south bedroom)
  const defaultHidden = (y: YearMode) => (y === "compare" ? ["n12025", "n12026", "st2025", "st2026", "di2025", "di2026"] : ["di2025", "di2026"]);
  const [hidden, toggle, resetHidden] = useToggleSet(defaultHidden(year));
  useEffect(() => resetHidden(defaultHidden(year)), [year]); // eslint-disable-line react-hooks/exhaustive-deps

  const res = useMemo(() => {
    const r = (y: Year) => (sims[y] ? periodResult(sims[y]!, month, realHours(y), params) : null);
    return { 2025: r(2025), 2026: r(2026) } as Record<Year, PeriodResult | null>;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sims, month, params, realHours2026]);

  const pickerMonthly = useMemo<[number, number | null][]>(
    () =>
      MONTHS_SHORT.map((_, i) => {
        const a = sims[2025]?.archetypes[0].monthlyTMean[i] ?? 0;
        const realEnd = MONTH_START_HOUR[i] + 24 * 28;
        const b = sims[2026] && realEnd <= realHours2026 ? sims[2026]!.archetypes[0].monthlyTMean[i] : null;
        return [a, b];
      }),
    [sims, realHours2026]
  );

  /* Main trace: hourly for a month, daily means for the year */
  const trace = useMemo(() => {
    const [a, b] = hourRange(month);
    const step = month < 0 ? 24 : 1;
    const out: Record<string, number | null>[] = [];
    for (let h = a; h < b; h += step) {
      const row: Record<string, number | null> = { h };
      for (const y of years) {
        const s = sims[y];
        if (!s) continue;
        const real = h + step <= realHours(y);
        const avg = (arr: ArrayLike<number>) => {
          if (step === 1) return arr[h];
          let x = 0;
          for (let k = 0; k < 24; k++) x += arr[h + k];
          return x / 24;
        };
        const maxOf = (arr: ArrayLike<number>) => {
          if (step === 1) return arr[h];
          let x = -Infinity;
          for (let k = 0; k < 24; k++) x = Math.max(x, arr[h + k]);
          return x;
        };
        row[`ext${y}`] = real ? avg(s.tExtHourly) : null;
        row[`s2${y}`] = real ? (step === 1 ? s.archetypes[0].tIntHourly[h] : maxOf(s.archetypes[0].tIntHourly)) : null;
        row[`n1${y}`] = real ? (step === 1 ? s.archetypes[1].tIntHourly[h] : maxOf(s.archetypes[1].tIntHourly)) : null;
        row[`st${y}`] = real ? avg(s.archetypes[2].tIntHourly) : null;
        row[`di${y}`] = real ? avg(s.archetypes[3].tIntHourly) : null;
      }
      out.push(row);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sims, month, year, realHours2026]);

  /* Daily discomfort hours of the south bedroom on the 2nd floor */
  const discomfort = useMemo(() => {
    const [a, b] = hourRange(month);
    const out: { d: number; label: string; [k: string]: number | string | null }[] = [];
    for (let h = a; h < b; h += 24) {
      const row: { d: number; label: string; [k: string]: number | string | null } = { d: h, label: dayLabel(h) };
      for (const y of years) {
        const s = sims[y];
        if (!s) continue;
        if (h + 24 > realHours(y)) {
          row[`hot${y}`] = null;
          row[`cold${y}`] = null;
          continue;
        }
        let hot = 0;
        let cold = 0;
        for (let k = 0; k < 24; k++) {
          const t = s.archetypes[0].tIntHourly[h + k];
          if (t > 28) hot++;
          if (t < 18) cold++;
        }
        row[`hot${y}`] = hot;
        row[`cold${y}`] = -cold;
      }
      out.push(row);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sims, month, year, realHours2026]);

  const monthly = useMemo(
    () =>
      MONTHS_SHORT.map((m, i) => {
        const row: Record<string, number | string | null> = { month: m, i };
        for (const y of years) {
          const s = sims[y];
          const full = MONTH_START_HOUR[i] + 24 * 28 <= realHours(y);
          row[`heat${y}`] = s && full ? s.monthlyBalance[i].heatingThKwh / 1000 : null;
          row[`cool${y}`] = s && full ? -s.monthlyBalance[i].coolingThKwh / 1000 : null;
        }
        return row;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sims, year, realHours2026]
  );

  const sim = sims[main];
  const fluxes = sim?.annualFluxesMwh.map((f) => ({ name: f.name, value: f.type === "loss" ? -f.valueMwh : f.valueMwh, type: f.type })) ?? [];
  const changed = JSON.stringify(params) !== JSON.stringify(DEFAULT_SIM_PARAMS);
  const rMain = res[main];
  const rOther = other ? res[other] : null;
  const cmp = (f: (r: PeriodResult) => number) => (other ? { value: rOther ? f(rOther) : null, label: String(other) } : undefined);
  const [a, b] = hourRange(month);
  const ticks = month < 0 ? MONTH_START_HOUR.map((h) => h) : Array.from({ length: Math.ceil((b - a) / 120) }, (_, k) => a + k * 120 + 12);
  const legend = years.length > 1 ? ZONES.flatMap((z) => years.map((y) => ({ ...z, key: `${z.key}${y}`, label: `${z.label} ${y}`, dashed: y === 2026 }))) : ZONES.map((z) => ({ ...z, key: `${z.key}${years[0]}` }));
  const hiddenKey = (k: string) => hidden.has(k);
  const partial2026 = years.includes(2026) && b > realHours2026;

  return (
    <Section id="simulation">
      <SectionHead
        title={
          <>
            Le bâtiment,
            <br />
            heure par heure
          </>
        }
        aside={
          <p className="text-[13px] leading-relaxed text-mute">
            Bilan d'une zone à un nœud : C dT/dt = Q<sub>sol</sub> + Q<sub>int</sub> + Q<sub>chauf</sub> − Q<sub>froid</sub> − Q<sub>trans</sub> − Q
            <sub>vent</sub>, résolu par Euler explicite au pas de 30 min. Le modèle tourne sur l'année choisie ; en 2026, les heures sans données sont
            complétées par 2025 et exclues des chiffres.
          </p>
        }
      >
        Quatre zones représentatives : une chambre sud sous toiture, une chambre nord d'étage courant, une salle d'étude et une salle à manger. Les chambres
        n'ont pas de climatisation, leur température évolue librement. Seules les salles collectives sont chauffées et refroidies.
      </SectionHead>

      <div className="sticky top-16 z-20 -mx-2 mb-10 px-2 md:top-[72px]">
        <PeriodPicker year={year} month={month} onYear={onYear} onMonth={onMonth} monthly={pickerMonthly} partialFrom2026={11} label="Période simulée affichée" />
      </div>

      <div className="grid gap-12 lg:grid-cols-12">
        {/* Controls */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="lg:sticky lg:top-[230px]">
            <div className="flex items-center justify-between">
              <p className="display-tight text-lg text-paper">Paramètres</p>
              <button
                onClick={() => onParams(DEFAULT_SIM_PARAMS)}
                disabled={!changed}
                className="text-[13px] text-timber-hi underline-offset-4 hover:underline disabled:cursor-default disabled:text-mute disabled:no-underline"
              >
                Revenir aux valeurs de référence
              </button>
            </div>
            <div className="mt-4 max-h-[calc(100dvh-300px)] divide-y divide-rule overflow-y-auto border-y border-rule pr-1">
              <div className="py-2">
                <p className="pt-2 text-[12px] text-mute">Enveloppe</p>
                <Slider label="R isolant murs" value={params.wallInsulationR} min={1} max={5} step={0.05} unit="m²·K/W" onChange={set("wallInsulationR")} source="fourni" />
                <Slider label="R isolant toiture" value={params.roofInsulationR} min={1} max={6} step={0.05} unit="m²·K/W" onChange={set("roofInsulationR")} source="fourni" />
                <Slider label="Uw fenêtres" value={params.windowUw} min={0.8} max={3} step={0.05} unit="W/m²·K" onChange={set("windowUw")} source="fourni" />
              </div>
              <div className="py-2">
                <p className="pt-2 text-[12px] text-mute">Soleil</p>
                <Slider label="Facteur solaire g" value={params.glazingShgc} min={0.2} max={0.8} step={0.01} onChange={set("glazingShgc")} source="hypothese" />
                <Slider label="Part transmise par les lamelles" value={params.shadingFactor} min={0.2} max={1} step={0.01} onChange={set("shadingFactor")} source="hypothese" />
              </div>
              <div className="py-2">
                <p className="pt-2 text-[12px] text-mute">Air</p>
                <Slider label="Infiltration" value={params.infiltrationAch} min={0.1} max={1.2} step={0.05} unit="vol/h" onChange={set("infiltrationAch")} source="hypothese" />
                <Slider
                  label="Surventilation nocturne des chambres"
                  value={params.nightVentilationAch}
                  min={0}
                  max={5}
                  step={0.25}
                  unit="vol/h"
                  onChange={set("nightVentilationAch")}
                  source="hypothese"
                  hint="Fenêtres ouvertes la nuit quand l'air extérieur est plus frais"
                />
              </div>
              <div className="py-2">
                <p className="pt-2 text-[12px] text-mute">Salles collectives</p>
                <Slider label="Consigne chauffage" value={params.heatSetpoint} min={16} max={23} step={0.5} unit="°C" onChange={set("heatSetpoint")} source="hypothese" />
                <Slider label="Consigne refroidissement" value={params.coolSetpoint} min={23} max={29} step={0.5} unit="°C" onChange={set("coolSetpoint")} source="hypothese" />
                <Slider label="COP chauffage" value={params.copHeating} min={2} max={5} step={0.1} onChange={set("copHeating")} source="hypothese" />
                <Slider label="EER refroidissement" value={params.eerCooling} min={2} max={5} step={0.1} onChange={set("eerCooling")} source="hypothese" />
              </div>
              <p className="flex items-center gap-2 py-3 text-[13px] text-soft">
                <ProvenanceMark kind="fourni" /> 2 occupants par chambre, fixé par le cahier des charges
              </p>
            </div>
          </div>
        </aside>

        {/* Results */}
        <div className="min-w-0 lg:col-span-8 xl:col-span-9">
          {!sim ? (
            <p className="text-soft">Chargement de la série météo…</p>
          ) : (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="display-tight text-2xl text-paper">
                  {periodLabel(month)} {year === "compare" ? "2026 face à 2025" : year}
                </p>
                {partial2026 && <p className="text-[13px] text-timber-hi">2026 : chiffres limités aux heures disponibles, jusqu'au {hourLabel(realHours2026 - 1)}</p>}
              </div>
              <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-3">
                <Measure label="Maximum, chambre sud du 2e" value={rMain?.maxBed ?? null} digits={1} unit="°C" source="calcule" tone="ember" compare={cmp((r) => r.maxBed)} goodWhen="down" />
                <Measure
                  label="Heures au-dessus de 28 °C, même chambre"
                  value={rMain?.over28 ?? null}
                  unit="h"
                  source="calcule"
                  tone="ember"
                  compare={cmp((r) => r.over28)}
                  goodWhen="down"
                  bar={rMain ? rMain.over28 / rMain.hours : undefined}
                  note={rMain ? `${fr((rMain.over28 / rMain.hours) * 100, 1)} % des heures de la période` : undefined}
                />
                <Measure label="Heures sous 18 °C, même chambre" value={rMain?.under18 ?? null} unit="h" source="calcule" tone="track" compare={cmp((r) => r.under18)} goodWhen="down" />
                <Measure label="Besoin de chauffage, salles collectives" value={rMain?.heatMwh ?? null} digits={2} unit="MWh th" source="calcule" compare={cmp((r) => r.heatMwh)} goodWhen="down" />
                <Measure label="Besoin de froid, salles collectives" value={rMain?.coolMwh ?? null} digits={2} unit="MWh th" source="calcule" compare={cmp((r) => r.coolMwh)} goodWhen="down" />
                <Measure
                  label="Électricité chauffage et froid"
                  value={rMain?.elecMwh ?? null}
                  digits={2}
                  unit="MWh él"
                  source="calcule"
                  tone="timber"
                  compare={cmp((r) => r.elecMwh)}
                  goodWhen="down"
                  note={`Besoin ÷ COP ${fr(params.copHeating, 1)} et ÷ EER ${fr(params.eerCooling, 1)}`}
                />
              </div>

              <figure className="mt-16">
                <figcaption className="mb-4 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="display-tight text-xl text-paper">{month < 0 ? "Températures intérieures sur l'année" : `Températures intérieures, ${periodLabel(month).toLowerCase()} heure par heure`}</p>
                    <p className="mt-1 text-[13px] text-mute">
                      {month < 0 ? "Un point par jour : maximum pour les chambres, moyenne pour le reste. Cliquez un mois du sélecteur pour le détail horaire." : "Glissez les poignées sous le graphique pour zoomer."}
                    </p>
                  </div>
                  <ToggleLegend items={legend} hidden={hidden} onToggle={toggle} />
                </figcaption>
                <div className="h-[380px]">
                  <ResponsiveContainer>
                    <ComposedChart data={trace} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid stroke={CHART.grid} vertical={false} />
                      <XAxis dataKey="h" {...AXIS} ticks={ticks} tickFormatter={(h) => (month < 0 ? MONTHS_SHORT[MONTH_START_HOUR.indexOf(Number(h))] ?? "" : dayLabel(Number(h)))} />
                      <YAxis {...AXIS} unit="°" domain={["auto", "auto"]} />
                      <Tooltip content={<ChartTooltip unit="°C" labelFormatter={(h) => (month < 0 ? dayLabel(Number(h)) : hourLabel(Number(h)))} />} cursor={{ stroke: CHART.mute, strokeDasharray: "3 3" }} />
                      <ReferenceLine y={28} stroke={CHART.heat} strokeOpacity={0.45} strokeDasharray="4 4" label={{ value: "28 °C", fill: CHART.heatSoft, fontSize: 11, position: "insideTopLeft" }} />
                      <ReferenceLine y={18} stroke={CHART.cool} strokeOpacity={0.45} strokeDasharray="4 4" label={{ value: "18 °C", fill: CHART.cool, fontSize: 11, position: "insideBottomLeft" }} />
                      {legend.map((l) =>
                        hiddenKey(l.key) ? null : l.key.startsWith("ext") ? (
                          <Area key={l.key} dataKey={l.key} name={l.label} stroke={l.color} strokeOpacity={0.7} strokeWidth={1} strokeDasharray={l.dashed ? "3 3" : undefined} fill={l.color} fillOpacity={0.05} isAnimationActive animationDuration={500} connectNulls={false} />
                        ) : (
                          <Line
                            key={l.key}
                            dataKey={l.key}
                            name={l.label}
                            stroke={l.color}
                            strokeWidth={l.key.startsWith("s2") ? 2.2 : 1.6}
                            strokeDasharray={l.dashed ? "5 3" : undefined}
                            dot={false}
                            activeDot={{ r: 4, stroke: CHART.paper, strokeWidth: 1.5 }}
                            isAnimationActive
                            animationDuration={500}
                            connectNulls={false}
                          />
                        )
                      )}
                      <Brush dataKey="h" height={22} travellerWidth={8} stroke="var(--color-mute)" fill="var(--color-night-2)" tickFormatter={(h) => dayLabel(Number(h))} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </figure>

              {month >= 0 && (
                <figure className="mt-14">
                  <figcaption className="mb-4">
                    <p className="display-tight text-xl text-paper">Inconfort jour par jour, chambre sud du 2e</p>
                    <p className="mt-1 text-[13px] text-mute">Au-dessus de l'axe : heures au-dessus de 28 °C. En dessous : heures sous 18 °C. Sur 24 h par jour.</p>
                  </figcaption>
                  <div className="h-[200px]">
                    <ResponsiveContainer>
                      <BarChart data={discomfort} stackOffset="sign" margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={1}>
                        <CartesianGrid stroke={CHART.grid} vertical={false} />
                        <XAxis dataKey="label" {...AXIS} interval={4} />
                        <YAxis {...AXIS} domain={[-24, 24]} ticks={[-24, -12, 0, 12, 24]} tickFormatter={(v) => fr(Math.abs(v))} />
                        <ReferenceLine y={0} stroke={CHART.mute} />
                        <Tooltip
                          content={({ active, payload, label }) => (
                            <ChartTooltip active={active} label={label} unit="h" payload={payload?.filter((p) => p.value !== null).map((p) => ({ ...p, name: String(p.name), value: Math.abs(Number(p.value)) })) as never} />
                          )}
                          cursor={{ fill: "var(--color-hover)" }}
                        />
                        {years.map((y) => (
                          <Bar key={`h${y}`} dataKey={`hot${y}`} name={`> 28 °C ${y}`} stackId={String(y)} fill={CHART.heat} fillOpacity={y === 2026 && years.length > 1 ? 0.55 : 0.9} radius={[2, 2, 0, 0]} isAnimationActive animationDuration={500} />
                        ))}
                        {years.map((y) => (
                          <Bar key={`c${y}`} dataKey={`cold${y}`} name={`< 18 °C ${y}`} stackId={String(y)} fill={CHART.cool} fillOpacity={y === 2026 && years.length > 1 ? 0.55 : 0.9} radius={[2, 2, 0, 0]} isAnimationActive animationDuration={500} />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </figure>
              )}

              <div className="mt-16 grid gap-12 xl:grid-cols-5">
                <figure className="min-w-0 xl:col-span-3">
                  <figcaption className="mb-4">
                    <p className="display-tight text-xl text-paper">Besoins mensuels des salles collectives</p>
                    <p className="mt-1 text-[13px] text-mute">Chauffage au-dessus de l'axe, refroidissement en dessous, en MWh thermiques. Cliquez une barre pour ouvrir le mois.</p>
                  </figcaption>
                  <div className="h-[300px] cursor-pointer">
                    <ResponsiveContainer>
                      <BarChart
                        data={monthly}
                        stackOffset="sign"
                        margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                        onClick={(s: { activeTooltipIndex?: number }) => s?.activeTooltipIndex !== undefined && onMonth(s.activeTooltipIndex === month ? -1 : s.activeTooltipIndex)}
                      >
                        <CartesianGrid stroke={CHART.grid} vertical={false} />
                        <XAxis dataKey="month" {...AXIS} />
                        <YAxis {...AXIS} tickFormatter={(v) => fr(Math.abs(v), 1)} />
                        <ReferenceLine y={0} stroke={CHART.mute} />
                        <Tooltip
                          content={({ active, payload, label }) => (
                            <ChartTooltip active={active} label={label} unit="MWh" payload={payload?.filter((p) => p.value !== null).map((p) => ({ ...p, value: Math.abs(Number(p.value)), name: String(p.name) })) as never} />
                          )}
                          cursor={{ fill: "var(--color-hover)" }}
                        />
                        {years.flatMap((y) => [
                          <Bar key={`h${y}`} dataKey={`heat${y}`} name={`Chauffage ${y}`} stackId={String(y)} fill={CHART.heat} radius={[2, 2, 0, 0]} isAnimationActive animationDuration={500}>
                            {monthly.map((_, i) => (
                              <Cell key={i} fillOpacity={(month < 0 || month === i ? 1 : 0.3) * (y === 2026 && years.length > 1 ? 0.6 : 1)} />
                            ))}
                          </Bar>,
                          <Bar key={`c${y}`} dataKey={`cool${y}`} name={`Froid ${y}`} stackId={String(y)} fill={CHART.cool} radius={[2, 2, 0, 0]} isAnimationActive animationDuration={500}>
                            {monthly.map((_, i) => (
                              <Cell key={i} fillOpacity={(month < 0 || month === i ? 1 : 0.3) * (y === 2026 && years.length > 1 ? 0.6 : 1)} />
                            ))}
                          </Bar>,
                        ])}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  {years.length > 1 && <p className="mt-2 text-[12px] text-mute">Barres pleines : 2025. Barres atténuées : 2026. Décembre 2026 non affiché, mois incomplet.</p>}
                </figure>
                <figure className="xl:col-span-2">
                  <figcaption className="mb-4">
                    <p className="display-tight text-xl text-paper">Bilan annuel des flux, {main}</p>
                    <p className="mt-1 text-[13px] text-mute">Somme sur les zones représentatives pondérées, en MWh.</p>
                  </figcaption>
                  <ul className="space-y-4">
                    {fluxes.map((f) => {
                      const max = Math.max(...fluxes.map((x) => Math.abs(x.value)));
                      const w = (Math.abs(f.value) / max) * 100;
                      return (
                        <li key={f.name} className="group">
                          <div className="flex items-baseline justify-between text-[13.5px]">
                            <span className="text-soft group-hover:text-paper">{f.name}</span>
                            <span className="num text-paper">
                              {f.value > 0 ? "+" : "−"}
                              {fr(Math.abs(f.value), 1)} <span className="text-mute">MWh</span>
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full bg-night-3">
                            <div className="h-2 transition-[width] duration-700" style={{ width: `${w}%`, background: f.type === "gain" ? (f.name.includes("solaire") ? CHART.sun : CHART.leaf) : CHART.heatSoft }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="mt-6 flex items-start gap-2 text-[12.5px] leading-relaxed text-mute">
                    <ProvenanceMark kind="hypothese" />
                    Surfaces de murs par zone estimées à 11,2 m² par chambre en attendant les plans cotés : 232 cellules restent à compléter dans le classeur
                    d'entrée.
                  </p>
                </figure>
              </div>
            </>
          )}
        </div>
      </div>
    </Section>
  );
}
