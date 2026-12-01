import type { Bi } from "./content";

/*
 * Every text is rendered in both languages; `html[data-site-lang]` (set before the first paint by
 * SITE_LANG_BOOT) hides one of them. That keeps each page a single cached file for all visitors and lets
 * Google index both languages.
 */

/** Falls back to English when the Telugu text is missing. */
function split(v: Bi): { en: string; te: string; both: boolean } {
  const te = v.te.trim();
  return { en: v.en, te, both: !!te && te !== v.en.trim() };
}

/** Inline text in the visitor's language. */
export function T({ v }: { v: Bi }) {
  const s = split(v);
  if (!s.both) return <>{s.en || s.te}</>;
  return <><span className="site-en">{s.en}</span><span className="site-te" lang="te">{s.te}</span></>;
}

const paras = (text: string, className?: string) =>
  text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p, i) => (
    <p key={i} className={className}>{p.split("\n").flatMap((line, j) => (j ? [<br key={j} />, line] : [line]))}</p>
  ));

/** Paragraphs (a blank line starts a new one). */
export function Paras({ v, className = "", pClass = "" }: { v: Bi; className?: string; pClass?: string }) {
  const s = split(v);
  if (!s.both) return <div className={className}>{paras(s.en || s.te, pClass)}</div>;
  return (
    <>
      <div className={`site-en ${className}`}>{paras(s.en, pClass)}</div>
      <div className={`site-te ${className}`} lang="te">{paras(s.te, pClass)}</div>
    </>
  );
}

/** One item per line. */
export function Lines({ v, className = "" }: { v: Bi; className?: string }) {
  const list = (text: string) => text.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) => <li key={i}>{l}</li>);
  const s = split(v);
  if (!s.both) return <ul className={className}>{list(s.en || s.te)}</ul>;
  return <><ul className={`site-en ${className}`}>{list(s.en)}</ul><ul className={`site-te ${className}`} lang="te">{list(s.te)}</ul></>;
}

