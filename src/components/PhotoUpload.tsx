"use client";

import { useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useT } from "@/lib/i18n";
import { supabase } from "@/lib/supabase/client";

/** Shrinks a photo to at most `max` pixels on its longer side and saves it as JPEG (keeps uploads small). */
async function shrink(file: File, max = 2000): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read the photo"))), "image/jpeg", 0.85));
}

/** A public photo (website photos D-030, notice banners D-031): upload to "site-media/<church>/", preview, remove. */
export function PhotoUpload({ churchId, name, label, value, onChange, onError }: {
  churchId: string; name: string; label: string; value: string; onChange: (url: string) => void; onError: (message: string) => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const blob = await shrink(file);
      const path = `${churchId}/${name}-${crypto.randomUUID().slice(0, 8)}.jpg`;
      const sb = supabase();
      const { error } = await sb.storage.from("site-media").upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (error) throw error;
      onChange(sb.storage.from("site-media").getPublicUrl(path).data.publicUrl);
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-3" data-testid={`photo-${name}`}>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt={label} className="h-24 w-36 rounded-lg border border-stone-200 object-cover" data-testid="photo-preview" />
      ) : <div className="flex h-24 w-36 items-center justify-center rounded-lg border border-dashed border-stone-300 text-xs text-stone-400">{t("noPhoto")}</div>}
      <label className={`btn-secondary cursor-pointer ${busy ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}{value ? t("replacePhoto") : t("uploadPhoto")}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} data-testid="photo-input" />
      </label>
      {value && <button type="button" className="btn-ghost text-red-600" onClick={() => onChange("")}><X className="h-4 w-4" />{t("removePhoto")}</button>}
    </div>
  );
}
