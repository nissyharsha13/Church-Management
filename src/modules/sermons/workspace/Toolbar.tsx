"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Camera, ChevronUp, Circle, Flame, HandCoins, Keyboard, Languages, Layers, Megaphone, MonitorUp, Sparkles, Type } from "lucide-react";
import { db, DEFAULT_CHURCH_ID, noticeActive, type ChurchSettings } from "@/lib/db";
import { useT } from "@/lib/i18n";
import { TRANSLATION_BY_ID } from "@/lib/bible/translations";
import { TeluguConvert } from "@/components/TeluguConvert";
import { byWhen, noticeWhen } from "@/modules/notices/format";
import { PRAYER_TOPICS } from "@/modules/presenter/occasion";
import type { LanguageMode, NoticeItem } from "@/modules/presenter/protocol";
import type { Controller, ToolKind } from "@/modules/presenter/useController";
import type { Sermon } from "@/modules/sermons/types";

export type Menu = "prayer" | "notices" | "bible" | null;

export interface PrayerChoice { topic: { te: string; en: string }; leader: string }

/**
 * Screens as tools. Tap = show it; tap the active tool again = back to what
 * was on before. Tools with ▾ also open a sub-menu row (collapsible).
 */
export function Toolbar({ c, sermon, settings, menu, setMenu, prayer, setPrayer, showKeys, compact = false }: {
  c: Controller; sermon: Sermon; settings: ChurchSettings;
  menu: Menu; setMenu: (m: Menu) => void;
  prayer: PrayerChoice; setPrayer: (p: PrayerChoice) => void;
  showKeys: () => void;
  /** Phone (D-025): one row that scrolls sideways, larger touch targets, no keyboard help. */
  compact?: boolean;
}) {
  const t = useT();
  const { actions, state } = c;
  const k = state.scene.kind;
  const notices = useActiveNotices();
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const chosen = notices.filter((n) => picked ? picked.has(n.id) : true);

  const tool = (kind: ToolKind, show: () => void, opts: { menu?: Menu } = {}) => () => {
    const wasActive = k === kind;
    actions.toggleTool(kind, show);
    if (opts.menu !== undefined) setMenu(wasActive ? null : opts.menu);
  };
  const showPrayer = (p = prayer) => actions.prayer(p.topic, p.leader.trim());
  const showNotices = (items = chosen) => { if (items.length) actions.notices(items); };

  const btn = (active: boolean, open = false) =>
    `flex ${compact ? "min-h-12 min-w-[4.4rem] shrink-0 snap-start text-[13px] [@media(max-height:500px)]:min-h-10 [@media(max-height:500px)]:flex-row [@media(max-height:500px)]:gap-1.5" : "min-w-[4.6rem] text-sm"} flex-col items-center justify-center rounded-lg border px-2.5 py-1.5 font-semibold leading-tight transition ${
      open ? "border-stone-800 bg-stone-800 text-stone-50" : active ? "border-gold-500 bg-gold-100 text-gold-900" : "border-stone-200 bg-surface text-stone-700 hover:border-gold-400"
    }`;
  const small = (s: string) => <span className="text-[10px] font-medium opacity-70">{s}</span>;
  const p = TRANSLATION_BY_ID[sermon.primaryTranslation]?.abbr ?? "";
  const s2 = sermon.secondaryTranslation ? TRANSLATION_BY_ID[sermon.secondaryTranslation]?.abbr ?? "" : "";
  const langLabel = state.languageMode === "both" && s2 ? `${p} + ${s2}` : state.languageMode === "secondary" && s2 ? s2 : p;

  return (
    <div className="shrink-0 border-b border-stone-200 bg-stone-50" data-testid="toolbar">
      <div className={compact ? "flex snap-x items-center gap-1.5 overflow-x-auto px-3 py-2 [scrollbar-width:none]" : "flex flex-wrap items-center gap-1.5 px-3 py-2"} data-testid="tools-row">
        <button className={btn(k === "welcome")} onClick={tool("welcome", actions.welcome)} data-testid="btn-welcome"><Sparkles className="h-4 w-4" />{t("welcomeScreen")}</button>
        <button className={btn(k === "prayer", menu === "prayer")} onClick={tool("prayer", () => showPrayer(), { menu: "prayer" })} data-testid="btn-prayer" title="R"><Flame className="h-4 w-4" />{t("prayer")} ▾</button>
        <button className={btn(k === "offering")} onClick={tool("offering", () => actions.offering(settings.payment))} data-testid="btn-offering"><HandCoins className="h-4 w-4" />{t("offering")}</button>
        <button className={btn(k === "notices", menu === "notices")} data-testid="btn-notices"
          onClick={() => {
            if (k === "notices") { actions.toggleTool("notices", () => {}); setMenu(null); return; }
            setMenu("notices");
            if (chosen.length) actions.toggleTool("notices", () => showNotices());
          }}>
          <Megaphone className="h-4 w-4" />{t("notices")} ▾{small(`${notices.length}`)}
        </button>
        <button className={btn(k === "title")} onClick={tool("title", actions.title)} title="T"><Type className="h-4 w-4" />{t("showTitle")}</button>
        <button className={btn(k === "camera")} onClick={tool("camera", actions.camera)} data-testid="btn-camera" title="C"><Camera className="h-4 w-4" />{t("camera")}</button>
        <button className={btn(k === "logo")} onClick={tool("logo", actions.logo)} title="L"><span className="text-base leading-4">✝</span>{t("logo")}</button>
        <button className={btn(k === "blank")} onClick={tool("blank", actions.blank)} data-testid="btn-blank" title="B"><Circle className="h-4 w-4 fill-current" />{t("blank")}</button>
        <span className="mx-1 h-9 w-px shrink-0 bg-stone-200" />
        <button className={btn(false, menu === "bible")} onClick={() => setMenu(menu === "bible" ? null : "bible")} data-testid="btn-bible"><Languages className="h-4 w-4" />{t("bible")} ▾{small(langLabel)}</button>
        <div className={`${btn(false)} flex-row gap-1`} title={t("textSize")}>
          <button className="min-h-8 rounded px-2 hover:bg-stone-100" onClick={() => actions.setFontScale(state.fontScale - 0.1)} aria-label="Smaller text">A−</button>
          <span className="w-9 text-center text-xs tabular-nums">{Math.round(state.fontScale * 100)}%</span>
          <button className="min-h-8 rounded px-2 hover:bg-stone-100" onClick={() => actions.setFontScale(state.fontScale + 0.1)} aria-label="Larger text">A+</button>
        </div>
        <button className={btn(state.overlayOnCamera)} onClick={() => actions.setOverlay(!state.overlayOnCamera)} title={t("overlayOnCamera")} data-testid="btn-overlay">
          <Layers className="h-4 w-4" />{t("overlay")}{small(state.overlayOnCamera ? t("onCamera") : t("fullScreen"))}
        </button>
        {!compact && <>
          <span className="flex-1" />
          <button className="rounded-lg p-2 text-stone-500 hover:bg-stone-100" onClick={showKeys} title={t("shortcuts")}><Keyboard className="h-5 w-5" /></button>
        </>}
      </div>

      {menu === "prayer" && (
        <SubMenu onClose={() => setMenu(null)}>
          <span className="label mb-0">{t("prayerTopic")}</span>
          {PRAYER_TOPICS.map((tp) => {
            const on = k === "prayer" && prayer.topic.te === tp.te && prayer.topic.en === tp.en;
            return (
              <button key={tp.en || "none"} className={`rounded-full border px-2.5 py-0.5 text-sm ${on ? "border-red-500 bg-red-50 font-semibold text-red-700" : "border-stone-200 bg-surface hover:border-gold-400"}`} data-testid="prayer-topic"
                onClick={() => { const next = { ...prayer, topic: tp }; setPrayer(next); showPrayer(next); }}>
                {tp.te ? `${tp.te} · ${tp.en}` : t("noTopic")}
              </button>
            );
          })}
          <input className="min-w-44 flex-1 rounded-lg border border-stone-200 bg-surface px-2 py-1 text-sm" placeholder={t("customPrayerTopic")}
            value={prayer.topic.te || prayer.topic.en} aria-label={t("customPrayerTopic")}
            onChange={(e) => setPrayer({ ...prayer, topic: /[ఀ-౿]/.test(e.target.value) ? { te: e.target.value, en: "" } : { te: "", en: e.target.value } })}
            onKeyDown={(e) => e.key === "Enter" && showPrayer()} />
          <TeluguConvert value={prayer.topic.te || prayer.topic.en} onChange={(v) => setPrayer({ ...prayer, topic: { te: v, en: "" } })} />
          <label className="flex items-center gap-1.5 text-xs text-stone-500">{t("prayerLeader")}
            <input className="w-44 rounded-lg border border-stone-200 bg-surface px-2 py-1 text-sm text-stone-800" value={prayer.leader} onChange={(e) => setPrayer({ ...prayer, leader: e.target.value })} onKeyDown={(e) => e.key === "Enter" && showPrayer()} />
          </label>
          <button className="btn-primary py-1" onClick={() => showPrayer()} data-testid="prayer-show"><MonitorUp className="h-4 w-4" />{t("showOnScreen")}</button>
        </SubMenu>
      )}

      {menu === "notices" && (
        <SubMenu onClose={() => setMenu(null)}>
          <span className="label mb-0">{t("notices")}</span>
          {notices.length === 0 && <span className="text-sm text-stone-500">{t("noNotices")} <Link className="text-gold-700 underline" href="/app/notices">{t("notices")}</Link></span>}
          {notices.map((n) => {
            const on = picked ? picked.has(n.id) : true;
            return (
              <label key={n.id} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-sm ${on ? "border-gold-500 bg-gold-50" : "border-stone-200 bg-surface text-stone-500"}`} data-testid="notice-pick">
                <input type="checkbox" checked={on} onChange={(e) => {
                  const next = new Set(picked ?? notices.map((x) => x.id));
                  if (e.target.checked) next.add(n.id); else next.delete(n.id);
                  setPicked(next);
                  if (k === "notices") showNotices(notices.filter((x) => next.has(x.id)));
                }} />
                {n.titleTe || n.title}{n.whenLabel && <span className="text-xs text-stone-500">· {n.whenLabel}</span>}
              </label>
            );
          })}
          {notices.length > 0 && <button className="btn-primary py-1" disabled={!chosen.length} onClick={() => showNotices()} data-testid="notices-show"><MonitorUp className="h-4 w-4" />{t("showOnScreen")}</button>}
          <Link className="text-xs text-gold-700 underline" href="/app/notices">{t("manageNotices")}</Link>
        </SubMenu>
      )}

      {menu === "bible" && (
        <SubMenu onClose={() => setMenu(null)}>
          <span className="label mb-0">{t("bible")}</span>
          {(s2 ? (["both", "primary", "secondary"] as LanguageMode[]) : (["primary"] as LanguageMode[])).map((m) => (
            <button key={m} onClick={() => actions.setLanguageMode(m)} data-testid={`lang-${m}`}
              className={`rounded-full border px-3 py-0.5 text-sm ${state.languageMode === m ? "border-gold-500 bg-gold-100 font-semibold text-gold-900" : "border-stone-200 bg-surface hover:border-gold-400"}`}>
              {m === "both" ? `${t("both")} (${p} + ${s2})` : m === "primary" ? p : s2}
            </button>
          ))}
        </SubMenu>
      )}
    </div>
  );
}

function SubMenu({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const t = useT();
  return (
    <div className="flex max-h-[40dvh] flex-wrap items-center gap-2 overflow-y-auto border-t border-stone-200 bg-amber-50/60 px-4 py-2" data-testid="tool-submenu">
      {children}
      <span className="flex-1" />
      <button className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-stone-500 hover:bg-stone-100" onClick={onClose}><ChevronUp className="h-3.5 w-3.5" />{t("collapse")}</button>
    </div>
  );
}

/** Active notices (until their date passes), as screen items. */
function useActiveNotices(): NoticeItem[] {
  const all = useLiveQuery(() => db.notices.where("churchId").equals(DEFAULT_CHURCH_ID).toArray(), []);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { const id = setTimeout(() => setNow(Date.now()), 0); return () => clearTimeout(id); }, []);
  if (!all || now === null) return [];
  return all.filter((n) => noticeActive(n, now)).sort(byWhen)
    .map((n) => ({ id: n.id, title: n.title, titleTe: n.titleTe, details: n.details, whenLabel: noticeWhen(n) }));
}
