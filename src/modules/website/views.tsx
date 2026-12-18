import Link from "next/link";
import type { ReactNode } from "react";
import QRCode from "qrcode";
import { ArrowRight, ArrowUpRight, CalendarDays, Clock, Video, Mail, MapPin, MessageCircle, Phone, PlayCircle, UserRound } from "lucide-react";
import { formatReference } from "@/lib/bible/reference";
import { upiUrl } from "@/lib/payment";
import { PrayerForm } from "./client";
import { PAGES } from "./content";
import { formatDate, L, noticeDates, youTubeId } from "./labels";
import type { SiteData, SiteNotice, SiteSermon } from "./types";
import { BiHeading, BiLines, BiText, External, PageHero, pageText, pairLines, Paras, GreetingStrip, SiteFooter, SiteHeader, SiteLogo, siteTheme, themeAttrs, ui, venue, Verse } from "./ui";
import { Motif } from "@/lib/themes/icons";
import { FeaturedVideo, ShortsSection } from "./videoViews";
import type { SiteVideos } from "./youtube";

/** What every website page receives: the site, and for the video pages what YouTube has (D-033). */
export interface ViewProps { site: SiteData; yt?: SiteVideos | null; /** A theme to preview (D-034) */ theme?: string }

/** Header, page and footer. The website is always light (D-029). */
export function SiteShell({ site, theme, children }: { site: SiteData; theme?: string; children: ReactNode }) {
  const t = siteTheme(site, theme);
  return (
    <div data-site {...themeAttrs(t)} className="flex min-h-screen flex-col bg-white font-sans text-ink antialiased" data-testid="site" data-theme-id={t.theme.id}>
      <GreetingStrip site={site} t={t} />
      <SiteHeader site={site} />
      <main className="flex-1">{children}</main>
      <SiteFooter site={site} />
    </div>
  );
}

export function SiteUnavailable() {
  return <div data-site className="flex min-h-screen items-center justify-center bg-ivory p-8 text-center text-navy-700"><p>{L.unavailable}</p></div>;
}

const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export function SectionHead({ eyebrow, title, more }: { eyebrow?: string; title: string; more?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className={ui.eyebrow}>{eyebrow}</p>}
        <h2 className={`${ui.h2} mt-2`}>{title}</h2>
      </div>
      {more && <Link href={more.href} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-navy-900 hover:text-brass-600">{more.label}<ArrowRight className="h-4 w-4" /></Link>}
    </div>
  );
}

// ---------- Home ----------

