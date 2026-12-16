"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Plus, X } from "lucide-react";
import { localDay } from "@/lib/db";
import { useT, useUILang } from "@/lib/i18n";
import { FESTIVALS, nthSunday, occasionsForYear, upcoming, type CalendarSettings, type FestivalId } from "@/lib/themes/calendar";
import { activeTheme, EVERYDAY, OCCASION_NAMES, THEMES, type ThemeChoice, type ThemeDef, type ThemeId, type ThemeSettings } from "@/lib/themes/themes";
import { Motif } from "@/lib/themes/icons";

/**
 * Settings → Themes (D-034): the website's and the app's theme (together or each its own), festival themes on
 * the church calendar, a theme fixed by hand, and the church's own dates (Holy Communion, Harvest, anniversary).
 */
export function ThemeSettingsSection({ value, onChange }: { value: ThemeSettings; onChange: (v: ThemeSettings) => void }) {
  const t = useT();
  const lang = useUILang();
  const [today, setToday] = useState("");
  useEffect(() => { const id = setTimeout(() => setToday(localDay(Date.now())), 0); return () => clearTimeout(id); }, []);
  const set = (patch: Partial<ThemeSettings>) => onChange({ ...value, ...patch });
  const setCal = (patch: Partial<CalendarSettings>) => set({ calendar: { ...value.calendar, ...patch } });
  const name = (d: ThemeDef) => (lang === "te" ? d.nameTe : d.name);
  return (
    <section className="card p-5" data-testid="theme-settings">
      <h2 className="mb-1 font-semibold">{t("themes")}</h2>
      <p className="mb-4 text-sm text-stone-500">{t("themesHint")}</p>

      <div className="mb-4 flex flex-wrap gap-2" role="radiogroup">
        {([true, false] as const).map((together) => (
          <label key={String(together)} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${value.together === together ? "border-gold-400 bg-gold-50 font-medium text-gold-900" : "border-stone-200 text-stone-700"}`}>
            <input type="radio" name="theme-together" checked={value.together === together} onChange={() => set(together ? { together } : { together, app: value.website })} data-testid={together ? "theme-together" : "theme-separate"} />
            {together ? t("themeTogether") : t("themeSeparate")}
          </label>
        ))}
      </div>

      <div className={`grid gap-4 ${value.together ? "" : "lg:grid-cols-2"}`}>
        <ChoiceEditor target="website" title={value.together ? t("themeWebsiteApp") : t("themeWebsite")} choice={value.website} settings={value} today={today} name={name}
          onChange={(website) => set(value.together ? { website, app: website } : { website })} />
        {!value.together && <ChoiceEditor target="app" title={t("themeApp")} choice={value.app} settings={value} today={today} name={name} onChange={(app) => set({ app })} />}
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm text-stone-700">
        <input type="checkbox" checked={value.greeting} onChange={(e) => set({ greeting: e.target.checked })} data-testid="theme-greeting" />{t("themeGreeting")}
      </label>

      <CalendarEditor cal={value.calendar} onChange={setCal} today={today} name={name} />
    </section>
  );
}

function Swatch({ d, className = "h-6 w-6" }: { d: ThemeDef; className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 ${className}`}>
      <span className="h-full w-1/2" style={{ background: d.site.primary }} />
      <span className="h-full w-1/2" style={{ background: d.site.accent }} />
    </span>
  );
}

function ChoiceEditor({ target, title, choice, settings, today, name, onChange }: {
  target: "website" | "app"; title: string; choice: ThemeChoice; settings: ThemeSettings; today: string;
  name: (d: ThemeDef) => string; onChange: (c: ThemeChoice) => void;
}) {
  const t = useT();
  const lang = useUILang();
  const now = today ? activeTheme({ ...settings, website: choice, app: choice }, target, today) : null;
  return (
    <div className="rounded-lg border border-stone-200 p-4" data-testid={`theme-choice-${target}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {now && (
          <span className="inline-flex items-center gap-2 text-xs text-stone-600" data-testid={`theme-now-${target}`} data-theme-id={now.theme.id}>
            {t("themeToday")}: <Swatch d={now.theme} className="h-4 w-4" />
            <span className="font-medium text-stone-800">{now.occasion ? (lang === "te" ? OCCASION_NAMES[now.occasion.id].te : OCCASION_NAMES[now.occasion.id].en) : name(now.theme)}</span>
            {now.pinned && <span className="rounded bg-stone-100 px-1.5 py-0.5">{t("themeFixed")}</span>}
          </span>
        )}
      </div>

      <div className="label">{t("themeEveryday")}</div>
      <div className="mb-3 flex flex-wrap gap-2">
        {EVERYDAY.map((id) => (
          <button key={id} type="button" onClick={() => onChange({ ...choice, base: id })} aria-pressed={choice.base === id}
            className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm ${choice.base === id ? "border-gold-500 bg-gold-50 font-medium text-gold-900 ring-2 ring-gold-200" : "border-stone-200 text-stone-700 hover:bg-stone-50"}`}
            data-testid={`theme-base-${target}-${id}`}>
            <Swatch d={THEMES[id]} />{name(THEMES[id])}
          </button>
        ))}
      </div>

      <label className="mb-3 flex items-center gap-2 text-sm text-stone-700">
        <input type="checkbox" checked={choice.festivals} onChange={(e) => onChange({ ...choice, festivals: e.target.checked })} data-testid={`theme-festivals-${target}`} />{t("themeFestivals")}
      </label>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`theme-pin-${target}`}>{t("themeFix")}</label>
          <select id={`theme-pin-${target}`} className="input" value={choice.pin} onChange={(e) => onChange({ ...choice, pin: e.target.value as ThemeId | "", pinUntil: e.target.value ? choice.pinUntil : "" })} data-testid={`theme-pin-${target}`}>
            <option value="">{t("themeAutomatic")}</option>
            <optgroup label={t("themeEverydayGroup")}>{EVERYDAY.map((id) => <option key={id} value={id}>{name(THEMES[id])}</option>)}</optgroup>
            <optgroup label={t("themeFestivalGroup")}>{FESTIVALS.map((id) => <option key={id} value={id}>{name(THEMES[id])}</option>)}</optgroup>
          </select>
        </div>
        {choice.pin && (
          <div>
            <label className="label" htmlFor={`theme-until-${target}`}>{t("themeUntil")}</label>
            <input id={`theme-until-${target}`} type="date" className="input" value={choice.pinUntil} min={today || undefined} onChange={(e) => onChange({ ...choice, pinUntil: e.target.value })} data-testid={`theme-until-${target}`} />
            <p className="mt-1 text-xs text-stone-500">{t("themeUntilHint")}</p>
          </div>
        )}
      </div>

      {target === "website" && now && (
        <a href={`/site-preview?theme=${now.theme.id}`} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-3" data-testid="theme-preview">
          <ExternalLink className="h-4 w-4" />{t("themePreview")}
        </a>
      )}
    </div>
  );
}

