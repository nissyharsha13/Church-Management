import type { Bi } from "./content";

/** Paragraphs (a blank line starts a new one; a single line break stays a line break). */
export function Paras({ text, className = "", pClass = "" }: { text: string; className?: string; pClass?: string }) {
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (!paras.length) return null;
  return (
    <div className={className}>
      {paras.map((p, i) => <p key={i} className={pClass}>{p.split("\n").flatMap((line, j) => (j ? [<br key={j} />, line] : [line]))}</p>)}
    </div>
  );
}

/** One item per line. */
export function Lines({ text, className = "" }: { text: string; className?: string }) {
  const items = text.split("\n").map((l) => l.trim()).filter(Boolean);
  return <ul className={className}>{items.map((l, i) => <li key={i}>{l}</li>)}</ul>;
}

/**
 * A Bible verse: Telugu first, English underneath in smaller type, as on the church screens (D-029).
 * Either language may be missing; then only the other is shown.
 */
export function Verse({ verse, reference, tone = "light", align = "center", size = "lg" }: {
  verse: Bi; reference: Bi; tone?: "light" | "dark"; align?: "center" | "left"; size?: "lg" | "sm";
}) {
  const te = verse.te.trim(), en = verse.en.trim();
  if (!te && !en) return null;
  const dark = tone === "dark";
  const refTe = reference.te.trim(), refEn = reference.en.trim();
  const big = size === "lg";
  return (
    <figure className={align === "center" ? "text-center" : "text-left"} data-testid="site-verse">
      <blockquote className="space-y-3">
        {te && <p lang="te" className={`font-[family-name:var(--font-telugu-serif)] ${big ? "text-xl leading-loose sm:text-2xl sm:leading-loose" : "text-base leading-loose"} ${dark ? "text-ivory" : "text-navy-900"}`}>{te}</p>}
        {en && <p className={`font-[family-name:var(--font-serif-display)] italic ${big ? (te ? "text-base sm:text-lg" : "text-xl sm:text-2xl") : "text-sm"} ${dark ? "text-navy-200" : "text-navy-600"}`}>{en}</p>}
      </blockquote>
      {(refTe || refEn) && (
        <figcaption className={`mt-4 text-sm font-semibold ${dark ? "text-brass-300" : "text-brass-700"}`}>
          {refTe && <span lang="te">{refTe}</span>}
          {refTe && refEn && <span className="mx-2 opacity-60">·</span>}
          {refEn && <span className="text-xs uppercase tracking-[0.16em]">{refEn}</span>}
        </figcaption>
      )}
    </figure>
  );
}
