import Link from "next/link";
import type { ReactNode } from "react";
import QRCode from "qrcode";
import { ArrowRight, Clock, Mail, MapPin, MessageCircle, Phone, PlayCircle, UserRound } from "lucide-react";
import { formatReference } from "@/lib/bible/reference";
import { upiUrl } from "@/lib/payment";
import { PrayerForm } from "./client";
import { PAGES } from "./content";
import { formatDate, L, youTubeId } from "./labels";
import type { SiteData, SiteNotice, SiteSermon } from "./types";
import { Lines, PageHero, pageText, Paras, SiteFooter, SiteHeader, SiteLogo, ui, Verse } from "./ui";

/** Header, page and footer. The website is always light (D-029). */
export function SiteShell({ site, children }: { site: SiteData; children: ReactNode }) {
  return (
    <div data-site className="flex min-h-screen flex-col bg-white font-sans text-ink antialiased" data-testid="site">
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

function SectionHead({ eyebrow, title, more }: { eyebrow?: string; title: string; more?: { href: string; label: string } }) {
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

export function HomeView({ site }: { site: SiteData }) {
  const t = pageText(site, "home");
  const c = site.church;
  return (
    <>
      <section className="bg-navy-950">
        <div className={`${ui.narrow} py-20 text-center sm:py-28`}>
          <SiteLogo site={site} tone="light" className="mx-auto h-16 w-16 sm:h-20 sm:w-20" />
          {c.nameTe && <p lang="te" className="mt-6 text-base text-brass-300">{c.nameTe}</p>}
          <h1 className="mt-3 font-[family-name:var(--font-serif-display)] text-4xl font-semibold leading-[1.15] text-ivory sm:text-6xl" data-testid="site-hero">{t.text("heroTitle")}</h1>
          <Paras text={t.text("heroText")} className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-navy-200 sm:text-xl" />
          <div className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link href="/visit" className={ui.btnPrimary}>{L.planVisit}</Link>
            <Link href="/live" className={ui.btnOnDark}><PlayCircle className="mr-2 h-5 w-5" />{L.watchLive}</Link>
          </div>
        </div>
      </section>

      {(c.serviceTimes || c.address || c.pastorName) && (
        <section className="border-b border-navy-100 bg-white">
          <div className={`${ui.container} grid grid-cols-1 divide-y divide-navy-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0`}>
            {c.serviceTimes && <Fact icon={<Clock className="h-5 w-5" />} label={L.serviceTimes} value={c.serviceTimes} />}
            {c.address && <Fact icon={<MapPin className="h-5 w-5" />} label={L.address} value={c.address} href="/visit" />}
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

      {site.sermons.length > 0 && (
        <section className={`${ui.container} py-20`}>
          <SectionHead eyebrow={L.sermons} title={L.latestSermons} more={{ href: "/sermons", label: L.allSermons }} />
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{site.sermons.slice(0, 3).map((s) => <SermonCard key={s.id} s={s} />)}</div>
        </section>
      )}

      {site.notices.length > 0 && (
        <section className="bg-ivory">
          <div className={`${ui.container} py-20`}>
            <SectionHead eyebrow={L.notices} title={L.upcoming} more={{ href: "/notices", label: L.allNotices }} />
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">{site.notices.slice(0, 4).map((n) => <NoticeCard key={n.id} n={n} />)}</div>
          </div>
        </section>
      )}

      <section className="bg-navy-900">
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

function Fact({ icon, label, value, href }: { icon: ReactNode; label: string; value: string; href?: string }) {
  const body = (
    <div className="flex gap-4 px-1 py-7 sm:px-8">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brass-50 text-brass-600">{icon}</span>
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-[0.16em] text-navy-500">{label}</span>
        <span className="mt-1 block text-[15px] font-medium leading-relaxed text-navy-950">{value}</span>
      </span>
    </div>
  );
  return href ? <Link href={href} className="block transition-colors hover:bg-navy-50/60">{body}</Link> : body;
}

// ---------- About ----------

export function AboutView({ site }: { site: SiteData }) {
  const t = pageText(site, "about");
  const story = t.text("story").trim();
  const pastor = t.text("pastorText").trim();
  return (
    <>
      <PageHero eyebrow={site.church.name} title={PAGES.about.title}><Paras text={t.text("intro")} /></PageHero>
      <div className={`${ui.narrow} space-y-16 py-20`}>
        {story && (
          <section>
            <h2 className={ui.h2}>{L.ourStory}</h2>
            <Paras text={story} className={`mt-6 ${ui.prose}`} />
          </section>
        )}
        <section>
          <h2 className={ui.h2}>{L.beliefs}</h2>
          <Lines text={t.text("beliefs")} className="mt-6 space-y-3 text-[17px] leading-relaxed text-ink/80 [&>li]:relative [&>li]:pl-6 [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-[0.7em] [&>li]:before:h-1.5 [&>li]:before:w-1.5 [&>li]:before:rounded-full [&>li]:before:bg-brass-400" />
        </section>
        {(site.church.pastorName || pastor) && (
          <section className={`${ui.card} p-8`}>
            <p className={ui.eyebrow}>{t.text("pastorTitle")}</p>
            {site.church.pastorName && <h2 className="mt-2 font-[family-name:var(--font-serif-display)] text-2xl font-semibold text-navy-950">{site.church.pastorName}</h2>}
            {pastor && <Paras text={pastor} className={`mt-4 ${ui.prose}`} />}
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
  const mapQuery = encodeURIComponent(c.address || c.name);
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
                {whatsapp && <a className={ui.btnOutline} href={`https://wa.me/${whatsapp}`} rel="noopener"><MessageCircle className="mr-2 h-4 w-4" />{L.whatsapp}</a>}
                {email && <a className={ui.btnOutline} href={`mailto:${email}`}><Mail className="mr-2 h-4 w-4" />{email}</a>}
              </div>
            </section>
          )}
        </div>
        <div className="space-y-5">
          <div className={`${ui.card} divide-y divide-navy-100`}>
            {c.serviceTimes && <Fact icon={<Clock className="h-5 w-5" />} label={L.serviceTimes} value={c.serviceTimes} />}
            {c.address && <Fact icon={<MapPin className="h-5 w-5" />} label={L.address} value={c.address} />}
          </div>
          {(c.address || c.name) && (
            <>
              <iframe title="Map" className="aspect-[4/3] w-full rounded-2xl border border-navy-100" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${mapQuery}&output=embed`} />
              <a className={ui.link} href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} rel="noopener">{L.openMap}</a>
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

function SermonCard({ s }: { s: SiteSermon }) {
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

export function SermonsView({ site }: { site: SiteData }) {
  return (
    <>
      <PageHero eyebrow={site.church.name} title={L.sermons} />
      <div className={`${ui.container} py-20`}>
        {site.sermons.length === 0
          ? <p className="text-center text-lg text-navy-600">{L.noSermons}</p>
          : <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">{site.sermons.map((s) => <SermonCard key={s.id} s={s} />)}</div>}
      </div>
    </>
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
      <section className="bg-navy-950">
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
        {s.youtube?.url && <a className={`${ui.btnOutline} mt-10`} href={s.youtube.url} rel="noopener">{L.watchOnYouTube}</a>}
      </div>
    </article>
  );
}

// ---------- Live ----------

export function LiveView({ site }: { site: SiteData }) {
  const c = site.church;
  const latest = site.sermons.find((s) => youTubeId(s.youtube));
  const vid = latest ? youTubeId(latest.youtube) : null;
  const liveUrl = c.youtubeUrl ? `${c.youtubeUrl.replace(/\/+$/, "")}/live` : "";
  return (
    <>
      <PageHero eyebrow={c.serviceTimes || undefined} title={L.liveTitle}>
        <p>{L.liveText}</p>
        <div className="mt-8">
          {liveUrl ? <a className={ui.btnPrimary} href={liveUrl} rel="noopener" data-testid="site-live-link"><PlayCircle className="mr-2 h-5 w-5" />{L.openChannelLive}</a>
            : <p className="text-navy-300">{L.noChannel}</p>}
        </div>
      </PageHero>
      {latest && vid && (
        <section className={`${ui.narrow} py-16`}>
          <p className={ui.eyebrow}>{L.latestBroadcast}</p>
          <h2 className="mt-2 font-[family-name:var(--font-serif-display)] text-2xl font-semibold text-navy-950">{latest.title}</h2>
          <iframe className="mt-6 aspect-video w-full rounded-2xl shadow-lg" src={`https://www.youtube-nocookie.com/embed/${vid}`} title={latest.title} loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
        </section>
      )}
    </>
  );
}

// ---------- Notices ----------

function NoticeCard({ n }: { n: SiteNotice }) {
  const when = formatDate(n.when);
  return (
    <div className={`${ui.card} p-7`} data-testid="site-notice">
      {when && <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass-600">{when}</p>}
      <h3 className="mt-2 font-[family-name:var(--font-serif-display)] text-xl font-semibold text-navy-950">{n.title}</h3>
      {n.details && <Paras text={n.details} className="mt-3 space-y-2 text-[15px] leading-relaxed text-ink/75" />}
    </div>
  );
}

export function NoticesView({ site }: { site: SiteData }) {
  return (
    <>
      <PageHero eyebrow={site.church.name} title={L.notices} />
      <div className="bg-ivory">
        <div className={`${ui.container} py-20`}>
          {site.notices.length === 0
            ? <p className="text-center text-lg text-navy-600">{L.noNotices}</p>
            : <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">{site.notices.map((n) => <NoticeCard key={n.id} n={n} />)}</div>}
        </div>
      </div>
    </>
  );
}
