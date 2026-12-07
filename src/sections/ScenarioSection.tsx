import { useState } from "react";
import type { ScenarioSummary, SimulationParams } from "../engine/thermalEngine";
import { scrollToEl } from "../lib/scroll";
import { Section, SectionHead, fr } from "../ui/kit";

function Bar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 bg-night-3" aria-hidden="true">
        <div className="h-2 transition-[width] duration-700" style={{ width: `${Math.max(1.5, (value / max) * 100)}%`, background: color }} />
      </div>
      <span className="num w-24 shrink-0 text-right text-[14px] text-paper">{label}</span>
    </div>
  );
}

export function ScenarioSection({ scenarios, onApply, year }: { scenarios: ScenarioSummary[]; onApply: (p: SimulationParams) => void; year: 2025 | 2026 }) {
  const [open, setOpen] = useState<string | null>(null);
  const maxHvac = Math.max(1, ...scenarios.map((s) => s.hvacElMwh));
  const maxHours = Math.max(1, ...scenarios.map((s) => s.discomfortHours28));
  const base = scenarios[0];

  return (
    <Section id="scenarios">
      <SectionHead
        title={
          <>
            Quatre façons
            <br />
            de faire mieux
          </>
        }
        aside={
          <p className="text-[13px] leading-relaxed text-mute">
            {`Chaque scénario relance la simulation complète sur l'année ${year}${year === 2026 ? " (heures sans données complétées par 2025)" : ""}.`} Les paramètres modifiés sont des hypothèses d'étude, pas des choix du projet.
          </p>
        }
      >
        Deux questions départagent les variantes : combien d'électricité pour chauffer et refroidir les salles collectives, et combien d'heures une chambre
        sud du 2e étage passe au-dessus de 28 °C sans climatisation.
      </SectionHead>

      {scenarios.length === 0 ? (
        <p className="text-soft">Calcul des scénarios…</p>
      ) : (
        <div>
          <div className="hidden grid-cols-12 gap-6 border-b border-rule pb-2 text-[12px] text-mute md:grid">
            <span className="col-span-4">Scénario</span>
            <span className="col-span-3">Électricité chauffage et froid</span>
            <span className="col-span-3">Heures au-dessus de 28 °C en chambre</span>
            <span className="col-span-2 text-right">Maximum en chambre</span>
          </div>
          <ol className="divide-y divide-rule">
            {scenarios.map((s, i) => {
              const isOpen = open === s.id;
              const hoursDelta = base ? s.discomfortHours28 - base.discomfortHours28 : 0;
              return (
                <li key={s.id} className="py-5">
                  <div className="grid gap-4 md:grid-cols-12 md:items-center md:gap-6">
                    <div className="md:col-span-4">
                      <button onClick={() => setOpen(isOpen ? null : s.id)} aria-expanded={isOpen} className="group flex w-full items-baseline gap-3 text-left">
                        <span className="num text-[12px] text-mute">{i === 0 ? "Réf." : `S${i}`}</span>
                        <span className="display-tight text-[19px] text-paper group-hover:text-timber-hi">{s.name.replace(/^S\d\s—\s/, "")}</span>
                      </button>
                    </div>
                    <div className="md:col-span-3">
                      <Bar value={s.hvacElMwh} max={maxHvac} color={i === 0 ? "var(--color-mute)" : "var(--color-track-hi)"} label={`${fr(s.hvacElMwh, 1)} MWh`} />
                      {i > 0 && <p className="num mt-1 text-[12px] text-track-hi">{s.savingsPct > 0 ? `−${s.savingsPct}` : `+${-s.savingsPct}`} % vs référence</p>}
                    </div>
                    <div className="md:col-span-3">
                      <Bar value={s.discomfortHours28} max={maxHours} color={i === 0 ? "var(--color-mute)" : "var(--color-ember)"} label={`${fr(s.discomfortHours28)} h`} />
                      {i > 0 && (
                        <p className="num mt-1 text-[12px] text-ember-hi">
                          {hoursDelta <= 0 ? "−" : "+"}
                          {fr(Math.abs(hoursDelta))} h vs référence
                        </p>
                      )}
                    </div>
                    <div className="num text-[22px] text-paper md:col-span-2 md:text-right">
                      {fr(s.maxBedTemp, 1)}
                      <span className="ml-1 text-sm text-mute">°C</span>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="mt-4 grid gap-4 md:grid-cols-12 md:gap-6">
                      <p className="text-[14px] leading-relaxed text-soft md:col-span-6 md:col-start-1">{s.description}</p>
                      <div className="md:col-span-6 md:text-right">
                        <button
                          onClick={() => {
                            onApply(s.params);
                            scrollToEl("simulation");
                          }}
                          className="rounded-full bg-timber-hi px-4 py-2 text-[13.5px] font-medium text-night hover:bg-plaster"
                        >
                          Charger dans le simulateur
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </Section>
  );
}
