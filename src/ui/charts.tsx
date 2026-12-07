import { useEffect, useRef, useState } from "react";
import { fr } from "./kit";
import { ProvenanceMark, type Provenance } from "./Provenance";

/** Number that eases to its new value instead of jumping, so a change is visible. */
export function AnimatedNumber({ value, digits = 0 }: { value: number; digits?: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const raf = useRef(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !Number.isFinite(value)) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const a = from.current;
    const dur = 650;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      const v = a + (value - a) * e;
      setShown(v);
      from.current = v;
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [value]);
  return <>{fr(shown, digits)}</>;
}

/**
 * Difference badge. `goodWhen` says which direction is an improvement
 * (e.g. fewer overheating hours = "down"); "neutral" for plain differences such as temperature.
 */
export function Delta({
  value,
  digits = 0,
  unit,
  goodWhen = "neutral",
  label,
}: {
  value: number | null;
  digits?: number;
  unit?: string;
  goodWhen?: "up" | "down" | "neutral";
  label?: string;
}) {
  if (value === null || !Number.isFinite(value)) return null;
  const zero = Math.abs(value) < Math.pow(10, -digits) / 2;
  const up = value > 0;
  const tone = zero || goodWhen === "neutral" ? "text-soft" : (up ? goodWhen === "up" : goodWhen === "down") ? "text-leaf" : "text-ember-hi";
  return (
    <span className={`num inline-flex items-center gap-1 text-[12px] ${tone}`}>
      {!zero && (
        <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" className={up ? "" : "rotate-180"}>
          <path d="M5 1 L9 8 H1 Z" fill="currentColor" />
        </svg>
      )}
      {zero ? "=" : `${up ? "+" : "−"}${fr(Math.abs(value), digits)}`}
      {unit && !zero && <span>{unit}</span>}
      {label && <span className="text-mute">{label}</span>}
    </span>
  );
}

/** KPI with animated value, optional comparison value and delta. */
export function Measure({
  label,
  value,
  digits = 0,
  unit,
  source,
  tone = "paper",
  compare,
  goodWhen,
  note,
  bar,
}: {
  label: string;
  value: number | null;
  digits?: number;
  unit?: string;
  source?: Provenance;
  tone?: "paper" | "ember" | "track" | "timber";
  /** value for the other year, shown small with a delta */
  compare?: { value: number | null; label: string };
  goodWhen?: "up" | "down" | "neutral";
  note?: string;
  /** optional 0..1 fill shown under the number */
  bar?: number;
}) {
  const color = { paper: "text-paper", ember: "text-ember-hi", track: "text-track-hi", timber: "text-timber-hi" }[tone];
  return (
    <div className="group border-t border-rule pt-3 transition-colors hover:border-rule-strong">
      <div className="flex items-center gap-2 text-[13px] text-soft">
        {source && <ProvenanceMark kind={source} />}
        <span>{label}</span>
      </div>
      <div className={`num display-tight mt-2 text-[clamp(1.7rem,2.8vw,2.5rem)] ${color}`}>
        {value === null ? "—" : <AnimatedNumber value={value} digits={digits} />}
        {unit && <span className="ml-1.5 align-baseline text-sm font-normal text-mute">{unit}</span>}
      </div>
      {bar !== undefined && (
        <div className="mt-2 h-[3px] w-full bg-night-3">
          <div className="h-[3px] bg-current transition-[width] duration-700" style={{ width: `${Math.max(0, Math.min(1, bar)) * 100}%`, color: "var(--color-timber-hi)" }} />
        </div>
      )}
      {compare && (
        <p className="num mt-1.5 flex flex-wrap items-center gap-x-2 text-[12px] text-mute">
          <span>
            {compare.label} {compare.value === null ? "—" : fr(compare.value, digits)}
          </span>
          {value !== null && compare.value !== null && <Delta value={value - compare.value} digits={digits} goodWhen={goodWhen} />}
        </p>
      )}
      {note && <p className="mt-1 text-xs text-mute">{note}</p>}
    </div>
  );
}

export interface SeriesToggle {
  key: string;
  label: string;
  color: string;
  dashed?: boolean;
}

/** Clickable legend: each entry shows or hides its series. */
export function ToggleLegend({ items, hidden, onToggle }: { items: SeriesToggle[]; hidden: Set<string>; onToggle: (k: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Séries affichées">
      {items.map((s) => {
        const off = hidden.has(s.key);
        return (
          <button
            key={s.key}
            onClick={() => onToggle(s.key)}
            aria-pressed={!off}
            className={`flex items-center gap-2 rounded-full border px-3 py-1 text-[12.5px] transition-colors ${off ? "border-rule text-mute line-through" : "border-rule-strong text-soft hover:text-paper"}`}
          >
            <svg width="16" height="6" aria-hidden="true">
              <line x1="0" y1="3" x2="16" y2="3" stroke={off ? "var(--color-rule-strong)" : s.color} strokeWidth="2.4" strokeDasharray={s.dashed ? "4 3" : undefined} />
            </svg>
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

export function useToggleSet(initial: string[] = []) {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set(initial));
  const toggle = (k: string) =>
    setHidden((prev) => {
      const n = new Set(prev);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });
  const reset = (keys: string[]) => setHidden(new Set(keys));
  return [hidden, toggle, reset] as const;
}
