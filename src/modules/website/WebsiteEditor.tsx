"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Eye, ExternalLink, History, Loader2, MapPin, RotateCcw, Save, Send } from "lucide-react";
import { db, DEFAULT_CHURCH_ID, noticeActive } from "@/lib/db";
import { useT } from "@/lib/i18n";
import { useSession } from "@/lib/session";
import { supabase } from "@/lib/supabase/client";
import { saveSermon } from "@/modules/sermons/repo";
import { isBilingual, PAGE_KEYS, PAGES, withDefaults, type PageContent, type SitePageKey } from "./content";
import { refreshSite } from "./refresh";
import { resolveMapsLink } from "./maps";
import { mapsLinks, parseEmbed, type MapPlace } from "./mapsLink";
import { PhotoUpload as PhotoField } from "@/components/PhotoUpload";
import { ShortPinsField, useVideoPicker, VideoPinField } from "./VideoPins";

interface Row { page: string; draft: PageContent; published: PageContent | null; published_at: string | null }
interface Revision { id: number; content: PageContent; published_at: string }

const same = (a: PageContent, b: PageContent) => JSON.stringify(a) === JSON.stringify(b);
const previewPath = (key: SitePageKey) => `/site-preview${PAGES[key].path === "/" ? "" : PAGES[key].path}`;

