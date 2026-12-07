import { DISCREPANCIES, MISSING_PARAMETERS, TEN_STEPS_ROADMAP } from "../data/projectData";
import { ProvenanceLegend } from "../ui/Provenance";
import { Section, SectionHead } from "../ui/kit";

const DOWNLOADS = [
  { href: "/downloads/UMP_Oujda_zones_entree_simulation.xlsx", name: "UMP_Oujda_zones_entree_simulation.xlsx", what: "Classeur d'entrée : 6 feuilles, 104 locaux Z001 à Z104" },
  { href: "/downloads/demarrage_simulation_UMP_Oujda.py", name: "demarrage_simulation_UMP_Oujda.py", what: "Script de préparation et de vérification, commenté en français" },
  { href: "/downloads/zones_individuelles_104.csv", name: "zones_individuelles_104.csv", what: "Export CSV des 104 locaux préparés" },
  { href: "/downloads/synthese_par_niveau.csv", name: "synthese_par_niveau.csv", what: "Surfaces et volumes par niveau" },
  { href: "/downloads/oujda_hourly_weather_2025.csv", name: "oujda_hourly_weather_2025.csv", what: "Météo horaire 2025 : T, GHI, DNI, DHI, HR" },
];

export function MethodSection() {
  return (
    <>
      <Section id="ecarts">
        <SectionHead
          title={
            <>
              Ce que les documents
              <br />
              ne disent pas pareil
            </>
          }
        >
          Le CPS, les plans et les classeurs se contredisent sur {DISCREPANCIES.length} points. Le modèle retient une valeur pour chacun et garde la trace de l'autre.
        </SectionHead>
        <div className="divide-y divide-rule border-y border-rule">
          {DISCREPANCIES.map((d) => (
            <article key={d.topic} className="grid gap-3 py-6 md:grid-cols-12 md:gap-8">
              <h3 className="display-tight text-[19px] text-paper md:col-span-3">{d.topic}</h3>
              <div className="text-[14px] leading-relaxed md:col-span-3">
                <p className="text-[12px] text-mute">Retenu</p>
                <p className="text-paper">{d.retained}</p>
              </div>
              <div className="text-[14px] leading-relaxed md:col-span-3">
                <p className="text-[12px] text-mute">Autre source</p>
                <p className="text-soft">{d.conflict}</p>
              </div>
              <p className="text-[14px] leading-relaxed text-soft md:col-span-3">{d.rule}</p>
            </article>
          ))}
        </div>

        <div className="mt-20 grid gap-10 md:grid-cols-12">
          <h3 className="display-tight text-2xl text-paper md:col-span-4">Données à compléter avant des résultats définitifs</h3>
          <ul className="divide-y divide-rule border-y border-rule md:col-span-8">
            {MISSING_PARAMETERS.map((m) => (
              <li key={m.item} className="grid gap-2 py-4 md:grid-cols-8 md:gap-6">
                <span className={`text-[12.5px] md:col-span-1 ${m.priority === "Haute" ? "text-ember-hi" : "text-timber-hi"}`}>{m.priority}</span>
                <span className="text-[14px] text-paper md:col-span-4">{m.item}</span>
                <span className="text-[13px] text-soft md:col-span-3">{m.impact}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section id="livrables">
        <SectionHead
          title={
            <>
              La méthode,
              <br />
              en dix étapes
            </>
          }
          aside={<ProvenanceLegend />}
        >
          Chaque étape du projet académique, de la lecture des classeurs à la comparaison des scénarios, et les fichiers qu'elle a produits.
        </SectionHead>

        <ol className="grid gap-x-10 md:grid-cols-2">
          {TEN_STEPS_ROADMAP.map((s) => (
            <li key={s.step} className="grid grid-cols-[3rem_1fr] gap-4 border-t border-rule py-5">
              <span className="num display-tight text-3xl text-mute">{String(s.step).padStart(2, "0")}</span>
              <div>
                <p className="text-[15.5px] text-paper">{s.title}</p>
                <p className="mt-1 text-[13.5px] leading-relaxed text-soft">{s.detail}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-24 grid gap-10 md:grid-cols-12">
          <h3 className="display-tight text-2xl text-paper md:col-span-4">Fichiers téléchargeables</h3>
          <ul className="divide-y divide-rule border-y border-rule md:col-span-8">
            {DOWNLOADS.map((d) => (
              <li key={d.href}>
                <a href={d.href} download className="group grid gap-1 py-4 md:grid-cols-8 md:gap-6">
                  <span className="text-[14.5px] text-paper underline-offset-4 group-hover:text-timber-hi group-hover:underline md:col-span-4">{d.name}</span>
                  <span className="text-[13px] text-soft md:col-span-3">{d.what}</span>
                  <span className="flex items-center text-timber-hi md:col-span-1 md:justify-end" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 4v12M6 10l6 6 6-6M5 20h14" />
                    </svg>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <footer className="border-t border-rule px-5 py-12 text-[13px] text-mute md:px-12">
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-6 md:flex-row">
          <p className="max-w-[60ch]">
            Simulation prévisionnelle en phase de conception. Le bâtiment n'est pas construit : aucune valeur de cette page n'est une mesure de consommation.
            Les hypothèses sont marquées comme telles.
          </p>
          <p>
            Module Efficacité énergétique · ENSA Al Hoceima
            <br />
            Réalisé par Omayma Obouh, Salwa Rhandour et Omar Zainabi
          </p>
        </div>
      </footer>
    </>
  );
}
