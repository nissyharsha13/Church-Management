import Link from "next/link";
import type { ReactNode } from "react";
import QRCode from "qrcode";
import { formatReference } from "@/lib/bible/reference";
import { upiUrl } from "@/lib/payment";
import { PrayerForm } from "./client";
import { PAGES, type Bi } from "./content";
import { formatDate, L, youTubeId } from "./labels";
import { SITE_LANG_BOOT } from "./lang";
import type { SiteData, SiteNotice, SiteSermon } from "./types";
import { churchName, container, Lines, PageHero, pageText, Paras, SiteFooter, SiteHeader, SiteLogo, T } from "./ui";

/** Header, page and footer, with the language chosen before the first paint. */
export function SiteShell({ site, children }: { site: SiteData; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-stone-900 dark:bg-stone-950 dark:text-stone-100" data-testid="site">
      <script dangerouslySetInnerHTML={{ __html: SITE_LANG_BOOT }} />
      <SiteHeader site={site} />
      <main className="flex-1">{children}</main>
      <SiteFooter site={site} />
    </div>
  );
}

export function SiteUnavailable() {
  return (
    <div className="flex min-h-screen items-center justify-center p-8 text-center text-stone-600">
      <script dangerouslySetInnerHTML={{ __html: SITE_LANG_BOOT }} />
      <p><T v={L.unavailable} /></p>
    </div>
  );
}

const btnGold = "inline-flex h-12 items-center justify-center rounded-xl bg-[image:var(--gold-gloss-deep)] px-6 text-base font-semibold text-white shadow hover:brightness-110";
const btnLine = "inline-flex h-12 items-center justify-center rounded-xl border border-gold-400 bg-white/80 px-6 text-base font-semibold text-gold-900 hover:bg-gold-50 dark:bg-stone-900 dark:text-gold-200";
const h2 = "font-[family-name:var(--font-display)] text-2xl font-semibold text-stone-900 dark:text-stone-50";
const card = "rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-800 dark:bg-stone-900";
const prose = "space-y-4 text-lg leading-relaxed text-stone-700 dark:text-stone-300";

const plain = (s: string): Bi => ({ en: s, te: s });
const has = (v: Bi) => !!(v.en.trim() || v.te.trim());
const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

// ---------- Home ----------

export function HomeView({ site }: { site: SiteData }) {
  const t = pageText(site, "home");
  const c = site.church;
  return (
    <>
      <section className="relative overflow-hidden border-b border-gold-100 bg-[radial-gradient(ellipse_at_top,#fbefc4,transparent_70%)] dark:bg-[radial-gradient(ellipse_at_top,#3a2c0f,transparent_70%)]">
        <div className="mx-auto max-w-4xl px-4 py-14 text-center sm:py-20">
          <SiteLogo site={site} className="mx-auto h-20 w-20 sm:h-24 sm:w-24" />
          <h1 className="mt-5 font-[family-name:var(--font-display)] text-3xl font-semibold leading-snug text-stone-900 sm:text-5xl dark:text-stone-50" data-testid="site-hero"><T v={t("heroTitle")} /></h1>
          <Paras v={t("heroText")} className="mx-auto mt-5 max-w-2xl text-lg text-stone-600 sm:text-xl dark:text-stone-300" />
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link href="/visit" className={btnGold}><T v={L.planVisit} /></Link>
            <Link href="/sermons" className={btnLine}><T v={L.watchSermons} /></Link>
            <Link href="/live" className={btnLine}><T v={L.watchLive} /></Link>
          </div>
        </div>
      </section>

      <section className={`${container} grid grid-cols-1 gap-4 py-10 sm:grid-cols-3`}>
        {c.serviceTimes && <Fact label={L.serviceTimes} value={c.serviceTimes} />}
        {c.address && <Fact label={L.address} value={c.address} />}
        {c.pastorName && <Fact label={L.pastor} value={c.pastorName} />}
      </section>

      <section className={`${container} py-6`}>
        <h2 className={h2}><T v={t("welcomeTitle")} /></h2>
        <Paras v={t("welcomeText")} className={`mt-4 ${prose}`} />
        {has(t("verse")) && (
          <blockquote className="mt-8 rounded-2xl border-l-4 border-gold-400 bg-gold-50 px-6 py-5 text-xl italic text-stone-800 dark:bg-stone-900 dark:text-stone-200">
            <T v={t("verse")} />
            <footer className="mt-2 text-base not-italic text-gold-800 dark:text-gold-300">— <T v={t("verseRef")} /></footer>
          </blockquote>
        )}
      </section>

      {site.sermons.length > 0 && (
        <section className={`${container} py-10`}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className={h2}><T v={L.latestSermons} /></h2>
            <Link href="/sermons" className="text-sm font-semibold text-gold-800 hover:underline dark:text-gold-300"><T v={L.allSermons} /> →</Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">{site.sermons.slice(0, 3).map((s) => <SermonCard key={s.id} s={s} />)}</div>
        </section>
      )}

      {site.notices.length > 0 && (
        <section className={`${container} py-6`}>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className={h2}><T v={L.upcoming} /></h2>
            <Link href="/notices" className="text-sm font-semibold text-gold-800 hover:underline dark:text-gold-300"><T v={L.allNotices} /> →</Link>
          </div>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">{site.notices.slice(0, 4).map((n) => <NoticeCard key={n.id} n={n} />)}</div>
        </section>
      )}
    </>
  );
}

