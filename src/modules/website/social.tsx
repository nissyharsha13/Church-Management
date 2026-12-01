import { siFacebook, siInstagram, siWhatsapp, siX, siYoutube, type SimpleIcon } from "simple-icons";
import { withDefaults } from "./content";
import type { SiteData } from "./types";

/** The church's social media channels (Website tab → Whole website), with YouTube from Settings when left empty. */
export function socialLinks(site: SiteData): { key: string; label: string; href: string; icon: SimpleIcon }[] {
  const s = withDefaults("site", site.pages.site);
  const url = (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : "");
  const youtube = url(s.youtube.en) || site.church.youtube?.url || url(site.church.youtubeUrl);
  return [
    { key: "youtube", label: "YouTube", href: youtube, icon: siYoutube },
    { key: "facebook", label: "Facebook", href: url(s.facebook.en), icon: siFacebook },
    { key: "instagram", label: "Instagram", href: url(s.instagram.en), icon: siInstagram },
    { key: "whatsapp", label: "WhatsApp", href: url(s.whatsapp.en), icon: siWhatsapp },
    { key: "x", label: "X", href: url(s.x.en), icon: siX },
  ].filter((l) => l.href);
}

export function BrandIcon({ icon, className = "h-5 w-5" }: { icon: SimpleIcon; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d={icon.path} /></svg>;
}

/** Round icon buttons for the footer. */
export function SocialLinks({ site, className = "" }: { site: SiteData; className?: string }) {
  const links = socialLinks(site);
  if (!links.length) return null;
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} aria-label="Follow us" data-testid="site-social">
      {links.map((l) => (
        <li key={l.key}>
          <a href={l.href} target="_blank" rel="noopener" aria-label={l.label} title={l.label}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-navy-700 text-navy-100 transition-colors hover:border-brass-300 hover:text-brass-300">
            <BrandIcon icon={l.icon} className="h-[18px] w-[18px]" />
          </a>
        </li>
      ))}
    </ul>
  );
}
