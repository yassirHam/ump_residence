import { useEffect, useRef } from "react";
import { ProvenanceMark } from "../ui/Provenance";
import type { PartDetail } from "./parts";

const fr = (n: number, d = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

function LayerStack({ layers }: { layers: NonNullable<PartDetail["layers"]> }) {
  const total = layers.rsi + layers.rse + layers.items.reduce((a, l) => a + l.r, 0);
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between text-[12px] text-mute">
        <span>Part de chaque couche dans la résistance totale</span>
        <span className="num">R = {fr(total, 2)}</span>
      </div>
      <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-full bg-night-3">
        <div style={{ width: `${(layers.rse / total) * 100}%` }} className="bg-rule-strong" title="Résistance superficielle extérieure" />
        {layers.items.map((l) => (
          <div key={l.name} style={{ width: `${(l.r / total) * 100}%`, background: l.color }} title={`${l.name} : R ${fr(l.r, 3)}`} />
        ))}
        <div style={{ width: `${(layers.rsi / total) * 100}%` }} className="bg-rule-strong" title="Résistance superficielle intérieure" />
      </div>
      <ul className="num mt-3 space-y-1 text-[12.5px]">
        {layers.items.map((l) => (
          <li key={l.name} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2 text-soft">
              <span className="h-2 w-2 shrink-0 rounded-[1px]" style={{ background: l.color }} />
              <ProvenanceMark kind={l.source} />
              <span className="truncate">{l.name}</span>
            </span>
            <span className="shrink-0 text-paper">
              {fr(l.cm, l.cm < 1 ? 1 : 1)} cm <span className="text-mute">R {fr(l.r, 2)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PartPanel({ detail, onClose, onAction }: { detail: PartDetail; onClose: () => void; onAction: (target: string) => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, [detail.title]);

  return (
    <article
      key={detail.title + detail.kicker}
      role="dialog"
      aria-modal="false"
      aria-label={detail.title}
      className="panel-in pointer-events-auto max-h-full overflow-y-auto rounded-[3px] border border-rule-strong bg-night/90 p-5 backdrop-blur-md md:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs text-timber-hi">{detail.kicker}</p>
        <button
          ref={closeRef}
          onClick={onClose}
          className="-mr-1 -mt-1 flex h-8 items-center gap-1.5 rounded-full px-2.5 text-[12.5px] text-soft hover:bg-night-3 hover:text-paper"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
          Retour à la visite
        </button>
      </div>
      <h2 className="display-tight mt-2 text-[24px] text-paper md:text-[27px]">{detail.title}</h2>
      <p className="mt-3 text-[14px] leading-relaxed text-soft">{detail.body}</p>

      <dl className="mt-4 divide-y divide-rule border-y border-rule">
        {detail.facts.map((f) => (
          <div key={f.label} className="flex items-baseline justify-between gap-4 py-2">
            <dt className="flex items-center gap-2 text-[13px] text-soft">
              <ProvenanceMark kind={f.source} />
              {f.label}
            </dt>
            <dd className="num shrink-0 text-right text-[14.5px] text-paper">
              {f.value}
              {f.unit && <span className="ml-1 text-xs text-mute">{f.unit}</span>}
            </dd>
          </div>
        ))}
      </dl>

      {detail.layers && <LayerStack layers={detail.layers} />}

      {detail.doc && (
        <figure className="mt-5">
          <div className="overflow-hidden rounded-[2px] bg-plaster p-2">
            <img src={detail.doc.src} alt={detail.doc.caption} className="max-h-24 w-full object-contain" />
          </div>
          <figcaption className="mt-1.5 text-[11.5px] text-mute">{detail.doc.caption}</figcaption>
        </figure>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {detail.action ? (
          <button onClick={() => onAction(detail.action!.target)} className="rounded-full bg-timber-hi px-4 py-2 text-[13px] font-medium text-night hover:bg-plaster">
            {detail.action.label}
          </button>
        ) : (
          <span />
        )}
        <span className="text-[11.5px] text-mute">Échap ou molette pour revenir</span>
      </div>
    </article>
  );
}
