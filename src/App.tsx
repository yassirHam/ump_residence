import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { BuildStory } from "./story/BuildStory";
import { Nav } from "./ui/Nav";
import { ClimateSection } from "./sections/ClimateSection";
import { EnvelopeSection } from "./sections/EnvelopeSection";
import { SimulationSection, type Sims } from "./sections/SimulationSection";
import { EnergySection } from "./sections/EnergySection";
import { ScenarioSection } from "./sections/ScenarioSection";
import { ZonesSection } from "./sections/ZonesSection";
import { MethodSection } from "./sections/MethodSection";
import {
  DEFAULT_SIM_PARAMS,
  runDynamicSimulation,
  runScenarioSuite,
  weatherForYear,
  type ScenarioSummary,
  type SimulationParams,
  type WeatherDataset,
  type Year,
} from "./engine/thermalEngine";
import type { MonthSel, YearMode } from "./lib/period";
import { ScrollTrigger, startSmoothScroll } from "./lib/scroll";

export default function App() {
  const [weather, setWeather] = useState<WeatherDataset | null>(null);
  const [params, setParams] = useState<SimulationParams>(DEFAULT_SIM_PARAMS);
  const [scenarios, setScenarios] = useState<ScenarioSummary[]>([]);
  // Shared period: the climate and simulation sections show the same year and month
  const [year, setYear] = useState<YearMode>(2025);
  const [month, setMonth] = useState<MonthSel>(7);
  const deferredParams = useDeferredValue(params);
  const scenarioYear: Year = year === "compare" ? 2025 : year;

  useEffect(() => startSmoothScroll(), []);

  useEffect(() => {
    fetch("/data/oujda-weather.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d: WeatherDataset) => setWeather(d))
      .catch((e) => console.error("Série météo indisponible :", e));
  }, []);

  const years = useMemo(() => (weather ? { 2025: weatherForYear(weather, 2025), 2026: weatherForYear(weather, 2026) } : null), [weather]);

  // Scenario suite runs 5 full-year simulations: defer it off the first paint
  useEffect(() => {
    if (!weather || !years) return;
    const id = window.setTimeout(() => setScenarios(runScenarioSuite({ ...weather, hourly: years[scenarioYear].hourly })), 400);
    return () => window.clearTimeout(id);
  }, [weather, years, scenarioYear]);

  // Sections below the story change height once data arrives
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 100);
    return () => window.clearTimeout(id);
  }, [weather, scenarios.length, year, month]);

  const sims = useMemo<Sims>(() => {
    if (!weather || !years) return { 2025: null, 2026: null };
    return {
      2025: runDynamicSimulation(weather, deferredParams),
      2026: weather.hourly2026 ? runDynamicSimulation({ ...weather, hourly: years[2026].hourly }, deferredParams) : null,
    };
  }, [weather, years, deferredParams]);
  const sim = sims[2025];

  return (
    <>
      <Nav />
      <main>
        <BuildStory sim={sim} params={params} tMin={weather?.meta.tMin ?? -2.1} />
        <ClimateSection weather={weather} year={year} month={month} onYear={setYear} onMonth={setMonth} />
        <EnvelopeSection
          weather={weather}
          wallR={params.wallInsulationR}
          roofR={params.roofInsulationR}
          windowUw={params.windowUw}
          onWallR={(v) => setParams((p) => ({ ...p, wallInsulationR: v }))}
          onRoofR={(v) => setParams((p) => ({ ...p, roofInsulationR: v }))}
        />
        <SimulationSection
          params={params}
          onParams={setParams}
          sims={sims}
          realHours2026={years?.[2026].realHours ?? 0}
          year={year}
          month={month}
          onYear={setYear}
          onMonth={setMonth}
        />
        <EnergySection sim={sim} />
        <ScenarioSection scenarios={scenarios} onApply={setParams} year={scenarioYear} />
        <ZonesSection />
        <MethodSection />
      </main>
    </>
  );
}
