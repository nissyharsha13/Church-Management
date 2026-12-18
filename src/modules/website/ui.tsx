import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, MapPin } from "lucide-react";
import { mapsLinks } from "./mapsLink";
import { DEFAULT_EMBLEM } from "@/lib/church/emblem";
import { fill, withDefaults, type Bi, type ChurchFacts, type SitePageKey } from "./content";
import { L } from "./labels";
import type { SiteData } from "./types";
import { AccountLink } from "./client";
import { Verse } from "./text";
import { SocialLinks } from "./social";
import { activeTheme, greeting, isLightColour, isTheme, type ActiveTheme, type ThemeId } from "@/lib/themes/themes";
import { Motif } from "@/lib/themes/icons";
export { BiHeading, BiLines, BiText, Lines, pairLines, Paras, Verse } from "./text";

/*
 * Website look (D-029): navy and ivory with one solid brass accent; Playfair Display headings; flat, solid
 * buttons (no gradients). Always light, whatever theme the team uses in the app.
 */
export const ui = {
  btnPrimary: "inline-flex h-12 items-center justify-center rounded-full bg-brass-400 px-7 text-[15px] font-semibold text-navy-950 transition-colors hover:bg-brass-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass-400",
  btnOnDark: "inline-flex h-12 items-center justify-center rounded-full border border-ivory/40 px-7 text-[15px] font-semibold text-ivory transition-colors hover:border-ivory hover:bg-ivory/10",
  btnOutline: "inline-flex h-12 items-center justify-center rounded-full border border-navy-300 px-7 text-[15px] font-semibold text-navy-900 transition-colors hover:border-navy-900 hover:bg-navy-50",
  card: "rounded-2xl border border-navy-100 bg-white shadow-[0_1px_2px_rgba(11,19,36,0.05)]",
  eyebrow: "text-xs font-semibold uppercase tracking-[0.2em] text-brass-600",
  h2: "font-[family-name:var(--font-serif-display)] text-3xl font-semibold leading-tight text-navy-950 sm:text-4xl",
  prose: "space-y-4 text-[17px] leading-relaxed text-ink/80",
  link: "font-semibold text-navy-900 underline decoration-brass-400 decoration-2 underline-offset-4 hover:decoration-navy-900",
  container: "mx-auto w-full max-w-6xl px-5 sm:px-8",
  narrow: "mx-auto w-full max-w-3xl px-5 sm:px-8",
};

/**
 * Where the church meets (D-031): the venue fetched from its Google Maps link in the Website tab (Visit), else
 * the address in Settings. Used for the address and the map pin everywhere on the website.
 */
export function venue(site: SiteData) {
  const v = withDefaults("visit", site.pages.visit);
  const num = (x: string) => (x.trim() && Number.isFinite(Number(x)) ? Number(x) : null);
  const lat = num(v.lat.en), lng = num(v.lng.en);
  const address = v.address.en.trim() || site.church.address;
  const name = v.placeName.en.trim();
  const query = [name, address].filter(Boolean).join(", ") || site.church.name;
  const links = mapsLinks({ lat, lng, query, link: v.mapsUrl.en, cid: v.cid.en, embed: v.mapEmbed.en });
  return { name, address, lat, lng, hasPin: lat !== null && lng !== null, ...links };
}

/** The church's main YouTube channel: the link in Website → Whole website, else the connected channel (D-033). */
export function channelUrl(site: SiteData): string {
  const link = withDefaults("site", site.pages.site).youtube?.en.trim() ?? "";
  const url = /^https?:\/\//i.test(link) ? link : /^@[\w.-]+$/.test(link) ? `https://www.youtube.com/${link}` : "";
  return url || site.church.youtube?.url || site.church.youtubeUrl;
}

export function facts(site: SiteData): ChurchFacts {
  const c = site.church;
  return { name: c.name, nameTe: c.nameTe, pastorName: c.pastorName, serviceTimes: c.serviceTimes, address: venue(site).address || venue(site).name };
}

