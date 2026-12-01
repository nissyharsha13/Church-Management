import { formatReference } from "@/lib/bible/reference";
import type { DictKey, UILang } from "@/lib/i18n/dictionary";
import type { Scene } from "@/modules/presenter/protocol";
import type { Sermon } from "@/modules/sermons/types";

type T = (k: DictKey) => string;

const SCENE_KEY: Partial<Record<Scene["kind"], DictKey>> = {
  welcome: "welcomeScreen", ended: "sermonEnded", prayer: "prayer", offering: "offering", notices: "notices",
  title: "showTitle", camera: "camera", logo: "logo", blank: "blank",
};

/** A short name for what the screens show now, for the phone's bottom bar (D-025). */
export function sceneLabel(scene: Scene, t: T): string {
  if (scene.kind === "verse") {
    const part = scene.slideCount > 1 ? ` · ${t("slideOf").replace("{n}", String(scene.slideIndex + 1)).replace("{total}", String(scene.slideCount))}` : "";
    return `${scene.refPrimary}${part}`;
  }
  if (scene.kind === "media") return scene.title;
  const key = SCENE_KEY[scene.kind];
  return key ? t(key) : scene.kind;
}

/** What NEXT (→ / the clicker) will show, or null when there's nothing after. */
export function nextLabel(next: { cueId: string; slide: number | null } | null, sermon: Sermon, lang: UILang): string | null {
  if (!next) return null;
  const cue = sermon.verses.find((v) => v.id === next.cueId);
  if (!cue) return null;
  const ref = formatReference(cue.ref, lang);
  return next.slide != null ? `${ref} (${next.slide + 1})` : ref;
}
