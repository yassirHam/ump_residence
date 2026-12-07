import { MONTHS_SHORT, type MonthSel, type YearMode } from "../lib/period";

/**
 * Year + month selector. Each month button carries a small bar of its mean
 * temperature for the years shown, so the picker itself reads as a chart.
 */
export function PeriodPicker({
  year,
  month,
  onYear,
  onMonth,
  monthly,
  partialFrom2026,
  label = "Période affichée",
}: {
  year: YearMode;
  month: MonthSel;
  onYear: (y: YearMode) => void;
  onMonth: (m: MonthSel) => void;
  /** mean temperature per month: [2025, 2026|null] */
  monthly: [number, number | null][];
  /** month index from which 2026 is partial or missing */
  partialFrom2026?: number;
  label?: string;
}) {
  const all = monthly.flatMap(([a, b]) => (b === null ? [a] : [a, b]));
  const lo = Math.min(...all, 0);
  const hi = Math.max(...all, 1);
  const h = (v: number) => 3 + ((v - lo) / (hi - lo)) * 19;
  const show25 = year !== 2026;
  const show26 = year !== 2025;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") onMonth(Math.min(11, month + 1));
    else if (e.key === "ArrowLeft") onMonth(Math.max(-1, month - 1));
    else return;
    e.preventDefault();
  };

  return (
    <div className="rounded-[3px] border border-rule bg-night-2 p-2.5 shadow-[0_12px_32px_-12px_var(--color-shadow)] md:px-4 md:py-3" role="group" aria-label={label}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Année" className="inline-flex rounded-full border border-rule p-0.5">
          {(
            [
              [2025, "2025"],
              [2026, "2026"],
              ["compare", "Comparer"],
            ] as [YearMode, string][]
          ).map(([v, l]) => (
            <button
              key={String(v)}
              role="radio"
              aria-checked={year === v}
              onClick={() => onYear(v)}
              className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] transition-colors ${year === v ? "bg-paper text-night" : "text-soft hover:text-paper"}`}
            >
              {v === "compare" && (
                <span className="flex gap-0.5" aria-hidden="true">
                  <span className="h-2 w-2 rounded-full bg-timber-hi" />
                  <span className="h-2 w-2 rounded-full bg-track-hi" />
                </span>
              )}
              {l}
            </button>
          ))}
        </div>
        <p className="text-[12px] text-mute">Flèches gauche et droite pour changer de mois</p>
      </div>

      <div role="radiogroup" aria-label="Mois" onKeyDown={onKey} className="mt-2.5 grid grid-cols-7 gap-1 sm:grid-cols-13">
        <button
          role="radio"
          aria-checked={month === -1}
          tabIndex={month === -1 ? 0 : -1}
          onClick={() => onMonth(-1)}
          className={`col-span-1 flex h-[52px] flex-col items-center justify-end rounded-[2px] px-1 pb-1 text-[12px] leading-none transition-colors ${month === -1 ? "bg-paper text-night" : "bg-night-3 text-soft hover:text-paper"}`}
        >
          Année
        </button>
        {MONTHS_SHORT.map((m, i) => {
          const [a, b] = monthly[i] ?? [0, null];
          const on = month === i;
          const partial = partialFrom2026 !== undefined && i >= partialFrom2026;
          return (
            <button
              key={m}
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onMonth(i)}
              aria-label={`${m}${partial && show26 ? ", 2026 partiel" : ""}`}
              className={`group relative flex h-[52px] flex-col items-center justify-end rounded-[2px] px-1 pb-1 leading-none transition-colors ${on ? "bg-paper" : "bg-night-3 hover:bg-rule"}`}
            >
              <span className="absolute inset-x-0 top-1 flex items-end justify-center gap-[3px]" style={{ height: 22 }} aria-hidden="true">
                {show25 && <span className="w-1.5 rounded-t-[1px] bg-timber-hi transition-[height] duration-500" style={{ height: h(a), opacity: on ? 1 : 0.7 }} />}
                {show26 &&
                  (b !== null ? (
                    <span className="w-1.5 rounded-t-[1px] bg-track-hi transition-[height] duration-500" style={{ height: h(b), opacity: on ? 1 : 0.7 }} />
                  ) : (
                    <span className="w-1.5 border border-dashed border-mute" style={{ height: 8 }} />
                  ))}
              </span>
              <span className={`text-[12px] ${on ? "text-night" : "text-soft group-hover:text-paper"}`}>{m}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
