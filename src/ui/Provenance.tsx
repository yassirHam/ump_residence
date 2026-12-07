export type Provenance = "fourni" | "calcule" | "hypothese";

const LABEL: Record<Provenance, string> = {
  fourni: "Donnée du projet",
  calcule: "Calculé",
  hypothese: "Hypothèse",
};

const DESCRIPTION: Record<Provenance, string> = {
  fourni: "Valeur lue dans le CPS, les plans ou les classeurs du projet",
  calcule: "Valeur calculée à partir des données du projet",
  hypothese: "Valeur supposée, à confirmer avant toute conclusion",
};

/** Shape + colour + word, so provenance never relies on colour alone. */
export function ProvenanceMark({ kind, withLabel = false }: { kind: Provenance; withLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 align-middle" title={DESCRIPTION[kind]}>
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" className="shrink-0">
        {kind === "fourni" && <circle cx="5" cy="5" r="4" fill="var(--color-paper)" />}
        {kind === "calcule" && <circle cx="5" cy="5" r="3.6" fill="none" stroke="var(--color-track-hi)" strokeWidth="1.6" />}
        {kind === "hypothese" && (
          <circle cx="5" cy="5" r="3.6" fill="none" stroke="var(--color-timber-hi)" strokeWidth="1.6" strokeDasharray="2.2 1.6" />
        )}
      </svg>
      {withLabel ? <span className="text-[11px] text-soft">{LABEL[kind]}</span> : <span className="sr-only">{LABEL[kind]}</span>}
    </span>
  );
}

export function ProvenanceLegend({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-x-5 gap-y-1 ${className}`}>
      {(Object.keys(LABEL) as Provenance[]).map((k) => (
        <ProvenanceMark key={k} kind={k} withLabel />
      ))}
    </div>
  );
}