/** Website tab (D-028): edit each page in English and Telugu, preview, publish, restore an earlier version. */
export function WebsiteEditor() {
  const t = useT();
  const { session } = useSession();
  const ready = session.status === "ready" ? session : null;
  const churchId = ready?.church.id;

  const [rows, setRows] = useState<Record<string, Row> | null>(null);
  const [page, setPage] = useState<SitePageKey>("home");
  const [form, setForm] = useState<PageContent>(() => withDefaults("home", null));
  const [dirty, setDirty] = useState(false);
  /** The page whose text is in the form; fields stay locked while another page's text loads. */
  const [loadedPage, setLoadedPage] = useState<SitePageKey | null>(null);
  const [busy, setBusy] = useState<"" | "save" | "publish" | "preview">("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [history, setHistory] = useState<Revision[] | null>(null);

  const load = useCallback(async () => {
    if (!churchId) return;
    const { data, error } = await supabase().from("site_pages").select("page, draft, published, published_at").eq("church_id", churchId);
    if (error) { setMessage({ ok: false, text: error.message }); return; }
    setRows(Object.fromEntries((data as Row[]).map((r) => [r.page, r])));
  }, [churchId]);
  useEffect(() => { const id = setTimeout(() => { void load(); }, 0); return () => clearTimeout(id); }, [load]);

  const row = rows?.[page];
  // Show the saved draft, else the published text, else the starting text.
  useEffect(() => {
    if (!rows) return;
    const r = rows[page];
    const id = setTimeout(() => { setForm(withDefaults(page, r?.draft ?? r?.published)); setDirty(false); setHistory(null); setLoadedPage(page); }, 0);
    return () => clearTimeout(id);
  }, [rows, page]);

  const { picker, reload: reloadPicker } = useVideoPicker(page === "site" && loadedPage === "site", form);

  if (!ready) return null;
  if (!ready.can.website) return <p className="card p-6 text-sm text-stone-600">{t("notAllowed")}</p>;
  const can = ready.can;
  const def = PAGES[page];

  const pick = (key: SitePageKey) => {
    if (dirty && !confirm(`${t("unsavedChanges")}. ${t("discardChanges")}?`)) return;
    setMessage(null);
    setPage(key);
  };
  const setField = (key: string, l: "en" | "te", value: string) => {
    setForm((f) => ({ ...f, [key]: { ...f[key], [l]: value } }));
    setDirty(true);
  };

  const save = async (): Promise<boolean> => {
    const sb = supabase();
    const update = () => sb.from("site_pages").update({ draft: form }).eq("church_id", ready.church.id).eq("page", page);
    let { error } = row ? await update() : await sb.from("site_pages").insert({ church_id: ready.church.id, page, draft: form });
    // Someone else (or another tab) created the page meanwhile: save over its draft instead.
    if (error?.code === "23505") ({ error } = await update());
    if (error) { setMessage({ ok: false, text: error.message }); return false; }
    setRows((r) => ({ ...r, [page]: { page, draft: form, published: row?.published ?? null, published_at: row?.published_at ?? null } }));
    setDirty(false);
    return true;
  };
  const onSave = async () => {
    setBusy("save"); setMessage(null);
    if (await save()) setMessage({ ok: true, text: t("draftSaved") });
    setBusy("");
  };
  const onPreview = async () => {
    setBusy("preview"); setMessage(null);
    // Open the tab now (before awaiting), so the browser doesn't treat it as a pop-up.
    const win = window.open("about:blank", "_blank");
    if (await save()) { if (win) win.location.href = previewPath(page); else window.location.href = previewPath(page); }
    else win?.close();
    setBusy("");
  };
  const onPublish = async () => {
    setBusy("publish"); setMessage(null);
    if (await save()) {
      const { error } = await supabase().rpc("publish_site_page", { p_church: ready.church.id, p_page: page });
      if (error) setMessage({ ok: false, text: error.message });
      else {
        await refreshSite().catch(() => false);
        await load();
        setMessage({ ok: true, text: t("published") });
      }
    }
    setBusy("");
  };
  const onReset = () => {
    if (!confirm(t("confirmResetText"))) return;
    setForm(withDefaults(page, null));
    setDirty(true);
  };
  const showHistory = async () => {
    const { data, error } = await supabase().from("site_revisions").select("id, content, published_at")
      .eq("church_id", ready.church.id).eq("page", page).order("published_at", { ascending: false }).limit(20);
    if (error) { setMessage({ ok: false, text: error.message }); return; }
    setHistory(data as Revision[]);
  };
  const loadVersion = (r: Revision) => {
    setForm(withDefaults(page, r.content));
    setDirty(true);
    setMessage({ ok: true, text: t("versionLoaded") });
  };

  const published = row?.published ? withDefaults(page, row.published) : null;
  const status = !published ? t("siteStatusStarting")
    : !same(published, form) || (row?.draft && !same(published, withDefaults(page, row.draft))) ? t("siteStatusChanged")
    : `${t("siteStatusPublished")} ${new Date(row!.published_at!).toLocaleString()}`;

  return (
    <div className="space-y-6" data-testid="website-editor">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{t("website")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-stone-500">{t("websiteHint")}</p>
        </div>
        <a className="btn-secondary" href="/" target="_blank" rel="noopener"><ExternalLink className="h-4 w-4" />{t("openWebsite")}</a>
      </div>

      <nav className="flex flex-wrap gap-1.5" aria-label={t("sitePages")} data-testid="site-pages">
        {PAGE_KEYS.map((k) => {
          const r = rows?.[k];
          const live = !!r?.published;
          return (
            <button key={k} type="button" onClick={() => pick(k)} aria-current={k === page ? "page" : undefined} data-testid={`site-page-${k}`}
              className={`btn ${k === page ? "bg-gold-100 text-gold-900" : "border border-stone-200 bg-surface text-stone-700 hover:bg-stone-50"}`}>
              {PAGES[k].title}
              {live && <Check className="h-3.5 w-3.5 text-emerald-600" aria-label={t("onWebsite")} />}
            </button>
          );
        })}
      </nav>

      <section className="card space-y-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={`text-sm ${published ? "text-stone-600" : "text-amber-700"}`} data-testid="site-status">{rows ? status : <Loader2 className="h-4 w-4 animate-spin" />}</p>
          <p className="text-xs text-stone-500">{t("siteTokens")}</p>
        </div>

        <fieldset disabled={!rows || loadedPage !== page} className="space-y-5" data-testid="site-fields" data-ready={rows && loadedPage === page ? "" : undefined}>
        {def.fields.filter((f) => f.kind !== "hidden").map((f) => (
          <div key={f.key} className="space-y-1.5" data-testid={`site-field-${f.key}`}>
            {f.section && <h3 className="border-t border-stone-100 pt-5 text-base font-semibold text-stone-900" data-testid="site-section">{f.section}</h3>}
            <div className="label">{f.label}</div>
            {f.help && <p className="-mt-1 text-xs text-stone-500">{f.help}</p>}
            {f.kind === "maps" ? (
              <MapsField value={form[f.key]?.en ?? ""} pin={{ lat: form.lat?.en ?? "", lng: form.lng?.en ?? "" }}
                onChange={(v) => setField(f.key, "en", v)}
                onPlace={(p) => {
                  setForm((cur) => ({
                    ...cur,
                    placeName: { en: p.name || cur.placeName?.en || "", te: "" },
                    address: { en: p.address || cur.address?.en || "", te: "" },
                    lat: { en: p.lat === null ? "" : String(p.lat), te: "" },
                    lng: { en: p.lng === null ? "" : String(p.lng), te: "" },
                  }));
                  setDirty(true);
                  setMessage({ ok: true, text: t("mapsFetched") });
                }}
                onError={(text) => setMessage({ ok: false, text })} />
            ) : f.kind === "videoPin" ? (
              <VideoPinField value={form[f.key]?.en ?? ""} onChange={(id) => setField(f.key, "en", id)} picker={picker} reload={reloadPicker} />
            ) : f.kind === "shortPins" ? (
              <ShortPinsField value={form[f.key]?.en ?? ""} count={Number(form.shortsCount?.en) || 6} onChange={(v) => setField(f.key, "en", v)} picker={picker} reload={reloadPicker} />
            ) : f.kind === "embed" ? (
              <EmbedField value={form[f.key]?.en ?? ""} onChange={(raw) => {
                const m = raw.trim() ? parseEmbed(raw) : null;
                setForm((cur) => ({
                  ...cur,
                  [f.key]: { en: m ? m.src : raw, te: "" },
                  ...(m ? {
                    placeName: { en: cur.placeName?.en || m.name, te: "" },
                    lat: { en: m.lat === null ? cur.lat?.en ?? "" : String(m.lat), te: "" },
                    lng: { en: m.lng === null ? cur.lng?.en ?? "" : String(m.lng), te: "" },
                    cid: { en: m.cid || cur.cid?.en || "", te: "" },
                  } : {}),
                }));
                setDirty(true);
                if (m) setMessage({ ok: true, text: t("mapsEmbedRead") });
                else if (raw.trim()) setMessage({ ok: false, text: t("mapsEmbedBad") });
              }} />
            ) : f.kind === "image" ? (
              <PhotoField churchId={ready.church.id} name={`${page}-${f.key}`} label={f.label} value={form[f.key]?.en ?? ""}
                onChange={(url) => setField(f.key, "en", url)} onError={(text) => setMessage({ ok: false, text })} />
            ) : f.kind === "select" ? (
              <select className="input w-full sm:w-auto" value={form[f.key]?.en ?? ""} aria-label={f.label} onChange={(e) => setField(f.key, "en", e.target.value)} data-lang="en">
                {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : (() => {
              // English for page text; Telugu first for Bible verses (D-029); English with Telugu beside it on About (D-030).
              const langs: ("en" | "te")[] = f.kind === "verse" || f.kind === "verseRef" ? ["te", "en"] : isBilingual(f.kind) ? ["en", "te"] : ["en"];
              const single = ["line", "plain", "url", "verseRef", "biline"].includes(f.kind);
              return (
                <div className={`grid grid-cols-1 gap-2 ${langs.length > 1 ? "md:grid-cols-2" : ""}`}>
                  {langs.map((l) => {
                    const props = {
                      className: `input w-full ${l === "te" ? "font-[family-name:var(--font-telugu)]" : ""}`,
                      value: form[f.key]?.[l] ?? "",
                      lang: l,
                      "aria-label": langs.length > 1 ? `${f.label} (${t(l === "en" ? "inEnglish" : "inTelugu")})` : f.label,
                      placeholder: langs.length > 1 ? t(l === "en" ? "inEnglish" : "inTelugu") : f.kind === "url" ? "https://" : undefined,
                      "data-lang": l,
                    };
                    return single
                      ? <input key={l} {...props} type={f.kind === "url" ? "url" : "text"} onChange={(e) => setField(f.key, l, e.target.value)} />
                      : <textarea key={l} {...props} rows={Math.min(12, Math.max(3, (form[f.key]?.[l] ?? "").split("\n").length + 1))} onChange={(e) => setField(f.key, l, e.target.value)} />;
                  })}
                </div>
              );
            })()}
          </div>
        ))}
        </fieldset>

        {message && <p className={`rounded-lg px-3 py-2 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`} role={message.ok ? "status" : "alert"} data-testid="site-message">{message.text}</p>}
        {!can.publish && <p className="text-xs text-stone-500">{t("publishOnlyPublishers")}</p>}

        <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-4">
          <button className="btn-secondary" onClick={onSave} disabled={!!busy || !rows || loadedPage !== page} data-testid="site-save">{busy === "save" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{t("saveDraft")}</button>
          {page !== "site" && <button className="btn-secondary" onClick={onPreview} disabled={!!busy || !rows || loadedPage !== page} data-testid="site-preview"><Eye className="h-4 w-4" />{t("preview")}</button>}
          {can.publish && <button className="btn-primary" onClick={onPublish} disabled={!!busy || !rows || loadedPage !== page} data-testid="site-publish">{busy === "publish" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{t("publish")}</button>}
          <span className="flex-1" />
          <button className="btn-ghost" onClick={showHistory} data-testid="site-history"><History className="h-4 w-4" />{t("siteHistory")}</button>
          <button className="btn-ghost" onClick={onReset}><RotateCcw className="h-4 w-4" />{t("resetToStarting")}</button>
        </div>

        {history && (
          <div className="space-y-1.5 rounded-lg bg-stone-50 p-3 dark:bg-stone-900" data-testid="site-history-list">
            <div className="label">{t("siteHistory")}</div>
            {history.length === 0 && <p className="text-sm text-stone-500">{t("siteHistoryNone")}</p>}
            {history.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{new Date(r.published_at).toLocaleString()}</span>
                <button className="btn-ghost px-2 text-gold-700" onClick={() => loadVersion(r)}>{t("loadVersion")}</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-sm text-stone-500">{t("siteChurchInfo")}</p>
      <OnWebsiteLists canEdit={can.edit} />
    </div>
  );
}

/** Choose which sermons and notices the website lists (stored on each sermon / notice, synced as usual). */
function OnWebsiteLists({ canEdit }: { canEdit: boolean }) {
  const t = useT();
  const sermons = useLiveQuery(() => db.sermons.orderBy("date").reverse().toArray(), []);
  const notices = useLiveQuery(() => db.notices.where("churchId").equals(DEFAULT_CHURCH_ID).toArray(), []);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const id = setTimeout(() => setNow(Date.now()), 0); return () => clearTimeout(id); }, []);
  const active = useMemo(() => (now === null ? [] : (notices ?? []).filter((n) => noticeActive(n, now)).sort((a, b) => a.when.localeCompare(b.when))), [notices, now]);

  const box = "h-5 w-5 shrink-0 accent-amber-600";
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="card space-y-2 p-4" data-testid="site-sermons">
        <h2 className="font-semibold">{t("sermonsOnSite")}</h2>
        <p className="text-xs text-stone-500">{t("sermonsOnSiteHint")}</p>
        {sermons?.length === 0 && <p className="text-sm text-stone-500">{t("nothingYet")}</p>}
        <div className="max-h-96 space-y-1 overflow-y-auto">
          {sermons?.map((s) => (
            <label key={s.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-stone-50 dark:hover:bg-stone-900">
              <input type="checkbox" className={box} checked={!!s.onWebsite} disabled={!canEdit} onChange={(e) => saveSermon({ ...s, onWebsite: e.target.checked })} data-testid="site-sermon-toggle" />
              <span className="min-w-0 flex-1 truncate">{s.title || "—"}</span>
              <span className="shrink-0 text-xs text-stone-500">{s.date}</span>
            </label>
          ))}
        </div>
      </section>
      <section className="card space-y-2 p-4" data-testid="site-notices">
        <h2 className="font-semibold">{t("noticesOnSite")}</h2>
        <p className="text-xs text-stone-500">{t("noticesOnSiteHint")}</p>
        {now !== null && active.length === 0 && <p className="text-sm text-stone-500">{t("nothingYet")}</p>}
        <div className="max-h-96 space-y-1 overflow-y-auto">
          {active.map((n) => (
            <label key={n.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-stone-50 dark:hover:bg-stone-900">
              <input type="checkbox" className={box} checked={!!n.onWebsite} disabled={!canEdit}
                onChange={(e) => db.notices.put({ ...n, onWebsite: e.target.checked, updatedAt: Date.now() })} data-testid="site-notice-toggle" />
              <span className="min-w-0 flex-1 truncate">{n.title}</span>
              <span className="shrink-0 text-xs text-stone-500">{n.when.slice(0, 10)}</span>
            </label>
          ))}
        </div>
      </section>
    </div>
  );
}


/** Google Maps "Embed a map" code: pasted as HTML, kept as the map's address; a preview shows the map. */
function EmbedField({ value, onChange }: { value: string; onChange: (raw: string) => void }) {
  const t = useT();
  const ok = value.trim() ? parseEmbed(value) : null;
  return (
    <div className="space-y-2">
      <textarea className="input min-h-20 w-full font-mono text-xs" value={value} placeholder={'<iframe src="https://www.google.com/maps/embed?pb=…"></iframe>'}
        onChange={(e) => onChange(e.target.value)} aria-label={t("mapsEmbed")} data-lang="en" />
      {ok && (
        <iframe src={ok.src} title={t("mapsEmbed")} className="h-48 w-full rounded-xl border border-stone-200" loading="lazy" referrerPolicy="no-referrer-when-downgrade" data-testid="maps-embed-preview" />
      )}
    </div>
  );
}

/** Google Maps link of the venue (D-031): paste, Fetch, and the place's name, address and pin are filled in. */
function MapsField({ value, pin, onChange, onPlace, onError }: {
  value: string; pin: { lat: string; lng: string }; onChange: (v: string) => void; onPlace: (p: MapPlace) => void; onError: (message: string) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const fetchPlace = async () => {
    setBusy(true);
    try {
      const r = await resolveMapsLink(value);
      if (r.ok) onPlace(r.place);
      else onError(t(r.error === "not_maps" ? "mapsNotMaps" : r.error === "signed_out" ? "signInAgain" : "mapsUnreadable"));
    } catch {
      onError(t("mapsUnreadable"));
    } finally {
      setBusy(false);
    }
  };
  const hasPin = pin.lat && pin.lng;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <input type="url" className="input min-w-0 flex-1" value={value} placeholder="https://maps.app.goo.gl/…" onChange={(e) => onChange(e.target.value)} aria-label={t("mapsLink")} data-lang="en" />
        <button type="button" className="btn-secondary" onClick={fetchPlace} disabled={busy || !value.trim()} data-testid="maps-fetch">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}{t("mapsFetch")}
        </button>
      </div>
      {hasPin && (
        <a className="inline-flex items-center gap-1 text-xs text-gold-700 underline" href={mapsLinks({ lat: Number(pin.lat), lng: Number(pin.lng), query: "" }).open} target="_blank" rel="noopener noreferrer" data-testid="maps-pin">
          <MapPin className="h-3.5 w-3.5" />{t("mapsPin")} {Number(pin.lat).toFixed(5)}, {Number(pin.lng).toFixed(5)} ↗
        </a>
      )}
    </div>
  );
}