function Fact({ label, value }: { label: Bi; value: string }) {
  return (
    <div className={card}>
      <div className="text-xs font-semibold uppercase tracking-wide text-gold-700 dark:text-gold-400"><T v={label} /></div>
      <div className="mt-1 text-base font-medium">{value}</div>
    </div>
  );
}

// ---------- About ----------

export function AboutView({ site }: { site: SiteData }) {
  const t = pageText(site, "about");
  return (
    <>
      <PageHero title={PAGES.about.title}><Paras v={t("intro")} /></PageHero>
      <div className={`${container} space-y-12 py-10`}>
        {has(t("story")) && (
          <section>
            <h2 className={h2}><T v={L.ourStory} /></h2>
            <Paras v={t("story")} className={`mt-4 ${prose}`} />
          </section>
        )}
        <section>
          <h2 className={h2}><T v={L.beliefs} /></h2>
          <Lines v={t("beliefs")} className="mt-4 list-disc space-y-2 pl-6 text-lg text-stone-700 marker:text-gold-500 dark:text-stone-300" />
        </section>
        <section className={card}>
          <h2 className={h2}><T v={t("pastorTitle")} /></h2>
          {site.church.pastorName && <p className="mt-1 font-semibold text-gold-800 dark:text-gold-300">{site.church.pastorName}</p>}
          {has(t("pastorText")) && <Paras v={t("pastorText")} className={`mt-3 ${prose}`} />}
        </section>
      </div>
    </>
  );
}

// ---------- Visit ----------

