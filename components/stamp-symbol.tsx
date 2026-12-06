import { Coffee, Flower2, Heart, PawPrint, Scissors, Star } from "lucide-react";
import { resolveStampIconKey, type StampIconKey } from "@/lib/stamp-icons";

const symbols = {
  scissors: Scissors,
  coffee: Coffee,
  flower: Flower2,
  star: Star,
  heart: Heart,
  paw: PawPrint,
};

export function StampSymbol({
  iconKey,
  size = 20,
  strokeWidth = 2,
}: {
  iconKey?: StampIconKey | string | null;
  size?: number;
  strokeWidth?: number;
}) {
  const Icon = symbols[resolveStampIconKey(iconKey)];
  return <Icon aria-hidden="true" size={size} strokeWidth={strokeWidth} />;
}