export function HomeView({ site, yt, theme }: ViewProps) {
  const t = pageText(site, "home");
  const motif = siteTheme(site, theme).theme.icon;
  const c = site.church;
  const hero = t.text("heroImage").trim();
  const shorts = yt?.shorts ?? [];
  const latest = yt?.featured ?? null;
  const place = venue(site);
  return (
    <>
      <section className="site-glow relative isolate overflow-hidden">
        {hero && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hero} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" data-testid="site-hero-image" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy-950/70 to-navy-900/60" />
          </>
        )}
        {/* Festival art (D-034): large and faint behind the welcome */}
        {motif && (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" data-testid="site-motif">
            <Motif id={motif} strokeWidth={0.5} className="motif-float absolute -right-16 -top-10 h-[26rem] w-[26rem] text-brass-200/20 sm:-right-8 sm:text-brass-200/35" />
            <Motif id={motif} strokeWidth={0.5} className="motif-float-slow absolute -bottom-24 -left-20 h-[20rem] w-[20rem] text-brass-200/14 sm:text-brass-200/22" />
          </div>
        )}
        <div className={`${ui.narrow} py-20 text-center sm:py-28`}>
          <SiteLogo site={site} tone="light" className="mx-auto h-16 w-16 sm:h-20 sm:w-20" />
          {c.nameTe && <p lang="te" className="mt-6 text-base text-brass-300">{c.nameTe}</p>}
          <h1 className="mt-3 font-[family-name:var(--font-serif-display)] text-4xl font-semibold leading-[1.15] text-ivory sm:text-6xl" data-testid="site-hero">{t.text("heroTitle")}</h1>
          <Paras text={t.text("heroText")} className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-navy-100 sm:text-xl" />
          <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link href="/visit" className={ui.btnPrimary}>{L.planVisit}</Link>
            <Link href="/live" className={ui.btnOnDark}><PlayCircle className="mr-2 h-5 w-5" />{L.watchLive}</Link>
          </div>
        </div>
      </section>

      {(c.serviceTimes || place.address || place.name || c.pastorName) && (
        <section className="border-b border-navy-100 bg-white">
          <div className={`${ui.container} grid grid-cols-1 divide-y divide-navy-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0`}>
            {c.serviceTimes && <Fact icon={<Clock className="h-5 w-5" />} label={L.serviceTimes} value={c.serviceTimes} />}
            {(place.address || place.name) && <Fact icon={<MapPin className="h-5 w-5" />} label={L.address} sub={place.address ? place.name || undefined : undefined} value={place.address || place.name} href={place.open} external />}
            {c.pastorName && <Fact icon={<UserRound className="h-5 w-5" />} label={L.pastor} value={c.pastorName} href="/about" />}
          </div>
        </section>
      )}

      <section className={`${ui.container} grid grid-cols-1 gap-10 py-20 lg:grid-cols-[2fr_3fr] lg:gap-16`}>
        <div>
          <p className={ui.eyebrow}>{L.joinUs}</p>
          <h2 className={`${ui.h2} mt-2`}>{t.text("welcomeTitle")}</h2>
        </div>
        <div>
          <Paras text={t.text("welcomeText")} className={ui.prose} />
          <Link href="/about" className={`${ui.link} mt-6 inline-block`}>{PAGES.about.title}</Link>
        </div>
      </section>

      {(t.bi("verse").te || t.bi("verse").en) && (
        <section className="bg-parchment">
          <div className={`${ui.narrow} py-20`}><Verse verse={t.bi("verse")} reference={t.bi("verseRef")} /></div>
        </section>
      )}

      {latest ? (
        <section className={`${ui.container} py-20`}>
          <SectionHead eyebrow={L.sermons} title={latest.kind === "live" ? L.liveNow : yt?.featuredPinned ? L.featured : latest.kind === "upcoming" ? L.nextLive : L.latestSermon} more={{ href: "/sermons", label: L.allSermons }} />
          <FeaturedVideo site={site} v={latest} />
        </section>
      ) : site.sermons.length > 0 && (
        <section className={`${ui.container} py-20`}>
          <SectionHead eyebrow={L.sermons} title={L.latestSermons} more={{ href: "/sermons", label: L.allSermons }} />
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{site.sermons.slice(0, 3).map((s) => <SermonCard key={s.id} s={s} />)}</div>
        </section>
      )}

      {shorts.length > 0 && <ShortsSection site={site} shorts={shorts} />}

      {site.notices.length > 0 && (
        <section className="bg-ivory">
          <div className={`${ui.container} py-20`}>
            <SectionHead eyebrow={L.notices} title={L.upcoming} more={{ href: "/notices", label: L.allNotices }} />
            <div className="mx-auto mt-10 max-w-5xl space-y-6">{site.notices.slice(0, 3).map((n) => <NoticeCard key={n.id} n={n} />)}</div>
          </div>
        </section>
      )}

      <section className="site-glow">
        <div className={`${ui.narrow} py-16 text-center`}>
          <h2 className="font-[family-name:var(--font-serif-display)] text-3xl font-semibold text-ivory sm:text-4xl">{L.visitUs}</h2>
          {c.serviceTimes && <p className="mt-3 text-lg text-navy-200">{c.serviceTimes}</p>}
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link href="/visit" className={ui.btnPrimary}>{L.planVisit}</Link>
            <Link href="/prayer" className={ui.btnOnDark}>{PAGES.prayer.title}</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Fact({ icon, label, value, sub, href, external }: { icon: ReactNode; label: string; value: string; sub?: string; href?: string; external?: boolean }) {
  const body = (
    <div className="flex gap-4 px-1 py-7 sm:px-8">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brass-50 text-brass-600">{icon}</span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-navy-500">{label}</span>
        {sub && <span className="mt-1 block text-[15px] font-semibold text-navy-950">{sub}</span>}
        <span className={`${sub ? "" : "mt-1 "}block text-[15px] font-medium leading-relaxed text-navy-950`}>
          {value}
          {external && <><ArrowUpRight aria-hidden className="ml-1 inline h-4 w-4 text-brass-600" /><span className="sr-only"> (opens Google Maps in a new tab)</span></>}
        </span>
      </span>
    </div>
  );
  if (!href) return body;
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" className="block transition-colors hover:bg-navy-50/60" data-testid="site-address-link">{body}</a>
    : <Link href={href} className="block transition-colors hover:bg-navy-50/60">{body}</Link>;
}

