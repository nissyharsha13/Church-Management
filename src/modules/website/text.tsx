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

/**
 * English paragraphs with the Telugu beside them (About page, D-030): two columns on wide screens; on phones the
 * Telugu follows in a tinted panel. Without Telugu, just the English.
 */
export function BiText({ v, className = "" }: { v: Bi; className?: string }) {
  const en = v.en.trim(), te = v.te.trim();
  if (!en && !te) return null;
  const enBlock = en && <Paras text={en} className="space-y-4 text-[17px] leading-relaxed text-ink/80" />;
  if (!te) return <div className={className}>{enBlock}</div>;
  return (
    <div className={`grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-12 ${className}`} data-testid="site-bitext">
      {enBlock}
      <div lang="te" className="rounded-2xl bg-parchment p-5 lg:rounded-none lg:border-l lg:border-brass-200 lg:bg-transparent lg:py-0 lg:pl-10 lg:pr-0">
        <Paras text={te} className="space-y-4 font-[family-name:var(--font-telugu-serif)] text-[16px] leading-loose text-navy-900" />
      </div>
    </div>
  );
}

/** A heading in English with its Telugu underneath. */
export function BiHeading({ v, className = "" }: { v: Bi; className?: string }) {
  return (
    <div className={className}>
      <h2 className="font-[family-name:var(--font-serif-display)] text-3xl font-semibold leading-tight text-navy-950 sm:text-4xl">{v.en}</h2>
      {v.te.trim() && <p lang="te" className="mt-2 font-[family-name:var(--font-telugu-serif)] text-lg text-brass-700">{v.te}</p>}
    </div>
  );
}

/** Pairs the English and Telugu lines of a list (same order). */
export function pairLines(v: Bi): { en: string; te: string }[] {
  const en = v.en.split("\n").map((l) => l.trim()).filter(Boolean);
  const te = v.te.split("\n").map((l) => l.trim()).filter(Boolean);
  return en.map((line, i) => ({ en: line, te: te[i] ?? "" }));
}

/** A list with each English line followed by its Telugu line. */
export function BiLines({ v, className = "" }: { v: Bi; className?: string }) {
  return (
    <ul className={`space-y-4 ${className}`}>
      {pairLines(v).map((l, i) => (
        <li key={i} className="relative pl-6 before:absolute before:left-0 before:top-[0.65em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-brass-400">
          <span className="block text-[17px] leading-relaxed text-ink/85">{l.en}</span>
          {l.te && <span lang="te" className="mt-1 block font-[family-name:var(--font-telugu-serif)] text-[15px] leading-loose text-navy-700">{l.te}</span>}
        </li>
      ))}
    </ul>
  );
}
