import { BookOpen, Church, Cloud, Crown, DoorOpen, Flame, Grape, type LucideProps, Sparkles, Star, Sunrise, TreePalm, Wheat } from "lucide-react";
import type { MotifId } from "./themes";

/** A plain Latin cross (Lucide's "cross" is an equal-armed one), drawn like the Lucide icons. */
function LatinCross({ strokeWidth = 2, size, className, style, ...rest }: LucideProps) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={size ?? 24} height={size ?? 24} fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} {...(rest as object)}>
      <path d="M12 2.5v19M6.5 8h11" />
    </svg>
  );
}

const ICONS = {
  flame: Flame, star: Star, sparkles: Sparkles, crown: Crown, cross: LatinCross, palm: TreePalm, grape: Grape,
  door: DoorOpen, sunrise: Sunrise, cloud: Cloud, book: BookOpen, wheat: Wheat, church: Church,
} satisfies Record<MotifId, unknown>;

/** A festival's art (D-034). */
export function Motif({ id, ...props }: { id: MotifId } & LucideProps) {
  const Icon = ICONS[id];
  return <Icon aria-hidden {...props} />;
}
