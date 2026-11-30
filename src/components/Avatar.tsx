"use client";

import { useState } from "react";
import { initials } from "@/lib/session/profile";

/**
 * A person's photo (uploaded, else their Google picture), or their initials in capitals on a gold circle (D-023).
 * If a picture fails to load, the initials show instead. No referrer: Google picture links can refuse requests that send one.
 */
export function Avatar({ name, email = "", url, size = 32, className = "" }: { name: string; email?: string; url?: string | null; size?: number; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const text = initials(name, email);
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * (text.length > 1 ? 0.38 : 0.45))) };
  if (url && broken !== url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- signed storage URL, not an optimisable asset
      <img src={url} alt="" style={style} onError={() => setBroken(url)} data-testid="avatar-photo" referrerPolicy="no-referrer"
        className={`shrink-0 rounded-full object-cover ring-1 ring-gold-200 ${className}`} />
    );
  }
  return (
    <span aria-hidden style={style} data-testid="avatar-initials"
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full bg-gold-100 font-semibold leading-none text-gold-800 ring-1 ring-gold-200 ${className}`}>
      {text}
    </span>
  );
}