const fmt = (day: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
const range = (a: string, b: string) => (a === b ? fmt(a) : `${fmt(a)} – ${fmt(b)}`);

function CalendarEditor({ cal, onChange, today, name }: { cal: CalendarSettings; onChange: (p: Partial<CalendarSettings>) => void; today: string; name: (d: ThemeDef) => string }) {
  const t = useT();
  const lang = useUILang();
  const year = Number((today || "2026").slice(0, 4));
  // The next time each festival comes round (whether or not it is switched on).
  const next = (f: FestivalId) => {
    const all = [year, year + 1].flatMap((y) => occasionsForYear(y, { ...cal, off: [] })).filter((o) => o.festival === f && (!today || o.end >= today));
    return all.sort((a, b) => a.start.localeCompare(b.start))[0];
  };
  const toggle = (f: FestivalId, on: boolean) => onChange({ off: on ? cal.off.filter((x) => x !== f) : [...cal.off, f] });
  const overrides = Object.entries(cal.communion.overrides).sort(([a], [b]) => a.localeCompare(b));
  const setOverrides = (o: Record<string, string>) => onChange({ communion: { ...cal.communion, overrides: o } });
  const coming = today ? upcoming(today, cal, 10) : [];
  const occName = (id: keyof typeof OCCASION_NAMES) => (lang === "te" ? OCCASION_NAMES[id].te : OCCASION_NAMES[id].en);

  return (
    <div className="mt-6 border-t border-stone-200 pt-5" data-testid="church-calendar">
      <h3 className="font-semibold">{t("churchCalendar")}</h3>
      <p className="mb-4 text-sm text-stone-500">{t("churchCalendarHint")}</p>

      <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {FESTIVALS.map((f) => {
          const n = next(f);
          return (
            <label key={f} className="flex items-start gap-2 rounded-md px-1 py-1.5 text-sm hover:bg-stone-50">
              <input type="checkbox" className="mt-1" checked={!cal.off.includes(f)} onChange={(e) => toggle(f, e.target.checked)} data-testid={`theme-fest-${f}`} />
              <Motif id={THEMES[f].icon ?? "star"} className="mt-0.5 h-4 w-4 shrink-0" style={{ color: THEMES[f].site.mark }} />
              <span className="min-w-0">
                <span className="block font-medium text-stone-800">{name(THEMES[f])}</span>
                <span className="block text-xs text-stone-500" data-testid={`theme-fest-${f}-date`}>{n ? `${t("themeNextOn")}: ${range(n.start, n.end)}` : "—"}</span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <label className="label" htmlFor="christmas-from">{t("christmasFrom")}</label>
          <select id="christmas-from" className="input" value={cal.christmasFrom} onChange={(e) => onChange({ christmasFrom: e.target.value as CalendarSettings["christmasFrom"] })} data-testid="christmas-from">
            <option value="dec1">{t("christmasFromDec1")}</option>
            <option value="advent">{t("christmasFromAdvent")}</option>
            <option value="eve">{t("christmasFromEve")}</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="communion-week">{t("communionSunday")}</label>
          <select id="communion-week" className="input" value={cal.communion.week} onChange={(e) => onChange({ communion: { ...cal.communion, week: Number(e.target.value) as CalendarSettings["communion"]["week"] } })} data-testid="communion-week">
            {([1, 2, 3, 4, 5, 0] as const).map((w) => <option key={w} value={w}>{t(`communionWeek${w}`)}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-4 rounded-lg bg-stone-50 p-3" data-testid="communion-changes">
        <div className="label">{t("communionChanges")}</div>
        <p className="mb-2 text-xs text-stone-500">{t("communionChangesHint")}</p>
        <div className="space-y-2">
          {overrides.map(([month, day], i) => (
            <div key={month} className="flex flex-wrap items-center gap-2" data-testid={`communion-change-${i}`}>
              <input type="month" aria-label={t("communionMonth")} className="input w-auto" value={month}
                onChange={(e) => { const m = e.target.value; if (!m || m in cal.communion.overrides) return; const o = { ...cal.communion.overrides }; delete o[month]; o[m] = day && day.startsWith(m) ? day : ""; setOverrides(o); }} />
              <input type="date" aria-label={t("communionDate")} className="input w-auto" value={day} min={`${month}-01`} max={`${month}-31`} disabled={day === ""}
                onChange={(e) => setOverrides({ ...cal.communion.overrides, [month]: e.target.value })} data-testid={`communion-change-${i}-day`} />
              <label className="flex items-center gap-1.5 text-sm text-stone-700">
                <input type="checkbox" checked={day === ""} onChange={(e) => setOverrides({ ...cal.communion.overrides, [month]: e.target.checked ? "" : `${month}-${defaultDay(month, cal)}` })} data-testid={`communion-change-${i}-none`} />{t("communionNone")}
              </label>
              <button type="button" className="btn-ghost" aria-label={t("remove")} onClick={() => { const o = { ...cal.communion.overrides }; delete o[month]; setOverrides(o); }}><X className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-secondary mt-2" data-testid="communion-add"
          onClick={() => {
            // The next month without a change yet.
            let y = year, m = Number((today || `${year}-01`).slice(5, 7));
            for (let i = 0; i < 24; i++) { const k = `${y}-${String(m).padStart(2, "0")}`; if (!(k in cal.communion.overrides)) { setOverrides({ ...cal.communion.overrides, [k]: `${k}-${defaultDay(k, cal)}` }); return; } m++; if (m > 12) { m = 1; y++; } }
          }}>
          <Plus className="h-4 w-4" />{t("communionAddChange")}
        </button>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-stone-200 p-3">
          <div className="label">{t("harvestFestival")}</div>
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" className="input w-auto" value={cal.harvest.date} onChange={(e) => onChange({ harvest: { ...cal.harvest, date: e.target.value } })} data-testid="harvest-date" />
            <label className="flex items-center gap-1.5 text-sm text-stone-700">{t("harvestDays")}
              <select className="input w-auto" value={cal.harvest.days} onChange={(e) => onChange({ harvest: { ...cal.harvest, days: Number(e.target.value) } })} data-testid="harvest-days">
                {[1, 2, 3, 4, 5, 6, 7].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm text-stone-700">
            <input type="checkbox" checked={cal.harvest.yearly} onChange={(e) => onChange({ harvest: { ...cal.harvest, yearly: e.target.checked } })} data-testid="harvest-yearly" />{t("harvestYearly")}
          </label>
        </div>
        <div className="rounded-lg border border-stone-200 p-3">
          <label className="label" htmlFor="church-founded">{t("churchFounded")}</label>
          <input id="church-founded" type="date" className="input w-auto" value={cal.founded} max={today || undefined} onChange={(e) => onChange({ founded: e.target.value })} data-testid="church-founded" />
          <p className="mt-1 text-xs text-stone-500">{t("churchFoundedHint")}</p>
        </div>
      </div>

      {coming.length > 0 && (
        <div className="mt-5">
          <div className="label">{t("themeUpcoming")}</div>
          <ul className="divide-y divide-stone-100 rounded-lg border border-stone-200" data-testid="theme-upcoming">
            {coming.map((o) => (
              <li key={`${o.id}-${o.start}`} className="flex items-center gap-3 px-3 py-2 text-sm" data-occasion={o.id}>
                <Swatch d={THEMES[o.festival]} className="h-4 w-4" />
                <span className="flex-1 font-medium text-stone-800">{occName(o.id)}{o.years ? ` · ${o.years}` : ""}</span>
                <span className="text-xs text-stone-500">{range(o.start, o.end)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** The usual Communion Sunday's day of the month, for a new change (the 1st Sunday when none is set). */
function defaultDay(month: string, cal: CalendarSettings): string {
  const [y, m] = month.split("-").map(Number);
  return nthSunday(y, m, cal.communion.week || 1).slice(8);
}
