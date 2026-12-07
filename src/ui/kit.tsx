import { useId, type ReactNode } from "react";
import { ProvenanceMark, type Provenance } from "./Provenance";

export const fr = (n: number, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

export function Section({ id, children, className = "" }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={`relative scroll-mt-16 border-t border-rule px-5 py-24 md:px-12 md:py-32 ${className}`}>
      <div className="mx-auto max-w-[1360px]">{children}</div>
    </section>
  );
}

export function SectionHead({ title, children, aside }: { title: ReactNode; children?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-14 grid gap-8 md:mb-20 md:grid-cols-12 md:items-end">
      <div className="md:col-span-7">
        <h2 className="display text-[clamp(2.4rem,5.6vw,5.4rem)] text-paper">{title}</h2>
        {children && <div className="mt-6 max-w-[58ch] text-[16.5px] leading-relaxed text-soft">{children}</div>}
      </div>
      {aside && <div className="md:col-span-4 md:col-start-9">{aside}</div>}
    </header>
  );
}

export function Kpi({
  label,
  value,
  unit,
  source,
  tone = "paper",
  note,
}: {
  label: string;
  value: string;
  unit?: string;
  source?: Provenance;
  tone?: "paper" | "ember" | "track" | "timber";
  note?: string;
}) {
  const color = { paper: "text-paper", ember: "text-ember-hi", track: "text-track-hi", timber: "text-timber-hi" }[tone];
  return (
    <div className="border-t border-rule pt-3">
      <div className="flex items-center gap-2 text-[13px] text-soft">
        {source && <ProvenanceMark kind={source} />}
        <span>{label}</span>
      </div>
      <div className={`num display-tight mt-2 text-[clamp(1.8rem,3vw,2.6rem)] ${color}`}>
        {value}
        {unit && <span className="ml-1.5 align-baseline text-sm font-normal text-mute">{unit}</span>}
      </div>
      {note && <p className="mt-1 text-xs text-mute">{note}</p>}
    </div>
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  format = (v: number) => fr(v, step < 1 ? (step < 0.1 ? 2 : 1) : 0),
  source,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  source?: Provenance;
  hint?: string;
}) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="flex items-center gap-2 text-[13.5px] text-soft">
          {source && <ProvenanceMark kind={source} />}
          {label}
        </label>
        <output htmlFor={id} className="num text-[14px] text-paper">
          {format(value)}
          {unit && <span className="ml-1 text-xs text-mute">{unit}</span>}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range mt-1"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ["--fill" as string]: `${fill}%` }}
      />
      {hint && <p className="text-[11.5px] text-mute">{hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-rule p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-3.5 py-1.5 text-[13px] transition-colors ${o.value === value ? "bg-paper text-night" : "text-soft hover:text-paper"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ChartTooltip({
  active,
  payload,
  label,
  unit,
  labelFormatter,
}: {
  active?: boolean;
  payload?: { name: string; value: number | [number, number]; color?: string; stroke?: string; fill?: string; dataKey?: string }[];
  label?: string | number;
  unit?: string;
  labelFormatter?: (l: string | number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-44 rounded-[3px] border border-rule-strong bg-night/95 px-3 py-2 text-[12.5px] shadow-xl backdrop-blur">
      {label !== undefined && <p className="mb-1.5 text-mute">{labelFormatter ? labelFormatter(label) : label}</p>}
      {payload.map((p) => {
        const v = Array.isArray(p.value) ? `${fr(p.value[0], 1)} à ${fr(p.value[1], 1)}` : fr(p.value, Math.abs(p.value) < 100 ? 1 : 0);
        return (
          <div key={p.dataKey ?? p.name} className="flex items-center justify-between gap-4 py-0.5">
            <span className="flex items-center gap-2 text-soft">
              <span className="h-2 w-2 rounded-full" style={{ background: p.stroke && p.stroke !== "none" ? p.stroke : p.fill ?? p.color }} />
              {p.name}
            </span>
            <span className="num text-paper">
              {v}
              {unit && <span className="ml-1 text-mute">{unit}</span>}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export const AXIS = {
  stroke: "var(--color-rule-strong)",
  tick: { fill: "var(--color-mute)", fontSize: 11.5, fontFamily: "Archivo" },
  tickLine: false,
} as const;

export const CHART = {
  heat: "var(--color-ember)",
  heatSoft: "var(--color-ember-hi)",
  cool: "var(--color-track-hi)",
  coolDeep: "var(--color-track)",
  sun: "var(--color-timber-hi)",
  timber: "var(--color-timber)",
  leaf: "var(--color-leaf)",
  paper: "var(--color-paper)",
  soft: "var(--color-soft)",
  mute: "var(--color-mute)",
  grid: "var(--color-grid)",
};