/** A link that opens another website in a new tab, marked with ↗ (D-031). */
export function External({ href, className = "", children, testId }: { href: string; className?: string; children: ReactNode; testId?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className} data-testid={testId}>
      {children}<ArrowUpRight aria-hidden className="ml-1 inline h-4 w-4 shrink-0" /><span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/** A page's texts (saved or starting text) with the church's details filled in. */
export function pageText(site: SiteData, key: SitePageKey): { text: (field: string) => string; bi: (field: string) => Bi } {
  const content = withDefaults(key, site.pages[key]);
  const f = facts(site);
  const bi = (field: string): Bi => {
    const v = content[field] ?? { en: "", te: "" };
    return { en: fill(v.en, f), te: fill(v.te, f, "te") };
  };
  return { text: (field) => bi(field).en, bi };
}

/** The church emblem in solid brass (or the uploaded logo as it is). */
export function SiteLogo({ site, className = "h-10 w-10", tone = "brass" }: { site: SiteData; className?: string; tone?: "brass" | "light" }) {
  const src = site.church.logo || DEFAULT_EMBLEM;
  if (!site.church.logoGold) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={`${className} object-contain`} />;
  }
  const mask = `url("${src}") center / contain no-repeat`;
  return <div aria-hidden className={`${className} ${tone === "light" ? "bg-brass-300" : "bg-brass-500"}`} style={{ WebkitMask: mask, mask }} />;
}

export const NAV: { href: string; label: string }[] = [
  { href: "/about", label: L.about },
  { href: "/sermons", label: L.sermons },
  { href: "/live", label: L.live },
  { href: "/notices", label: L.notices },
  { href: "/visit", label: L.visit },
  { href: "/give", label: L.give },
  { href: "/prayer", label: L.prayer },
];

/** The website's theme today (D-034): a fixed theme, else the festival or season, else the everyday look. */
export function siteTheme(site: SiteData, force?: string): ActiveTheme {
  const settings = site.church.theme ?? {};
  if (isTheme(force)) return activeTheme({ ...settings, together: true, website: { base: "classic", festivals: true, pin: force as ThemeId, pinUntil: "" } }, "website", site.today ?? "");
  return activeTheme(settings, "website", site.today ?? "");
}

/** The colours a theme sets on the website wrapper; the classic look sets none (globals.css). */
export function themeAttrs(t: ActiveTheme): { "data-site-theme"?: string; style?: Record<string, string> } {
  if (t.theme.id === "classic") return {};
  const { primary, accent, mark } = t.theme.site;
  return { "data-site-theme": t.theme.id, style: { "--tp": primary, "--ta": accent, "--tm": mark } };
}

/** The festival greeting above the header (D-034), English and Telugu. */
export function GreetingStrip({ site, t }: { site: SiteData; t: ActiveTheme }) {
  if (!t.occasion || (site.church.theme?.greeting === false)) return null;
  const g = greeting(t.occasion);
  return (
    <div className="site-greeting" data-tone={isLightColour(t.theme.site.mark) ? "light" : "dark"} data-testid="site-greeting" data-occasion={t.occasion.id}>
      <div className={`${ui.container} flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 py-2 text-center text-sm`}>
        {t.theme.icon && <Motif id={t.theme.icon} className="site-greeting-icon h-4 w-4 shrink-0" />}
        <span className="font-semibold">{g.en}</span>
        <span lang="te" className="opacity-90">{g.te}</span>
      </div>
    </div>
  );
}

