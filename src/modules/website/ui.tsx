import Link from "next/link";
import type { ReactNode } from "react";
import { DEFAULT_EMBLEM } from "@/lib/church/emblem";
import { fill, withDefaults, type Bi, type ChurchFacts, type SitePageKey } from "./content";
import { L } from "./labels";
import type { SiteData } from "./types";
import { AccountLink, LangToggle } from "./client";
import { Paras, T } from "./text";
export { Lines, Paras, T } from "./text";

export function facts(site: SiteData): ChurchFacts {
  const c = site.church;
  return { name: c.name, nameTe: c.nameTe, pastorName: c.pastorName, serviceTimes: c.serviceTimes, address: c.address };
}

/** A page's texts (saved or starting text) with the church's details filled in. */
export function pageText(site: SiteData, key: SitePageKey): (field: string) => Bi {
  const content = withDefaults(key, site.pages[key]);
  const f = facts(site);
  return (field) => {
    const v = content[field] ?? { en: "", te: "" };
    return { en: fill(v.en, f, "en"), te: fill(v.te, f, "te") };
  };
}

export const churchName = (site: SiteData): Bi => ({ en: site.church.name, te: site.church.nameTe || site.church.name });

export function SiteLogo({ site, className = "h-10 w-10" }: { site: SiteData; className?: string }) {
  const src = site.church.logo || DEFAULT_EMBLEM;
  if (!site.church.logoGold) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`${className} object-contain`} />;
  }
  const mask = `url("${src}") center / contain no-repeat`;
  return <div aria-hidden className={className} style={{ WebkitMask: mask, mask, backgroundImage: "var(--gold-gloss-deep)", backgroundSize: "220% 220%" }} />;
}

export const NAV: { href: string; label: Bi }[] = [
  { href: "/about", label: L.about },
  { href: "/sermons", label: L.sermons },
  { href: "/live", label: L.live },
  { href: "/notices", label: L.notices },
  { href: "/visit", label: L.visit },
  { href: "/give", label: L.give },
  { href: "/prayer", label: L.prayer },
];

export function SiteHeader({ site }: { site: SiteData }) {
  const name = churchName(site);
  return (
    <header className="sticky top-0 z-30 border-b border-gold-200 bg-white/95 backdrop-blur dark:bg-stone-950/95" data-testid="site-header">
      {site.preview && <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-900"><T v={L.preview} /></div>}
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))]">
        <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label={site.church.name}>
          <SiteLogo site={site} className="h-10 w-10 shrink-0" />
          <span className="hidden min-w-0 truncate font-[family-name:var(--font-display)] text-lg min-[440px]:block font-semibold uppercase tracking-[0.08em] text-gold-gloss-deep"><T v={name} /></span>
        </Link>
        <nav className="ml-auto hidden items-center gap-0.5 lg:flex" aria-label="Main">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-stone-700 hover:bg-gold-50 hover:text-gold-800 dark:text-stone-200 dark:hover:bg-stone-800"><T v={n.label} /></Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 lg:ml-2">
          <LangToggle />
          <AccountLink signIn={L.signIn} openApp={L.openApp} />
          {/* Phones and tablets: the pages in a drop-down (no script needed). */}
          <details className="group relative lg:hidden">
            <summary className="flex h-10 cursor-pointer list-none items-center rounded-lg border border-stone-300 px-3 text-sm font-medium dark:border-stone-700" data-testid="site-menu"><T v={L.menu} /></summary>
            <nav className="absolute right-0 mt-2 w-56 rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg dark:border-stone-700 dark:bg-stone-900" aria-label="Main">
              <Link href="/" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-gold-50 dark:hover:bg-stone-800"><T v={L.home} /></Link>
              {NAV.map((n) => <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2.5 text-sm hover:bg-gold-50 dark:hover:bg-stone-800"><T v={n.label} /></Link>)}
            </nav>
          </details>
        </div>
      </div>
      <div className="h-px bg-[linear-gradient(90deg,transparent,#d4a52c,transparent)]" />
    </header>
  );
}

export function SiteFooter({ site }: { site: SiteData }) {
  const t = pageText(site, "site");
  const c = site.church;
  return (
    <footer className="mt-16 border-t border-gold-200 bg-stone-50 dark:bg-stone-900">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:grid-cols-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <SiteLogo site={site} className="h-9 w-9" />
            <span className="font-[family-name:var(--font-display)] font-semibold uppercase tracking-[0.08em] text-gold-gloss-deep"><T v={churchName(site)} /></span>
          </div>
          <Paras v={t("footer")} className="text-sm text-stone-600 dark:text-stone-400" />
        </div>
        <div className="space-y-1 text-sm text-stone-700 dark:text-stone-300">
          {c.serviceTimes && <p><span className="font-semibold"><T v={L.serviceTimes} />:</span> {c.serviceTimes}</p>}
          {c.address && <p><span className="font-semibold"><T v={L.address} />:</span> {c.address}</p>}
          {c.pastorName && <p><span className="font-semibold"><T v={L.pastor} />:</span> {c.pastorName}</p>}
        </div>
        <nav className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm" aria-label="Footer">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="text-stone-700 hover:text-gold-700 dark:text-stone-300"><T v={n.label} /></Link>)}
          {c.youtubeUrl && <a href={c.youtubeUrl} className="text-stone-700 hover:text-gold-700 dark:text-stone-300" rel="noopener">YouTube</a>}
          <Link href="/privacy" className="text-stone-500 hover:text-gold-700"><T v={L.privacy} /></Link>
          <Link href="/terms" className="text-stone-500 hover:text-gold-700"><T v={L.terms} /></Link>
        </nav>
      </div>
    </footer>
  );
}

export function PageHero({ title, children }: { title: Bi; children?: ReactNode }) {
  return (
    <section className="border-b border-gold-100 bg-[radial-gradient(ellipse_at_top,#fdf6dc,transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,#2a2110,transparent_70%)]">
      <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:py-14">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-semibold text-stone-900 sm:text-4xl dark:text-stone-50"><T v={title} /></h1>
        {children && <div className="mx-auto mt-4 max-w-2xl text-lg text-stone-600 dark:text-stone-300">{children}</div>}
      </div>
    </section>
  );
}

export const container = "mx-auto max-w-4xl px-4";
