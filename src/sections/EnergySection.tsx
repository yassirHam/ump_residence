import { useState } from "react";
import { AC_EQUIPMENT, BUILDING_CONSTANTS as B, CPS_ENERGY_BALANCE, type DataStatus } from "../data/projectData";
import type { FullSimulationOutput } from "../engine/thermalEngine";
import { ProvenanceMark, type Provenance } from "../ui/Provenance";
import { Kpi, Section, SectionHead, fr } from "../ui/kit";

const prov = (s: DataStatus): Provenance => (s === "Donnée CPS" ? "fourni" : s === "Calculée" ? "calcule" : "hypothese");

/* One hue family per kind of use, ordered by share, drawn from the site palette */
const USE_COLORS: Record<string, string> = {
  lighting: "var(--color-timber-hi)",
  outlets: "var(--color-timber)",
  hvac: "var(--color-track-hi)",
  kitchen: "var(--color-ember)",
  it: "var(--color-soft)",
  vmc: "var(--color-track)",
  dhw: "var(--color-ember-hi)",
  elevators: "var(--color-mute)",
  smoke: "var(--color-rule-strong)",
};

export function EnergySection({ sim }: { sim: FullSimulationOutput | null }) {
  const [sel, setSel] = useState<string>("lighting");
  const total = CPS_ENERGY_BALANCE.reduce((a, u) => a + u.annualKwh, 0);
  const selected = CPS_ENERGY_BALANCE.find((u) => u.id === sel)!;
  const simHvac = sim ? sim.buildingHeatingElMwh + sim.buildingCoolingElMwh : null;
  const cpsHvac = CPS_ENERGY_BALANCE.find((u) => u.id === "hvac")!.annualKwh / 1000;

  return (
    <Section id="bilan">
      <SectionHead
        title={
          <>
            Où va
            <br />
            l'électricité
          </>
        }
        aside={
          <p className="text-[13px] leading-relaxed text-mute">
            Bilan préliminaire du classeur « hypo de consmm » : puissances installées du CPS, coefficients de simultanéité et durées d'usage. La cuisine
            reste un emplacement réservé tant que ses fiches techniques manquent.
          </p>
        }
      >
        {fr(total / 1000, 1)} MWh par an sur {fr(B.referenceFloorAreaM2)} m², soit {fr(total / B.referenceFloorAreaM2, 1)} kWh/m². La climatisation ne dessert que les locaux
        collectifs : {B.collectiveACUnits} appareils, aucun dans les 100 chambres.
      </SectionHead>

      {/* Proportional strip */}
      <div className="flex h-20 w-full gap-[2px] md:h-28" role="list" aria-label="Répartition de la consommation électrique annuelle par usage">
        {CPS_ENERGY_BALANCE.map((u) => {
          const share = u.annualKwh / total;
          const on = u.id === sel;
          return (
            <button
              key={u.id}
              role="listitem"
              onClick={() => setSel(u.id)}
              onMouseEnter={() => setSel(u.id)}
              onFocus={() => setSel(u.id)}
              aria-label={`${u.shortLabel}, ${fr(u.annualKwh / 1000, 1)} MWh, ${fr(share * 100, 1)} %`}
              className="group relative h-full min-w-[3px] overflow-hidden text-left transition-[filter,opacity] duration-300"
              style={{
                width: `${share * 100}%`,
                background: USE_COLORS[u.id],
                opacity: on ? 1 : 0.55,
                backgroundImage: u.isPlaceholder ? "repeating-linear-gradient(135deg, rgba(17,19,12,.28) 0 6px, transparent 6px 12px)" : undefined,
              }}
            >
              {share > 0.08 && (
                <span className="absolute bottom-2 left-2 rounded-[2px] bg-night/85 px-1.5 py-1 text-[12px] font-medium text-paper">
                  {u.shortLabel}
                  <span className="num block text-[15px]">{fr(share * 100, 1)} %</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <table className="w-full text-left text-[13.5px]">
            <caption className="sr-only">Bilan électrique préliminaire par usage</caption>
            <thead className="text-[12px] text-mute">
              <tr className="border-b border-rule">
                <th className="py-2 font-normal">Usage</th>
                <th className="py-2 text-right font-normal">Installé (kW)</th>
                <th className="hidden py-2 text-right font-normal md:table-cell">Simultanéité</th>
                <th className="py-2 text-right font-normal">MWh/an</th>
                <th className="hidden py-2 text-right font-normal md:table-cell">kWh/m²·an</th>
              </tr>
            </thead>
            <tbody className="num divide-y divide-rule">
              {CPS_ENERGY_BALANCE.map((u) => (
                <tr
                  key={u.id}
                  onMouseEnter={() => setSel(u.id)}
                  onClick={() => setSel(u.id)}
                  className={`cursor-pointer transition-colors ${u.id === sel ? "bg-night-3" : "hover:bg-night-2"}`}
                >
                  <td className="py-2.5 pl-2">
                    <span className="flex items-center gap-2 text-soft">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-[1px]" style={{ background: USE_COLORS[u.id] }} />
                      <ProvenanceMark kind={u.isPlaceholder ? "hypothese" : prov(u.status)} />
                      <span className={u.id === sel ? "text-paper" : ""}>{u.shortLabel}</span>
                    </span>
                  </td>
                  <td className="py-2.5 text-right text-paper">{fr(u.installedKw, 1)}</td>
                  <td className="hidden py-2.5 text-right text-soft md:table-cell">{fr(u.simultaneity, 1)}</td>
                  <td className="py-2.5 text-right text-paper">{fr(u.annualKwh / 1000, 1)}</td>
                  <td className="hidden py-2.5 pr-2 text-right text-soft md:table-cell">{fr(u.intensityKwhM2, 2)}</td>
                </tr>
              ))}
              <tr className="border-t border-rule-strong">
                <td className="py-2.5 pl-2 text-paper">Total</td>
                <td className="py-2.5 text-right text-paper">{fr(B.installedPowerKw, 1)}</td>
                <td className="hidden md:table-cell" />
                <td className="py-2.5 text-right text-paper">{fr(total / 1000, 1)}</td>
                <td className="hidden py-2.5 pr-2 text-right text-paper md:table-cell">{fr(total / B.referenceFloorAreaM2, 2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <aside className="lg:col-span-5">
          <div className="border-t border-rule pt-4">
            <p className="flex items-center gap-2 text-[13px] text-soft">
              <span className="h-2.5 w-2.5 rounded-[1px]" style={{ background: USE_COLORS[selected.id] }} />
              {selected.label}
            </p>
            <p className="num display-tight mt-3 text-5xl text-paper">
              {fr(selected.annualKwh / 1000, 1)}
              <span className="ml-2 text-base text-mute">MWh/an</span>
            </p>
            <p className="mt-3 max-w-[48ch] text-[14px] leading-relaxed text-soft">{selected.note}</p>
            <p className="num mt-3 text-[13px] text-mute">
              Pointe {fr(selected.peakKw, 1)} kW sur {fr(selected.installedKw, 1)} kW installés
            </p>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-6">
            <Kpi label="Puissance appelée" value={fr(B.peakDemandKw, 1)} unit="kW" source="calcule" />
            <Kpi label="Intensité" value={fr(B.preliminaryIntensityKwhM2, 1)} unit="kWh/m²·an" source="calcule" />
          </div>

          {simHvac !== null && (
            <div className="mt-10 border-t border-rule pt-4">
              <p className="display-tight text-lg text-paper">Climatisation : bilan forfaitaire et simulation</p>
              <div className="num mt-4 space-y-3 text-[13.5px]">
                {[
                  { label: "Bilan forfaitaire du classeur", v: cpsHvac, c: "var(--color-track-hi)", src: "calcule" as const },
                  { label: "Simulation horaire, réglages actuels", v: simHvac, c: "var(--color-timber-hi)", src: "calcule" as const },
                ].map((r) => (
                  <div key={r.label}>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-2 text-soft">
                        <ProvenanceMark kind={r.src} />
                        {r.label}
                      </span>
                      <span className="text-paper">{fr(r.v, 1)} MWh</span>
                    </div>
                    <div className="mt-1.5 h-2 bg-night-3">
                      <div className="h-2 transition-[width] duration-500" style={{ width: `${Math.min(100, (r.v / Math.max(cpsHvac, simHvac)) * 100)}%`, background: r.c }} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-mute">
                Le bilan forfaitaire suppose une durée de marche ; la simulation part des besoins horaires des salles collectives. L'écart dit ce qu'il faut
                vérifier : l'affectation des {AC_EQUIPMENT.reduce((a, e) => a + e.qty, 0)} appareils aux locaux.
              </p>
            </div>
          )}
        </aside>
      </div>
    </Section>
  );
}