// ---------- About ----------

/** "Title: description" → its two parts (a line without a colon is all title). */
function splitPillar(line: string): { title: string; text: string } {
  const i = line.indexOf(":");
  const text = i > 0 ? line.slice(i + 1).trim() : "";
  return { title: (i > 0 ? line.slice(0, i) : line).trim(), text: text.charAt(0).toUpperCase() + text.slice(1) };
}

export function AboutView({ site }: { site: SiteData }) {
  const t = pageText(site, "about");
  const photo = t.text("photo").trim();
  const pastorPhoto = t.text("pastorPhoto").trim();
  const has = (k: string) => !!(t.bi(k).en.trim() || t.bi(k).te.trim());
  const intro = t.bi("intro");
  const section = "border-t border-navy-100 py-16 first:border-t-0 sm:py-20";
  return (
    <>
      <PageHero eyebrow={site.church.name} title={PAGES.about.title}>
        <p>{intro.en}</p>
        {intro.te && <p lang="te" className="mt-4 font-[family-name:var(--font-telugu-serif)] text-base leading-loose text-navy-300">{intro.te}</p>}
      </PageHero>
      {photo && (
        <div className={`${ui.container} -mt-px pt-12`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt={site.church.name} className="aspect-[21/9] w-full rounded-2xl object-cover shadow-lg" data-testid="site-about-photo" />
        </div>
      )}
      <div className={`${ui.container} max-w-5xl`}>
        {has("purpose") && (
          <section className={section}>
            <BiHeading v={t.bi("purposeTitle")} />
            <BiText v={t.bi("purpose")} className="mt-8" />
          </section>
        )}
        {has("word") && (
          <section className={section}>
            <BiHeading v={t.bi("wordTitle")} />
            <BiText v={t.bi("word")} className="mt-8" />
            <div className="mt-12 rounded-2xl bg-parchment px-6 py-10"><Verse verse={t.bi("wordVerse")} reference={t.bi("wordVerseRef")} /></div>
          </section>
        )}
        {has("acts") && (
          <section className={section}>
            <BiHeading v={t.bi("actsTitle")} />
            <BiText v={t.bi("acts")} className="mt-8" />
            <div className="mt-12 rounded-2xl bg-navy-950 px-6 py-10"><Verse verse={t.bi("actsVerse")} reference={t.bi("actsVerseRef")} tone="dark" /></div>
          </section>
        )}
        {has("pillars") && (
          <section className={section}>
            <BiHeading v={t.bi("pillarsTitle")} />
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" data-testid="site-pillars">
              {pairLines(t.bi("pillars")).map((l, i) => {
                const en = splitPillar(l.en), te = splitPillar(l.te);
                return (
                  <div key={i} className={`${ui.card} p-6`}>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brass-50 text-sm font-semibold text-brass-700">{i + 1}</span>
                    <h3 className="mt-4 font-[family-name:var(--font-serif-display)] text-xl font-semibold text-navy-950">{en.title}</h3>
                    {te.title && <p lang="te" className="font-[family-name:var(--font-telugu-serif)] text-[15px] text-brass-700">{te.title}</p>}
                    {en.text && <p className="mt-3 text-[15px] leading-relaxed text-ink/80">{en.text}</p>}
                    {te.text && <p lang="te" className="mt-2 font-[family-name:var(--font-telugu-serif)] text-sm leading-loose text-navy-700">{te.text}</p>}
                  </div>
                );
              })}
            </div>
          </section>
        )}
        {has("story") && (
          <section className={section}>
            <BiHeading v={{ en: L.ourStory, te: "మా కథ" }} />
            <BiText v={t.bi("story")} className="mt-8" />
          </section>
        )}
        {has("beliefs") && (
          <section className={section}>
            <BiHeading v={{ en: L.beliefs, te: "మేము నమ్మేది" }} />
            <BiLines v={t.bi("beliefs")} className="mt-8 grid grid-cols-1 gap-x-12 lg:grid-cols-2 lg:space-y-0 lg:gap-y-5" />
          </section>
        )}
        {(site.church.pastorName || has("pastorText") || pastorPhoto) && (
          <section className={section}>
            <div className={`${ui.card} grid grid-cols-1 gap-8 p-8 sm:p-10 ${pastorPhoto ? "md:grid-cols-[220px_1fr]" : ""}`}>
              {pastorPhoto && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pastorPhoto} alt={site.church.pastorName} className="aspect-square w-full max-w-[220px] rounded-2xl object-cover" data-testid="site-pastor-photo" />
              )}
              <div>
                <p className={ui.eyebrow}>{t.bi("pastorTitle").en}{t.bi("pastorTitle").te && <span lang="te" className="ml-2 normal-case tracking-normal">· {t.bi("pastorTitle").te}</span>}</p>
                {site.church.pastorName && <h2 className="mt-2 font-[family-name:var(--font-serif-display)] text-3xl font-semibold text-navy-950">{site.church.pastorName}</h2>}
                <BiText v={t.bi("pastorText")} className="mt-6" />
              </div>
            </div>
          </section>
        )}
      </div>
    </>
  );
}