export function SiteHeader({ site }: { site: SiteData }) {
  return (
    <header className="sticky top-0 z-30 border-b border-navy-100 bg-white/95 backdrop-blur" data-testid="site-header">
      {site.preview && <div className="bg-brass-100 px-4 py-1.5 text-center text-xs font-medium text-navy-900">{L.preview}</div>}
      <div className={`${ui.container} flex items-center gap-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]`}>
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={site.church.name}>
          <SiteLogo site={site} className="h-10 w-10 shrink-0" />
          <span className="hidden min-w-0 flex-col leading-tight min-[400px]:flex">
            <span className="truncate font-[family-name:var(--font-serif-display)] text-xl font-semibold text-navy-950">{site.church.name}</span>
            {site.church.nameTe && <span lang="te" className="truncate text-xs text-brass-700">{site.church.nameTe}</span>}
          </span>
        </Link>
        <nav className="ml-auto hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="rounded-full px-3 py-2 text-[15px] font-medium text-navy-800 transition-colors hover:bg-navy-50 hover:text-navy-950">{n.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-3">
          <AccountLink signIn={L.signIn} openApp={L.openApp} />
          {/* Phones and tablets: the pages in a drop-down (no script needed). */}
          <details className="relative lg:hidden">
            <summary className="flex h-10 cursor-pointer list-none items-center rounded-full border border-navy-200 px-4 text-sm font-semibold text-navy-900" data-testid="site-menu">{L.menu}</summary>
            <nav className="absolute right-0 mt-2 w-60 rounded-2xl border border-navy-100 bg-white p-2 shadow-xl" aria-label="Main">
              <Link href="/" className="block rounded-xl px-4 py-3 text-[15px] text-navy-900 hover:bg-navy-50">{L.home}</Link>
              {NAV.map((n) => <Link key={n.href} href={n.href} className="block rounded-xl px-4 py-3 text-[15px] text-navy-900 hover:bg-navy-50">{n.label}</Link>)}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ site }: { site: SiteData }) {
  const t = pageText(site, "site");
  const c = site.church;
  const place = venue(site);
  return (
    <footer className="bg-navy-950 text-navy-100">
      <div className={`${ui.container} py-14`}>
        <div className="mx-auto max-w-2xl"><Verse verse={t.bi("footerVerse")} reference={t.bi("footerVerseRef")} tone="dark" size="sm" /></div>
        <div className="mt-12 grid grid-cols-1 gap-10 border-t border-navy-800 pt-10 sm:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <SiteLogo site={site} className="h-10 w-10" tone="light" />
              <span className="font-[family-name:var(--font-serif-display)] text-xl font-semibold text-ivory">{c.name}</span>
            </div>
            {c.nameTe && <p lang="te" className="text-sm text-brass-300">{c.nameTe}</p>}
            <SocialLinks site={site} className="pt-3" />
          </div>
          <div className="space-y-3 text-sm">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-brass-300">{L.joinUs}</h2>
            {c.serviceTimes && <p className="text-ivory">{c.serviceTimes}</p>}
            {(place.address || place.name) && (
              <a href={place.open} target="_blank" rel="noopener noreferrer" className="flex gap-2 leading-relaxed hover:text-ivory" data-testid="site-footer-address">
                <MapPin aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brass-300" />
                <span>{place.name && <span className="block text-ivory">{place.name}</span>}{place.address || L.openMap}<ArrowUpRight aria-hidden className="ml-1 inline h-3.5 w-3.5" /><span className="sr-only"> (opens Google Maps in a new tab)</span></span>
              </a>
            )}
            {c.pastorName && <p>{L.pastor}: {c.pastorName}</p>}
          </div>
          <nav className="grid grid-cols-2 content-start gap-x-6 gap-y-2 text-sm" aria-label="Footer">
            {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-ivory">{n.label}</Link>)}
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-navy-800 pt-6 pb-[env(safe-area-inset-bottom)] text-xs text-navy-300">
          <span>© {c.name}</span>
          <Link href="/privacy" className="hover:text-ivory">{L.privacy}</Link>
          <Link href="/terms" className="hover:text-ivory">{L.terms}</Link>
        </div>
      </div>
    </footer>
  );
}

/** The navy band at the top of each inner page. */
export function PageHero({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section className="site-glow">
      <div className={`${ui.narrow} py-14 text-center sm:py-20`}>
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass-300">{eyebrow}</p>}
        <h1 className="mt-3 font-[family-name:var(--font-serif-display)] text-4xl font-semibold leading-tight text-ivory sm:text-5xl" data-testid="site-title">{title}</h1>
        <div className="mx-auto mt-4 h-px w-16 bg-brass-400" />
        {children && <div className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-navy-200">{children}</div>}
      </div>
    </section>
  );
}