export function VisitView({ site }: { site: SiteData }) {
  const t = pageText(site, "visit");
  const c = site.church;
  const phone = t("phone").en.trim();
  const whatsapp = t("whatsapp").en.replace(/\D/g, "");
  const email = t("email").en.trim();
  const mapQuery = encodeURIComponent(c.address || c.name);
  return (
    <>
      <PageHero title={PAGES.visit.title}><Paras v={t("intro")} /></PageHero>
      <div className={`${container} grid grid-cols-1 gap-8 py-10 md:grid-cols-2`}>
        <div className="space-y-8">
          <section>
            <h2 className={h2}><T v={L.whatToExpect} /></h2>
            <Paras v={t("expect")} className={`mt-4 ${prose}`} />
          </section>
          {has(t("directions")) && (
            <section>
              <h2 className={h2}><T v={L.directions} /></h2>
              <Paras v={t("directions")} className={`mt-4 ${prose}`} />
            </section>
          )}
          {(phone || whatsapp || email) && (
            <section>
              <h2 className={h2}><T v={L.contact} /></h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {phone && <a className={btnLine} href={`tel:${phone.replace(/[^\d+]/g, "")}`}><T v={L.call} />: {phone}</a>}
                {whatsapp && <a className={btnLine} href={`https://wa.me/${whatsapp}`} rel="noopener"><T v={L.whatsapp} /></a>}
                {email && <a className={btnLine} href={`mailto:${email}`}><T v={L.email} />: {email}</a>}
              </div>
            </section>
          )}
        </div>
        <div className="space-y-4">
          <div className={card}>
            {c.serviceTimes && <p><span className="font-semibold"><T v={L.serviceTimes} />:</span> {c.serviceTimes}</p>}
            {c.address && <p className="mt-2"><span className="font-semibold"><T v={L.address} />:</span> {c.address}</p>}
          </div>
          {(c.address || c.name) && (
            <>
              <iframe title="Map" className="aspect-[4/3] w-full rounded-2xl border border-stone-200 dark:border-stone-800" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${mapQuery}&output=embed`} />
              <a className="text-sm font-semibold text-gold-800 hover:underline dark:text-gold-300" href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} rel="noopener"><T v={L.openMap} /> →</a>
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
  const qr = upi && p?.showQr ? await QRCode.toString(upi, { type: "svg", margin: 1, errorCorrectionLevel: "M" }) : "";
  const bank = p?.accountNumber;
  const nothing = !qr && !(p?.showUpiId && p.upiId) && !p?.mobile && !bank;
  return (
    <>
      <PageHero title={PAGES.give.title}><Paras v={t("intro")} /></PageHero>
      <div className={`${container} space-y-6 py-10`}>
        {p && (p.messageEn || p.messageTe) && <p className="text-center font-[family-name:var(--font-display)] text-2xl text-gold-800 dark:text-gold-300"><T v={{ en: p.messageEn ?? "", te: p.messageTe ?? "" }} /></p>}
        {nothing && <p className="text-center text-stone-600"><T v={L.noPayment} /></p>}
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
          {(qr || (p?.showUpiId && p.upiId)) && (
            <div className={`${card} text-center`} data-testid="give-upi">
              {qr && (
                <>
                  <div className="mx-auto w-56 rounded-xl bg-white p-2" dangerouslySetInnerHTML={{ __html: qr }} />
                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400"><T v={L.scanToPay} /></p>
                </>
              )}
              {p?.showUpiId && p.upiId && <p className="mt-3 text-lg"><span className="text-stone-500"><T v={L.upiId} />:</span> <span className="font-semibold">{p.upiId}</span></p>}
              {upi && <a href={upi} className={`${btnGold} mt-4 w-full sm:hidden`}><T v={L.payOnPhone} /></a>}
            </div>
          )}
          {(p?.mobile || bank) && (
            <div className={`${card} space-y-2`}>
              {p?.mobile && <p className="text-lg"><span className="text-stone-500"><T v={L.mobile} />:</span> <span className="font-semibold">{p.mobile}</span></p>}
              {bank && (
                <>
                  <h2 className="pt-2 font-semibold text-gold-800 dark:text-gold-300"><T v={L.bank} /></h2>
                  {p?.accountName && <p><span className="text-stone-500"><T v={L.accountName} />:</span> {p.accountName}</p>}
                  <p><span className="text-stone-500"><T v={L.accountNumber} />:</span> <span className="font-semibold tracking-wide">{p?.accountNumber}</span></p>
                  {p?.ifsc && <p><span className="text-stone-500"><T v={L.ifsc} />:</span> {p.ifsc}</p>}
                  {p?.bankName && <p><span className="text-stone-500"><T v={L.bankName} />:</span> {p.bankName}</p>}
                </>
              )}
            </div>
          )}
        </div>
        <Paras v={t("note")} className="mx-auto max-w-2xl text-center italic text-stone-600 dark:text-stone-400" />
      </div>
    </>
  );
}

// ---------- Prayer ----------

export function PrayerView({ site }: { site: SiteData }) {
  const t = pageText(site, "prayer");
  return (
    <>
      <PageHero title={PAGES.prayer.title}><Paras v={t("intro")} /></PageHero>
      <div className="mx-auto max-w-2xl px-4 py-10"><PrayerForm thanks={t("thanks")} /></div>
    </>
  );
}

// ---------- Sermons ----------

function SermonCard({ s }: { s: SiteSermon }) {
  const id = youTubeId(s.youtube);
  const date = formatDate(s.date);
  return (
    <Link href={`/sermons/${encodeURIComponent(s.id)}`} className={`${card} group block p-0 transition hover:border-gold-300 hover:shadow-md`} data-testid="site-sermon">
      {id ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb(id)} alt="" loading="lazy" className="aspect-video w-full rounded-t-2xl object-cover" />
      ) : (
        <div className="flex aspect-video w-full items-center justify-center rounded-t-2xl bg-[radial-gradient(ellipse_at_center,#fbefc4,#f5f5f4)] dark:bg-[radial-gradient(ellipse_at_center,#3a2c0f,#1c1917)]">
          <span className="px-4 text-center font-[family-name:var(--font-display)] text-lg text-gold-800 dark:text-gold-300">{s.title}</span>
        </div>
      )}
      <div className="p-4">
        <h3 className="text-lg font-semibold leading-snug group-hover:text-gold-800 dark:group-hover:text-gold-300">{s.title}</h3>
        <p className="mt-1 text-sm text-stone-500">{date && <T v={date} />}{s.speaker && ` · ${s.speaker}`}</p>
      </div>
    </Link>
  );
}

export function SermonsView({ site }: { site: SiteData }) {
  return (
    <>
      <PageHero title={L.sermons} />
      <div className={`${container} py-10`}>
        {site.sermons.length === 0
          ? <p className="text-center text-stone-600"><T v={L.noSermons} /></p>
          : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{site.sermons.map((s) => <SermonCard key={s.id} s={s} />)}</div>}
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
    <article className="mx-auto max-w-4xl px-4 py-8">
      <Link href="/sermons" className="text-sm font-semibold text-gold-800 hover:underline dark:text-gold-300"><T v={L.backToSermons} /></Link>
      <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-semibold sm:text-4xl" data-testid="site-sermon-title">{s.title}</h1>
      <p className="mt-2 text-stone-500">{date && <T v={date} />}{s.speaker && ` · ${s.speaker}`}{s.serviceName && ` · ${s.serviceName}`}</p>
      <div className="mt-6">
        {vid ? (
          <iframe className="aspect-video w-full rounded-2xl" src={`https://www.youtube-nocookie.com/embed/${vid}`} title={s.title} loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
        ) : <p className={`${card} text-stone-600`}><T v={L.noRecording} /></p>}
      </div>
      {s.gist && <Paras v={plain(s.gist)} className={`mt-6 ${prose}`} />}
      {refs.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-gold-700 dark:text-gold-400"><T v={L.scripture} /></h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {refs.map((r, i) => <li key={i} className="rounded-full bg-gold-50 px-3 py-1 text-sm text-gold-900 dark:bg-stone-800 dark:text-gold-200"><T v={{ en: formatReference(r, "en"), te: formatReference(r, "te") }} /></li>)}
          </ul>
        </section>
      )}
      {s.youtube?.url && <a className={`${btnLine} mt-8`} href={s.youtube.url} rel="noopener"><T v={L.watchOnYouTube} /></a>}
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
      <PageHero title={L.liveTitle}><T v={L.liveText} /></PageHero>
      <div className={`${container} space-y-8 py-10 text-center`}>
        {liveUrl ? <a className={btnGold} href={liveUrl} rel="noopener" data-testid="site-live-link"><T v={L.openChannelLive} /></a>
          : <p className="text-stone-600"><T v={L.noChannel} /></p>}
        {c.serviceTimes && <p className="text-stone-600"><T v={L.serviceTimes} />: {c.serviceTimes}</p>}
        {latest && vid && (
          <section className="text-left">
            <h2 className={h2}><T v={L.latestBroadcast} /></h2>
            <p className="mt-1 text-stone-500">{latest.title}</p>
            <iframe className="mt-4 aspect-video w-full rounded-2xl" src={`https://www.youtube-nocookie.com/embed/${vid}`} title={latest.title} loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
          </section>
        )}
      </div>
    </>
  );
}

// ---------- Notices ----------

function NoticeCard({ n }: { n: SiteNotice }) {
  const when = formatDate(n.when);
  return (
    <div className={card} data-testid="site-notice">
      <h3 className="text-lg font-semibold"><T v={{ en: n.title, te: n.titleTe || n.title }} /></h3>
      {when && <p className="mt-0.5 text-sm font-medium text-gold-800 dark:text-gold-300"><T v={when} /></p>}
      {n.details && <Paras v={plain(n.details)} className="mt-2 space-y-2 text-stone-700 dark:text-stone-300" />}
    </div>
  );
}

export function NoticesView({ site }: { site: SiteData }) {
  return (
    <>
      <PageHero title={L.notices} />
      <div className={`${container} py-10`}>
        {site.notices.length === 0
          ? <p className="text-center text-stone-600"><T v={L.noNotices} /></p>
          : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{site.notices.map((n) => <NoticeCard key={n.id} n={n} />)}</div>}
      </div>
    </>
  );
}

export { churchName };
