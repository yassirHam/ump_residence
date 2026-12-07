import { useEffect, useMemo, useRef, useState } from "react";
import { Area, Bar, BarChart, Brush, CartesianGrid, Cell, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { MONTH_DAYS_365, MONTH_START_HOUR, type WeatherDataset, type Year } from "../engine/thermalEngine";
import { MONTHS_SHORT, climateStats, dayLabel, hourLabel, hourRange, partialNote, periodLabel, realSeries, type MonthSel, type Series, type YearMode } from "../lib/period";
import { PeriodPicker } from "../ui/PeriodPicker";
import { Measure, ToggleLegend, useToggleSet } from "../ui/charts";
import { AXIS, CHART, ChartTooltip, Section, SectionHead, Segmented, fr } from "../ui/kit";

type Variable = "t" | "ghi" | "rh";

const RAMPS: Record<Variable, [number, string][]> = {
  t: [
    [-3, "#113555"],
    [5, "#197cae"],
    [12, "#75c7f0"],
    [18, "#e6e8e3"],
    [25, "#cbb99f"],
    [32, "#ec6142"],
    [41, "#9c2a17"],
  ],
  ghi: [
    [0, "#151a10"],
    [150, "#3a3426"],
    [450, "#8f7a59"],
    [750, "#cbb99f"],
    [1000, "#fff3dc"],
  ],
  rh: [
    [10, "#5c3d05"],
    [35, "#a39073"],
    [60, "#687066"],
    [85, "#1f6692"],
    [100, "#75c7f0"],
  ],
};
const UNITS: Record<Variable, string> = { t: "°C", ghi: "W/m²", rh: "%" };
const VAR_NAME: Record<Variable, string> = { t: "Température", ghi: "Rayonnement global", rh: "Humidité relative" };
const YEAR_COLOR: Record<Year, string> = { 2025: CHART.sun, 2026: CHART.cool };

function hexToRgb(h: string): [number, number, number] {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function rampColor(ramp: [number, string][], v: number): [number, number, number] {
  if (v <= ramp[0][0]) return hexToRgb(ramp[0][1]);
  for (let i = 1; i < ramp.length; i++) {
    if (v <= ramp[i][0]) {
      const [a, ca] = ramp[i - 1];
      const [b, cb] = ramp[i];
      const t = (v - a) / (b - a);
      const x = hexToRgb(ca);
      const y = hexToRgb(cb);
      return [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];
    }
  }
  return hexToRgb(ramp[ramp.length - 1][1]);
}

/* ------------------------------------------------------------------ */
/* Year heatmap: day x hour, click a month to select it                */
/* ------------------------------------------------------------------ */

function YearHeatmap({
  series,
  year,
  variable,
  month,
  onMonth,
  compact,
}: {
  series: Series;
  year: Year;
  variable: Variable;
  month: MonthSel;
  onMonth: (m: MonthSel) => void;
  compact: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ day: number; hour: number; x: number; y: number } | null>(null);
  const values = series[variable];
  const available = values.length;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = 365;
    c.height = 24;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(365, 24);
    const ramp = RAMPS[variable];
    for (let day = 0; day < 365; day++) {
      for (let hour = 0; hour < 24; hour++) {
        const k = day * 24 + hour;
        const i = (hour * 365 + day) * 4;
        if (k >= available) {
          // Not yet measured: faint diagonal hatch
          const on = (day + hour) % 4 === 0;
          img.data[i] = on ? 56 : 24;
          img.data[i + 1] = on ? 58 : 26;
          img.data[i + 2] = on ? 54 : 22;
          img.data[i + 3] = 255;
          continue;
        }
        const [r, g, b] = rampColor(ramp, values[k]);
        img.data[i] = r;
        img.data[i + 1] = g;
        img.data[i + 2] = b;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [values, variable, available]);

  const pos = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { fx: (e.clientX - rect.left) / rect.width, fy: (e.clientY - rect.top) / rect.height };
  };
  const monthOfDay = (day: number) => {
    for (let m = 11; m >= 0; m--) if (day * 24 >= MONTH_START_HOUR[m]) return m;
    return 0;
  };
  const onMove = (e: React.PointerEvent) => {
    const { fx, fy } = pos(e);
    if (fx < 0 || fx >= 1 || fy < 0 || fy >= 1) return setHover(null);
    const wrap = wrapRef.current!.getBoundingClientRect();
    setHover({ day: Math.floor(fx * 365), hour: Math.floor(fy * 24), x: e.clientX - wrap.left, y: e.clientY - wrap.top });
  };
  const onClick = (e: React.PointerEvent) => {
    const { fx } = pos(e);
    const m = monthOfDay(Math.floor(fx * 365));
    onMonth(m === month ? -1 : m);
  };

  const idx = hover ? hover.day * 24 + hover.hour : 0;
  const inData = hover && idx < available;
  const [a, b] = hourRange(month);

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex gap-3">
        <div className="num flex w-8 shrink-0 flex-col justify-between py-0.5 text-right text-[11px] text-mute" aria-hidden="true">
          <span>0 h</span>
          <span>12 h</span>
          <span>24 h</span>
        </div>
        <div className="relative min-w-0 flex-1">
          <canvas
            ref={canvasRef}
            onPointerMove={onMove}
            onPointerLeave={() => setHover(null)}
            onPointerUp={onClick}
            role="img"
            aria-label={`${VAR_NAME[variable]} heure par heure, Oujda ${year}. Cliquez un mois pour l'examiner.`}
            className={`block w-full cursor-pointer ${compact ? "h-[150px] md:h-[170px]" : "h-[240px] md:h-[300px]"}`}
            style={{ imageRendering: "pixelated" }}
          />
          {/* Dim everything outside the selected month */}
          {month >= 0 && (
            <>
              <div className="pointer-events-none absolute inset-y-0 left-0 bg-night/65 transition-all duration-500" style={{ width: `${(a / 8760) * 100}%` }} />
              <div className="pointer-events-none absolute inset-y-0 right-0 bg-night/65 transition-all duration-500" style={{ width: `${(1 - b / 8760) * 100}%` }} />
              <div className="pointer-events-none absolute inset-y-[-3px] border-x-2 border-paper transition-all duration-500" style={{ left: `${(a / 8760) * 100}%`, width: `${((b - a) / 8760) * 100}%` }} />
            </>
          )}
          <span className="absolute -top-6 left-0 text-[12px] text-soft">{year}</span>
          {available < 8760 && (
            <span className="absolute -top-6 right-0 text-[12px] text-mute">Données jusqu'au {dayLabel(available - 1)}, hachures au-delà</span>
          )}
        </div>
      </div>
      {hover && (
        <div
          className="pointer-events-none absolute z-10 min-w-48 rounded-[3px] border border-rule-strong bg-night/95 px-3 py-2 text-[12.5px] shadow-xl"
          style={{ left: Math.min(hover.x + 14, (wrapRef.current?.clientWidth ?? 600) - 210), top: hover.y + 14 }}
        >
          <p className="text-mute">
            {hourLabel(idx)} {year}
          </p>
          {inData ? (
            <div className="num mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5">
              <span className="text-soft">Température</span>
              <span className="text-right text-paper">{fr(series.t[idx], 1)} °C</span>
              <span className="text-soft">Global</span>
              <span className="text-right text-paper">{fr(series.ghi[idx])} W/m²</span>
              <span className="text-soft">Direct normal</span>
              <span className="text-right text-paper">{fr(series.dni[idx])} W/m²</span>
              <span className="text-soft">Diffus</span>
              <span className="text-right text-paper">{fr(series.dhi[idx])} W/m²</span>
              <span className="text-soft">Humidité</span>
              <span className="text-right text-paper">{fr(series.rh[idx])} %</span>
            </div>
          ) : (
            <p className="mt-1 text-soft">Pas encore de données</p>
          )}
          <p className="mt-1.5 text-[11px] text-timber-hi">Cliquer pour examiner {MONTHS_SHORT[monthOfDay(hover.day)].toLowerCase()}</p>
        </div>
      )}
    </div>
  );
}

function MonthAxis() {
  return (
    <div className="relative ml-11 mt-2 h-4 text-[11px] text-mute" aria-hidden="true">
      {MONTHS_SHORT.map((m, i) => (
        <span key={m} className="absolute" style={{ left: `${(MONTH_START_HOUR[i] / 8760) * 100}%` }}>
          {m}
        </span>
      ))}
    </div>
  );
}

function RampLegend({ variable }: { variable: Variable }) {
  const ramp = RAMPS[variable];
  return (
    <div className="flex items-center gap-3 text-[11.5px] text-mute">
      <span className="num">{fr(ramp[0][0])}</span>
      <div
        className="h-2 w-48 rounded-full"
        style={{
          background: `linear-gradient(to right, ${ramp.map(([v, c]) => `${c} ${((v - ramp[0][0]) / (ramp[ramp.length - 1][0] - ramp[0][0])) * 100}%`).join(", ")})`,
        }}
      />
      <span className="num">
        {fr(ramp[ramp.length - 1][0])} {UNITS[variable]}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Month detail: hour by hour, both years                              */
/* ------------------------------------------------------------------ */

function MonthDetail({ weather, years, month, variable }: { weather: WeatherDataset; years: Year[]; month: number; variable: Variable }) {
  const [hidden, toggle] = useToggleSet(["ghi"]);
  const [a, b] = hourRange(month);
  const s25 = weather.hourly;
  const s26 = weather.hourly2026 ?? null;

  const data = useMemo(() => {
    const out: Record<string, number | string | null>[] = [];
    for (let h = a; h < b; h++) {
      out.push({
        h,
        v2025: s25[variable][h],
        v2026: s26 && h < s26.t.length ? s26[variable][h] : null,
        g2025: s25.ghi[h],
        g2026: s26 && h < s26.ghi.length ? s26.ghi[h] : null,
      });
    }
    return out;
  }, [a, b, s25, s26, variable]);

  const daily = useMemo(() => {
    const out: { d: string; i: number; max2025: number; min2025: number; max2026: number | null; min2026: number | null; sun2025: number; sun2026: number | null }[] = [];
    for (let d = a, i = 0; d < b; d += 24, i++) {
      const sl = (s: Series, k: "t" | "ghi") => s[k].slice(d, Math.min(d + 24, s[k].length));
      const t25 = sl(s25, "t");
      const t26 = s26 ? sl(s26, "t") : [];
      const g25 = sl(s25, "ghi");
      const g26 = s26 ? sl(s26, "ghi") : [];
      out.push({
        d: String(i + 1),
        i,
        max2025: Math.max(...t25),
        min2025: Math.min(...t25),
        max2026: t26.length === 24 ? Math.max(...t26) : null,
        min2026: t26.length === 24 ? Math.min(...t26) : null,
        sun2025: g25.reduce((x, y) => x + y, 0) / 1000,
        sun2026: g26.length === 24 ? g26.reduce((x, y) => x + y, 0) / 1000 : null,
      });
    }
    return out;
  }, [a, b, s25, s26]);

  const series = [
    ...years.map((y) => ({ key: `v${y}`, label: `${VAR_NAME[variable]} ${y}`, color: YEAR_COLOR[y], dashed: y === 2026 && years.length > 1 })),
    ...(variable !== "ghi" ? [{ key: "ghi", label: "Rayonnement en fond", color: CHART.timber }] : []),
  ];
  const ticks = Array.from({ length: Math.ceil((b - a) / 24 / 5) }, (_, k) => a + k * 5 * 24 + 12);
  const showGhiBg = variable !== "ghi" && !hidden.has("ghi");

  return (
    <div className="mt-14 grid gap-12 xl:grid-cols-5">
      <figure className="min-w-0 xl:col-span-3">
        <figcaption className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="display-tight text-xl text-paper">
              {VAR_NAME[variable]}, {periodLabel(month).toLowerCase()} heure par heure
            </p>
            <p className="mt-1 text-[13px] text-mute">Glissez les poignées sous le graphique pour zoomer sur quelques jours.</p>
          </div>
          <ToggleLegend items={series} hidden={hidden} onToggle={toggle} />
        </figcaption>
        <div className="h-[360px]">
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis dataKey="h" {...AXIS} ticks={ticks} tickFormatter={(h) => dayLabel(Number(h))} />
              <YAxis yAxisId="v" {...AXIS} unit={variable === "t" ? "°" : ""} domain={["auto", "auto"]} />
              <YAxis yAxisId="g" orientation="right" hide domain={[0, 2600]} />
              <Tooltip content={<ChartTooltip unit={UNITS[variable]} labelFormatter={(h) => hourLabel(Number(h))} />} cursor={{ stroke: CHART.mute, strokeDasharray: "3 3" }} />
              {showGhiBg && years.includes(2025) && <Area yAxisId="g" dataKey="g2025" name="Global 2025 (W/m²)" stroke="none" fill={CHART.sun} fillOpacity={0.1} isAnimationActive={false} />}
              {showGhiBg && years.includes(2026) && !years.includes(2025) && <Area yAxisId="g" dataKey="g2026" name="Global 2026 (W/m²)" stroke="none" fill={CHART.cool} fillOpacity={0.1} isAnimationActive={false} />}
              {variable === "t" && <ReferenceLine yAxisId="v" y={35} stroke={CHART.heat} strokeOpacity={0.4} strokeDasharray="4 4" />}
              {variable === "t" && <ReferenceLine yAxisId="v" y={0} stroke={CHART.cool} strokeOpacity={0.4} strokeDasharray="4 4" />}
              {years.map((y) =>
                hidden.has(`v${y}`) ? null : (
                  <Line
                    key={y}
                    yAxisId="v"
                    dataKey={`v${y}`}
                    name={String(y)}
                    stroke={YEAR_COLOR[y]}
                    strokeWidth={1.6}
                    strokeDasharray={y === 2026 && years.length > 1 ? "4 2" : undefined}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive
                    animationDuration={600}
                  />
                )
              )}
              <Brush dataKey="h" height={22} travellerWidth={8} stroke="var(--color-mute)" fill="var(--color-night-2)" tickFormatter={(h) => dayLabel(Number(h))} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </figure>

      <figure className="min-w-0 xl:col-span-2">
        <figcaption className="mb-4">
          <p className="display-tight text-xl text-paper">Écart jour par jour</p>
          <p className="mt-1 text-[13px] text-mute">Barres : minimum et maximum de chaque jour. Points : énergie solaire reçue (kWh/m²).</p>
        </figcaption>
        <div className="h-[360px]">
          <ResponsiveContainer>
            <ComposedChart data={daily} margin={{ top: 8, right: 0, left: -18, bottom: 0 }} barGap={1}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis dataKey="d" {...AXIS} interval={4} />
              <YAxis yAxisId="t" {...AXIS} unit="°" />
              <YAxis yAxisId="s" orientation="right" {...AXIS} domain={[0, 10]} hide />
              <Tooltip
                content={({ active, payload, label }) => (
                  <ChartTooltip
                    active={active}
                    label={`${label} ${MONTHS_SHORT[month].toLowerCase()}`}
                    payload={payload?.filter((p) => p.value !== null).map((p) => ({ ...p, name: String(p.name), value: p.value as number })) as never}
                  />
                )}
                cursor={{ fill: "var(--color-hover)" }}
              />
              {years.map((y) => (
                <Bar
                  key={y}
                  yAxisId="t"
                  dataKey={(d: (typeof daily)[number]) => {
                    const mn = y === 2025 ? d.min2025 : d.min2026;
                    const mx = y === 2025 ? d.max2025 : d.max2026;
                    return mn === null || mx === null ? null : [mn, mx];
                  }}
                  name={`Min–max ${y} (°C)`}
                  fill={YEAR_COLOR[y]}
                  fillOpacity={0.75}
                  radius={2}
                  isAnimationActive
                  animationDuration={500}
                />
              ))}
              {years.map((y) => (
                <Line key={`s${y}`} yAxisId="s" dataKey={`sun${y}`} name={`Solaire ${y} (kWh/m²)`} stroke="none" dot={{ r: 2, fill: YEAR_COLOR[y], strokeWidth: 0 }} isAnimationActive={false} connectNulls={false} />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </figure>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Year overview: monthly means, click a month                         */
/* ------------------------------------------------------------------ */

function YearOverview({ weather, years, onMonth }: { weather: WeatherDataset; years: Year[]; onMonth: (m: number) => void }) {
  const [hover, setHover] = useState<number | null>(null);
  const data = useMemo(() => {
    const s26 = weather.hourly2026 ?? null;
    return MONTHS_SHORT.map((m, i) => {
      const a = climateStats(weather.hourly, i)!;
      const b = s26 ? climateStats(s26, i) : null;
      const full26 = b && b.hours >= b.expected;
      return {
        i,
        month: m,
        range2025: [a.tMin, a.tMax] as [number, number],
        mean2025: a.tMean,
        range2026: b ? ([b.tMin, b.tMax] as [number, number]) : null,
        mean2026: b ? b.tMean : null,
        ghi2025: a.ghiKwh,
        ghi2026: full26 ? b!.ghiKwh : null,
        diff: b ? b.tMean - a.tMean : null,
      };
    });
  }, [weather]);

  const clickProps = {
    onClick: (s: { activeTooltipIndex?: number }) => s?.activeTooltipIndex !== undefined && onMonth(s.activeTooltipIndex),
    onMouseMove: (s: { activeTooltipIndex?: number }) => setHover(s?.activeTooltipIndex ?? null),
    onMouseLeave: () => setHover(null),
  };

  return (
    <div className="mt-14 grid gap-12 xl:grid-cols-5">
      <figure className="min-w-0 xl:col-span-3">
        <figcaption className="mb-4">
          <p className="display-tight text-xl text-paper">Températures mensuelles</p>
          <p className="mt-1 text-[13px] text-mute">Bandes : extrêmes horaires du mois. Lignes : moyennes. Cliquez un mois pour l'ouvrir heure par heure.</p>
        </figcaption>
        <div className="h-[340px] cursor-pointer">
          <ResponsiveContainer>
            <ComposedChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} {...(clickProps as object)}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              {hover !== null && <ReferenceArea x1={data[hover].month} x2={data[hover].month} fill={CHART.paper} fillOpacity={0.05} stroke="none" />}
              <XAxis dataKey="month" {...AXIS} />
              <YAxis {...AXIS} unit="°" domain={[-5, 46]} ticks={[0, 10, 20, 30, 40]} />
              <Tooltip content={<ChartTooltip unit="°C" />} cursor={{ stroke: CHART.mute, strokeDasharray: "3 3" }} />
              {years.map((y) => (
                <Area key={`r${y}`} dataKey={`range${y}`} name={`Extrêmes ${y}`} stroke="none" fill={YEAR_COLOR[y]} fillOpacity={years.length > 1 ? 0.1 : 0.16} isAnimationActive animationDuration={600} />
              ))}
              {years.map((y) => (
                <Line
                  key={`m${y}`}
                  dataKey={`mean${y}`}
                  name={`Moyenne ${y}`}
                  stroke={YEAR_COLOR[y]}
                  strokeWidth={2.2}
                  strokeDasharray={y === 2026 && years.length > 1 ? "5 4" : undefined}
                  dot={{ r: 3, fill: YEAR_COLOR[y], strokeWidth: 0 }}
                  activeDot={{ r: 6, stroke: CHART.paper, strokeWidth: 2 }}
                  isAnimationActive
                  animationDuration={600}
                />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </figure>

      <figure className="min-w-0 xl:col-span-2">
        {years.length > 1 ? (
          <>
            <figcaption className="mb-4">
              <p className="display-tight text-xl text-paper">2026 plus chaud ou plus froid que 2025</p>
              <p className="mt-1 text-[13px] text-mute">Écart de température moyenne mensuelle, en °C. Décembre 2026 : premiers jours seulement.</p>
            </figcaption>
            <div className="h-[340px] cursor-pointer">
              <ResponsiveContainer>
                <BarChart data={data} margin={{ top: 8, right: 0, left: -18, bottom: 0 }} {...(clickProps as object)}>
                  <CartesianGrid stroke={CHART.grid} vertical={false} />
                  <XAxis dataKey="month" {...AXIS} interval={1} />
                  <YAxis {...AXIS} unit="°" />
                  <ReferenceLine y={0} stroke={CHART.mute} />
                  <Tooltip content={<ChartTooltip unit="°C" />} cursor={{ fill: "var(--color-hover)" }} />
                  <Bar dataKey="diff" name="2026 − 2025" radius={2} isAnimationActive animationDuration={600}>
                    {data.map((d) => (
                      <Cell key={d.i} fill={(d.diff ?? 0) >= 0 ? CHART.heat : CHART.cool} fillOpacity={hover === d.i ? 1 : 0.75} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <>
            <figcaption className="mb-4">
              <p className="display-tight text-xl text-paper">Rayonnement global mensuel</p>
              <p className="mt-1 text-[13px] text-mute">kWh/m² reçus sur un plan horizontal.</p>
            </figcaption>
            <div className="h-[340px] cursor-pointer">
              <ResponsiveContainer>
                <BarChart data={data} margin={{ top: 8, right: 0, left: -18, bottom: 0 }} {...(clickProps as object)}>
                  <CartesianGrid stroke={CHART.grid} vertical={false} />
                  <XAxis dataKey="month" {...AXIS} interval={1} />
                  <YAxis {...AXIS} />
                  <Tooltip content={<ChartTooltip unit="kWh/m²" />} cursor={{ fill: "var(--color-hover)" }} />
                  <Bar dataKey={`ghi${years[0]}`} name={String(years[0])} radius={[2, 2, 0, 0]} isAnimationActive animationDuration={600}>
                    {data.map((d) => (
                      <Cell key={d.i} fill={YEAR_COLOR[years[0]]} fillOpacity={hover === d.i ? 1 : 0.7} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </figure>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function ClimateSection({
  weather,
  year,
  month,
  onYear,
  onMonth,
}: {
  weather: WeatherDataset | null;
  year: YearMode;
  month: MonthSel;
  onYear: (y: YearMode) => void;
  onMonth: (m: MonthSel) => void;
}) {
  const [variable, setVariable] = useState<Variable>("t");
  const years: Year[] = year === "compare" ? [2025, 2026] : [year];
  const has26 = !!weather?.hourly2026;

  const pickerMonthly = useMemo<[number, number | null][]>(() => {
    if (!weather) return [];
    return MONTHS_SHORT.map((_, i) => {
      const a = climateStats(weather.hourly, i)!.tMean;
      const b = weather.hourly2026 ? climateStats(weather.hourly2026, i)?.tMean ?? null : null;
      return [a, b];
    });
  }, [weather]);

  const partialFrom = useMemo(() => {
    if (!weather?.hourly2026) return 0;
    const n = weather.hourly2026.t.length;
    return MONTHS_SHORT.findIndex((_, i) => MONTH_START_HOUR[i] + MONTH_DAYS_365[i] * 24 > n);
  }, [weather]);

  const stats = useMemo(() => {
    if (!weather) return null;
    const get = (y: Year) => {
      const s = realSeries(weather, y);
      return s ? climateStats(s, month) : null;
    };
    return { 2025: get(2025), 2026: get(2026) } as Record<Year, ReturnType<typeof get>>;
  }, [weather, month]);

  const main: Year = year === "compare" ? 2026 : year;
  const other: Year | null = year === "compare" ? 2025 : null;
  const sMain = stats?.[main] ?? null;
  const sOther = other ? stats?.[other] ?? null : null;
  const note = partialNote(sMain, month);
  const cmp = (f: (s: NonNullable<typeof sMain>) => number) => (other ? { value: sOther ? f(sOther) : null, label: String(other) } : undefined);

  return (
    <Section id="climat">
      <SectionHead
        title={
          <>
            Une année à Oujda,
            <br />
            8 760 heures
          </>
        }
        aside={
          weather && (
            <p className="text-[13px] leading-relaxed text-mute">
              Réanalyse horaire Open-Meteo (pas une mesure de station), point de grille {fr(weather.meta.lat, 4)} N, {fr(Math.abs(weather.meta.lon), 4)} O, à environ 4 km du
              site. 2026 : données jusqu'au {weather.hourly2026 ? hourLabel(weather.hourly2026.t.length - 1) : "—"}.
            </p>
          )
        }
      >
        Choisissez une année et un mois, ou comparez 2025 et 2026. Chaque colonne de la carte est un jour, chaque ligne une heure : survolez pour lire la
        valeur, cliquez pour ouvrir le mois.
      </SectionHead>

      {!weather || !stats ? (
        <p className="text-soft">Chargement de la série météo…</p>
      ) : (
        <>
          <div className="sticky top-16 z-20 -mx-2 mb-10 px-2 md:top-[72px]">
            <PeriodPicker year={year} month={month} onYear={onYear} onMonth={onMonth} monthly={pickerMonthly} partialFrom2026={has26 ? partialFrom : 0} />
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <Segmented
              label="Variable affichée"
              value={variable}
              onChange={setVariable}
              options={[
                { value: "t", label: "Température" },
                { value: "ghi", label: "Rayonnement global" },
                { value: "rh", label: "Humidité relative" },
              ]}
            />
            <RampLegend variable={variable} />
          </div>

          <div className="space-y-10 pt-6">
            {years.map((y) => {
              const s = realSeries(weather, y);
              return s ? <YearHeatmap key={y} series={s} year={y} variable={variable} month={month} onMonth={onMonth} compact={years.length > 1} /> : null;
            })}
          </div>
          <MonthAxis />

          <div className="mt-14 flex flex-wrap items-baseline justify-between gap-3">
            <p className="display-tight text-2xl text-paper">
              {periodLabel(month)} {year === "compare" ? "2026 face à 2025" : year}
            </p>
            {note && <p className="text-[13px] text-timber-hi">2026 : {note}</p>}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-8 gap-y-8 md:grid-cols-4 xl:grid-cols-7">
            <Measure label="Moyenne" value={sMain?.tMean ?? null} digits={1} unit="°C" source="calcule" compare={cmp((s) => s.tMean)} />
            <Measure label="Minimum horaire" value={sMain?.tMin ?? null} digits={1} unit="°C" source="fourni" tone="track" compare={cmp((s) => s.tMin)} />
            <Measure label="Maximum horaire" value={sMain?.tMax ?? null} digits={1} unit="°C" source="fourni" tone="ember" compare={cmp((s) => s.tMax)} />
            <Measure label="Heures à 35 °C et plus" value={sMain?.hot35 ?? null} unit="h" source="calcule" compare={cmp((s) => s.hot35)} goodWhen="down" />
            <Measure label="Rayonnement reçu" value={sMain?.ghiKwh ?? null} unit="kWh/m²" source="calcule" tone="timber" compare={cmp((s) => s.ghiKwh)} />
            <Measure label="Degrés-jours chauffage" value={sMain?.hdd ?? null} unit="K·j" source="calcule" compare={cmp((s) => s.hdd)} goodWhen="down" note="Base 18 °C" />
            <Measure label="Degrés-jours froid" value={sMain?.cdd ?? null} unit="K·j" source="calcule" compare={cmp((s) => s.cdd)} goodWhen="down" note="Base 24 °C" />
          </div>

          {month >= 0 ? <MonthDetail weather={weather} years={years} month={month} variable={variable} /> : <YearOverview weather={weather} years={years} onMonth={onMonth} />}
        </>
      )}
    </Section>
  );
}
