import { BookOpen, Church, Cloud, Crown, Cross, DoorOpen, Flame, Grape, type LucideProps, Sparkles, Star, Sunrise, TreePalm, Wheat } from "lucide-react";
import type { MotifId } from "./themes";

const ICONS = {
  flame: Flame, star: Star, sparkles: Sparkles, crown: Crown, cross: Cross, palm: TreePalm, grape: Grape,
  door: DoorOpen, sunrise: Sunrise, cloud: Cloud, book: BookOpen, wheat: Wheat, church: Church,
} satisfies Record<MotifId, unknown>;

/** A festival's art (D-034). */
export function Motif({ id, ...props }: { id: MotifId } & LucideProps) {
  const Icon = ICONS[id];
  return <Icon aria-hidden {...props} />;
}
