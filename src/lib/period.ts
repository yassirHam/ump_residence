import { MONTH_DAYS_365, MONTH_START_HOUR, type WeatherDataset, type Year } from "../engine/thermalEngine";

/** Year shown: one year, or both overlaid */
export type YearMode = Year | "compare";
/** -1 = whole year, 0..11 = month */
export type MonthSel = number;

export interface Period {
  year: YearMode;
  month: MonthSel;
}

export const MONTHS_SHORT = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
export const MONTHS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

export function periodLabel(month: MonthSel, year?: Year): string {
  const m = month < 0 ? "Année" : MONTHS_LONG[month][0].toUpperCase() + MONTHS_LONG[month].slice(1);
  return year ? `${m} ${year}` : m;
}

/** Hour range [start, end) for the selection */
export function hourRange(month: MonthSel): [number, number] {
  if (month < 0) return [0, 8760];
  const s = MONTH_START_HOUR[month];
  return [s, s + MONTH_DAYS_365[month] * 24];
}

export type Series = WeatherDataset["hourly"];

/** Real measured hourly series of a year (2026 stops at its last available hour). */
export function realSeries(w: WeatherDataset, y: Year): Series | null {
  if (y === 2025) return w.hourly;
  return w.hourly2026 ?? null;
}

export interface ClimateStats {
  hours: number;
  /** number of hours expected in the period */
  expected: number;
  tMean: number;
  tMin: number;
  tMax: number;
  ghiKwh: number;
  hdd: number;
  cdd: number;
  hot35: number;
  frost: number;
  rhMean: number;
}

export function climateStats(s: Series, month: MonthSel): ClimateStats | null {
  const [a, b] = hourRange(month);
  const end = Math.min(b, s.t.length);
  const n = end - a;
  if (n <= 0) return null;
  let sum = 0;
  let min = Infinity;
  let max = -Infinity;
  let ghi = 0;
  let hot = 0;
  let frost = 0;
  let rh = 0;
  for (let i = a; i < end; i++) {
    const t = s.t[i];
    sum += t;
    if (t < min) min = t;
    if (t > max) max = t;
    if (t >= 35) hot++;
    if (t <= 0) frost++;
    ghi += s.ghi[i];
    rh += s.rh[i];
  }
  // Degree-days on daily means, complete days only
  let hdd = 0;
  let cdd = 0;
  for (let d = a; d + 24 <= end; d += 24) {
    let m = 0;
    for (let h = 0; h < 24; h++) m += s.t[d + h];
    m /= 24;
    hdd += Math.max(0, 18 - m);
    cdd += Math.max(0, m - 24);
  }
  return { hours: n, expected: b - a, tMean: sum / n, tMin: min, tMax: max, ghiKwh: ghi / 1000, hdd, cdd, hot35: hot, frost, rhMean: rh / n };
}

/** "1–5 déc." style label when a 2026 period is incomplete */
export function partialNote(st: ClimateStats | null, month: MonthSel): string | null {
  if (!st || st.hours >= st.expected) return null;
  const days = Math.floor(st.hours / 24);
  if (month < 0) return `données disponibles jusqu'au jour ${days} de l'année`;
  return `données disponibles du 1er au ${days} ${MONTHS_LONG[month]}`;
}

export function dayLabel(hourIndex: number): string {
  let d = Math.floor(hourIndex / 24);
  for (let m = 0; m < 12; m++) {
    if (d < MONTH_DAYS_365[m]) return `${d + 1} ${MONTHS_SHORT[m].toLowerCase()}`;
    d -= MONTH_DAYS_365[m];
  }
  return "";
}

export function hourLabel(hourIndex: number): string {
  return `${dayLabel(hourIndex)}, ${String(hourIndex % 24).padStart(2, "0")} h`;
}