// ---------- Visit ----------

export function VisitView({ site }: { site: SiteData }) {
  const t = pageText(site, "visit");
  const c = site.church;
  const phone = t.text("phone").trim();
  const whatsapp = t.text("whatsapp").replace(/\D/g, "");
  const email = t.text("email").trim();
  const directions = t.text("directions").trim();
  const place = venue(site);
  return (
    <>
      <PageHero eyebrow={L.joinUs} title={PAGES.visit.title}><Paras text={t.text("intro")} /></PageHero>
      <div className={`${ui.container} grid grid-cols-1 gap-12 py-20 lg:grid-cols-2`}>
        <div className="space-y-12">
          <section>
            <h2 className={ui.h2}>{L.whatToExpect}</h2>
            <Paras text={t.text("expect")} className={`mt-6 ${ui.prose}`} />
          </section>
          {directions && (
            <section>
              <h2 className={ui.h2}>{L.directions}</h2>
              <Paras text={directions} className={`mt-6 ${ui.prose}`} />
            </section>
          )}
          {(phone || whatsapp || email) && (
            <section>
              <h2 className={ui.h2}>{L.contact}</h2>
              <div className="mt-6 flex flex-wrap gap-3">
                {phone && <a className={ui.btnOutline} href={`tel:${phone.replace(/[^\d+]/g, "")}`}><Phone className="mr-2 h-4 w-4" />{phone}</a>}
                {whatsapp && <External className={ui.btnOutline} href={`https://wa.me/${whatsapp}`}><MessageCircle className="mr-2 h-4 w-4" />{L.whatsapp}</External>}
                {email && <a className={ui.btnOutline} href={`mailto:${email}`}><Mail className="mr-2 h-4 w-4" />{email}</a>}
              </div>
            </section>
          )}
        </div>
        <div className="space-y-5">
          {t.text("photo").trim() && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.text("photo").trim()} alt={place.name || place.address || c.name} className="aspect-[4/3] w-full rounded-2xl object-cover" data-testid="site-visit-photo" />
          )}
          <div className={`${ui.card} divide-y divide-navy-100`}>
            {c.serviceTimes && <Fact icon={<Clock className="h-5 w-5" />} label={L.serviceTimes} value={c.serviceTimes} />}
            {(place.address || place.name) && <Fact icon={<MapPin className="h-5 w-5" />} label={L.address} sub={place.address ? place.name || undefined : undefined} value={place.address || place.name} href={place.open} external />}
          </div>
          {(place.address || place.name || place.hasPin) && (
            <>
              <iframe title={`Map: ${place.name || place.address}`} className="aspect-[4/3] w-full rounded-2xl border border-navy-100 bg-parchment" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                src={place.embed} data-testid="site-map" />
              <div className="flex flex-wrap gap-3">
                <External className={ui.btnPrimary} href={place.directions} testId="site-directions">{L.getDirections}</External>
                <External className={ui.btnOutline} href={place.open} testId="site-open-map">{L.openMap}</External>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

// ---------- Give ----------

export async function GiveView({ site }: { site: SiteData }) {
  const t = pageText(site, "give");
  const p = site.church.payment;
  const upi = p?.upiId ? upiUrl({ upiId: p.upiId, payeeName: p.payeeName }) : "";
  // Made on the server by the qrcode library from the church's own UPI ID.
  const qr = upi && p?.showQr ? await QRCode.toString(upi, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0b1324", light: "#ffffff" } }) : "";
  const bank = p?.accountNumber;
  const nothing = !qr && !(p?.showUpiId && p.upiId) && !p?.mobile && !bank;
  const row = (label: string, value?: string, strong = false) => value ? (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3"><dt className="text-navy-500">{label}</dt><dd className={strong ? "font-semibold tracking-wide text-navy-950" : "text-navy-950"}>{value}</dd></div>
  ) : null;
  return (
    <>
      <PageHero eyebrow={p?.messageEn || undefined} title={PAGES.give.title}><Paras text={t.text("intro")} /></PageHero>
      <div className={`${ui.container} py-20`}>
        <h2 className={`${ui.h2} text-center`}>{L.waysToGive}</h2>
        {nothing && <p className="mt-6 text-center text-navy-600">{L.noPayment}</p>}
        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 items-start gap-6 md:grid-cols-2">
          {(qr || (p?.showUpiId && p.upiId)) && (
            <div className={`${ui.card} p-8 text-center`} data-testid="give-upi">
              <p className={ui.eyebrow}>UPI</p>
              {qr && (
                <>
                  <div className="mx-auto mt-5 w-52 rounded-xl border border-navy-100 bg-white p-3" dangerouslySetInnerHTML={{ __html: qr }} />
                  <p className="mt-3 text-sm text-navy-500">{L.scanToPay}</p>
                </>
              )}
              {p?.showUpiId && p.upiId && <p className="mt-4 text-lg"><span className="text-navy-500">{L.upiId}: </span><span className="font-semibold text-navy-950">{p.upiId}</span></p>}
              {upi && <a href={upi} className={`${ui.btnPrimary} mt-6 w-full sm:hidden`}>{L.payOnPhone}</a>}
            </div>
          )}
          {(p?.mobile || bank) && (
            <div className={`${ui.card} p-8`}>
              {p?.mobile && (<><p className={ui.eyebrow}>{L.mobile}</p><p className="mt-2 text-xl font-semibold tracking-wide text-navy-950">{p.mobile}</p></>)}
              {bank && (
                <div className={p?.mobile ? "mt-8" : ""}>
                  <p className={ui.eyebrow}>{L.bank}</p>
                  <dl className="mt-2 divide-y divide-navy-100 text-[15px]">
                    {row(L.accountName, p?.accountName)}
                    {row(L.accountNumber, p?.accountNumber, true)}
                    {row(L.ifsc, p?.ifsc, true)}
                    {row(L.bankName, p?.bankName)}
                  </dl>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {(t.bi("verse").te || t.bi("verse").en) && (
        <section className="bg-parchment"><div className={`${ui.narrow} py-16`}><Verse verse={t.bi("verse")} reference={t.bi("verseRef")} /></div></section>
      )}
    </>
  );
}

// ---------- Prayer ----------

export function PrayerView({ site }: { site: SiteData }) {
  const t = pageText(site, "prayer");
  return (
    <>
      <PageHero eyebrow={L.prayer} title={PAGES.prayer.title}><Paras text={t.text("intro")} /></PageHero>
      <div className="bg-ivory">
        <div className={`${ui.narrow} py-16`}><div className={`${ui.card} p-6 sm:p-10`}><PrayerForm thanks={t.text("thanks")} /></div></div>
      </div>
    </>
  );
}

// ---------- Sermons ----------

export function SermonCard({ s }: { s: SiteSermon }) {
  const id = youTubeId(s.youtube);
  const date = formatDate(s.date);
  return (
    <Link href={`/sermons/${encodeURIComponent(s.id)}`} className={`${ui.card} group flex flex-col overflow-hidden transition-shadow hover:shadow-lg`} data-testid="site-sermon">
      {id ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb(id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
      ) : (
        <div className="flex aspect-video w-full items-center justify-center bg-navy-900 px-6">
          <span className="text-center font-[family-name:var(--font-serif-display)] text-xl text-ivory">{s.title}</span>
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-600">{date}</p>
        <h3 className="mt-2 font-[family-name:var(--font-serif-display)] text-xl font-semibold leading-snug text-navy-950 group-hover:text-navy-700">{s.title}</h3>
        {s.speaker && <p className="mt-auto pt-4 text-sm text-navy-500">{s.speaker}</p>}
      </div>
    </Link>
  );
}

export function SermonView({ site, id }: { site: SiteData; id: string }) {
  const s = site.sermons.find((x) => x.id === id);
  if (!s) return null;
  const vid = youTubeId(s.youtube);
  const date = formatDate(s.date);
  const refs = s.verses.filter(Boolean);
  return (
    <article>
      <section className="site-glow">
        <div className={`${ui.narrow} py-14 sm:py-16`}>
          <Link href="/sermons" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brass-300 hover:text-brass-200"><ArrowRight className="h-4 w-4 rotate-180" />{L.backToSermons}</Link>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.18em] text-brass-300">{[date, s.serviceName].filter(Boolean).join(" · ")}</p>
          <h1 className="mt-3 font-[family-name:var(--font-serif-display)] text-4xl font-semibold leading-tight text-ivory sm:text-5xl" data-testid="site-sermon-title">{s.title}</h1>
          {s.speaker && <p className="mt-4 text-lg text-navy-200">{s.speaker}</p>}
        </div>
      </section>
      <div className={`${ui.narrow} py-14`}>
        {vid ? (
          <iframe className="aspect-video w-full rounded-2xl shadow-lg" src={`https://www.youtube-nocookie.com/embed/${vid}`} title={s.title} loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
        ) : <p className={`${ui.card} p-6 text-navy-600`}>{L.noRecording}</p>}
        {s.gist && <Paras text={s.gist} className={`mt-10 ${ui.prose}`} />}
        {refs.length > 0 && (
          <section className="mt-10">
            <p className={ui.eyebrow}>{L.scripture}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {refs.map((r, i) => (
                <li key={i} className="rounded-full border border-navy-100 bg-ivory px-4 py-2 text-sm">
                  <span lang="te" className="text-navy-950">{formatReference(r, "te")}</span>
                  <span className="ml-2 text-navy-500">{formatReference(r, "en")}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {s.youtube?.url && <External className={`${ui.btnOutline} mt-10`} href={s.youtube.url}>{L.watchOnYouTube}</External>}
      </div>
    </article>
  );
}

// ---------- Notices ----------

/** The notice's button: Google Meet, directions on Google Maps, or any other link. */
function NoticeButton({ n, compact = false }: { n: SiteNotice; compact?: boolean }) {
  if (!/^https?:\/\//i.test(n.link ?? "")) return null;
  const meet = /meet\.google\.com/i.test(n.link);
  const maps = /google\.[a-z.]+\/maps|maps\.app\.goo\.gl|maps\.google\./i.test(n.link);
  const label = n.linkLabel?.trim() || (meet ? "Join on Google Meet" : maps ? L.getDirections : "Learn more");
  const Icon = meet ? Video : maps ? MapPin : null;
  return (
    <External href={n.link} className={`${compact ? ui.btnOutline : ui.btnPrimary} ${compact ? "h-10 px-5 text-sm" : ""}`} testId="site-notice-link">
      {Icon && <Icon className="mr-2 h-4 w-4" />}{label}
    </External>
  );
}

/** A notice's banner (2:1), shown whole on navy; it fills its side of the card on wide screens. */
function NoticeBanner({ n, alt = "" }: { n: SiteNotice; alt?: string }) {
  if (!n.image) return null;
  return (
    <div className="flex items-center bg-navy-950">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={n.image} alt={alt} loading="lazy" className="aspect-[2/1] w-full object-contain" data-testid="site-notice-banner" />
    </div>
  );
}

/** Home page: banner on the left, the notice beside it (stacked on phones). */
function NoticeCard({ n }: { n: SiteNotice }) {
  const dates = noticeDates(n);
  return (
    <div className={`${ui.card} grid grid-cols-1 overflow-hidden ${n.image ? "md:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]" : ""}`} data-testid="site-notice">
      <NoticeBanner n={n} />
      <div className="flex flex-col justify-center p-6 sm:p-8">
        {dates && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-600">{dates}</p>}
        <h3 className="mt-2 font-[family-name:var(--font-serif-display)] text-2xl font-semibold leading-tight text-navy-950">{n.title}</h3>
        {n.titleTe && <p lang="te" className="font-[family-name:var(--font-telugu-serif)] text-[15px] text-brass-700">{n.titleTe}</p>}
        {n.details && <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-ink/75">{n.details}</p>}
        <div className="flex flex-wrap items-center gap-3 pt-5">
          <NoticeButton n={n} compact />
          <Link href={`/notices#${n.id}`} className="text-sm font-semibold text-navy-900 hover:text-brass-600">Details →</Link>
        </div>
      </div>
    </div>
  );
}

/** Notices page: banner on the left; title, dates, details and the button beside it (stacked on phones). */
function NoticeArticle({ n }: { n: SiteNotice }) {
  const dates = noticeDates(n);
  return (
    <article id={n.id} className={`${ui.card} grid scroll-mt-24 grid-cols-1 overflow-hidden ${n.image ? "lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]" : ""}`} data-testid="site-notice">
      <NoticeBanner n={n} alt={n.title} />
      <div className="flex flex-col justify-center p-7 sm:p-9">
        <h2 className="font-[family-name:var(--font-serif-display)] text-3xl font-semibold leading-tight text-navy-950">{n.title}</h2>
        {n.titleTe && <p lang="te" className="mt-1 font-[family-name:var(--font-telugu-serif)] text-lg text-brass-700">{n.titleTe}</p>}
        {dates && (
          <p className="mt-4 flex items-start gap-2 text-[15px] font-semibold text-navy-950" data-testid="site-notice-when">
            <CalendarDays aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brass-600" /><span className="sr-only">{L.when}: </span>{dates}
          </p>
        )}
        {n.details && <Paras text={n.details} className="mt-4 space-y-3 text-[16px] leading-relaxed text-ink/80" />}
        <div className="pt-6"><NoticeButton n={n} /></div>
      </div>
    </article>
  );
}

export function NoticesView({ site }: { site: SiteData }) {
  return (
    <>
      <PageHero eyebrow={site.church.name} title={L.notices} />
      <div className="bg-ivory">
        <div className={`${ui.container} py-16 sm:py-20`}>
          {site.notices.length === 0
            ? <p className="text-center text-lg text-navy-600">{L.noNotices}</p>
            : <div className="mx-auto max-w-5xl space-y-10">{site.notices.map((n) => <NoticeArticle key={n.id} n={n} />)}</div>}
        </div>
      </div>
    </>
  );
}
