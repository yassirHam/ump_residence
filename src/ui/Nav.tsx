import { useEffect, useState } from "react";
import { scrollToEl } from "../lib/scroll";
import { useTheme } from "../lib/theme";

const LINKS = [
  { id: "construction", label: "Construction" },
  { id: "climat", label: "Climat" },
  { id: "enveloppe", label: "Enveloppe" },
  { id: "simulation", label: "Simulation" },
  { id: "bilan", label: "Bilan" },
  { id: "scenarios", label: "Scénarios" },
  { id: "zones", label: "Locaux" },
];

export function Nav() {
  const [current, setCurrent] = useState("construction");
  const [solid, setSolid] = useState(false);
  const { theme, toggle } = useTheme();

  useEffect(() => {
    const ids = [...LINKS.map((l) => l.id), "ecarts", "livrables"];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    const onScroll = () => {
      const story = document.getElementById("construction");
      setSolid(!!story && window.scrollY > story.offsetHeight - window.innerHeight - 4);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToEl(id);
  };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${solid ? "border-b border-rule bg-night/85 backdrop-blur-md" : ""}`}>
      <a href="#simulation" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-paper focus:px-3 focus:py-2 focus:text-night">
        Aller au simulateur
      </a>
      <div className="flex h-14 items-center justify-between px-5 md:h-16 md:px-12">
        <a href="#construction" onClick={go("construction")} className="flex items-baseline gap-2 text-paper">
          <span className="display-tight text-[17px] tracking-tight">Résidanat UMP</span>
          <span className="hidden text-[13px] text-mute sm:inline">Oujda</span>
        </a>
        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="flex items-center gap-6 text-[13.5px]">
            {LINKS.map((l) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={go(l.id)}
                  aria-current={current === l.id ? "true" : undefined}
                  className={`transition-colors ${current === l.id ? "text-paper" : "text-soft hover:text-paper"}`}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
        <button
          onClick={toggle}
          aria-label={theme === "light" ? "Passer en mode sombre" : "Passer en mode clair"}
          title={theme === "light" ? "Mode sombre" : "Mode clair"}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-rule-strong text-soft transition-colors hover:text-paper"
        >
          {theme === "light" ? (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
            </svg>
          ) : (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
        </button>
        <a href="#livrables" onClick={go("livrables")} className="rounded-full bg-timber-hi px-4 py-1.5 text-[13.5px] font-medium text-night transition-colors hover:bg-plaster">
          Fichiers du projet
        </a>
        </div>
      </div>
    </header>
  );
}
