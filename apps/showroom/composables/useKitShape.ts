import { computed } from "vue";
import { useResolvedRadius, type ModoRadius } from "mood-ui";

/**
 * The corners of the kit landing's hand-made pieces (panels, cards, tiles, pills), taken from the provider's radius so the
 * radius picker reshapes them like it does the library's own components. The class strings are written out whole so
 * Tailwind sees them.
 */
const PANEL: Record<ModoRadius, string> = {
  none: "rounded-none",
  small: "rounded-xl",
  medium: "rounded-3xl",
  large: "rounded-[2rem]",
  full: "rounded-[2.5rem]",
};
const PANEL_TOP: Record<ModoRadius, string> = {
  none: "rounded-t-none",
  small: "rounded-t-xl",
  medium: "rounded-t-3xl",
  large: "rounded-t-[2rem]",
  full: "rounded-t-[2.5rem]",
};
const INNER_TOP: Record<ModoRadius, string> = {
  none: "rounded-t-none",
  small: "rounded-t-lg",
  medium: "rounded-t-2xl",
  large: "rounded-t-3xl",
  full: "rounded-t-[2rem]",
};
const CARD: Record<ModoRadius, string> = {
  none: "rounded-none",
  small: "rounded-lg",
  medium: "rounded-2xl",
  large: "rounded-3xl",
  full: "rounded-[2rem]",
};
const TILE: Record<ModoRadius, string> = {
  none: "rounded-none",
  small: "rounded-md",
  medium: "rounded-xl",
  large: "rounded-2xl",
  full: "rounded-full",
};
const PILL: Record<ModoRadius, string> = {
  none: "rounded-none",
  small: "rounded-md",
  medium: "rounded-lg",
  large: "rounded-xl",
  full: "rounded-full",
};
/**
 * The landing mockups' corners in rem (they are zoomed with their card), mirroring mood-ui: [Card's, PopoverPanel's, Badge's],
 * for the main surface, a floating accent and a small piece.
 */
const MOCK: Record<ModoRadius, [string, string, string]> = {
  none: ["0", "0", "0"],
  small: [".25rem", ".25rem", ".25rem"],
  medium: [".5rem", ".375rem", ".375rem"],
  large: [".75rem", ".75rem", ".5rem"],
  full: ["1.5rem", "1rem", "999px"],
};

export function useKitShape() {
  const radius = useResolvedRadius(() => undefined);
  return {
    panel: computed(() => PANEL[radius.value]),
    panelTop: computed(() => PANEL_TOP[radius.value]),
    innerTop: computed(() => INNER_TOP[radius.value]),
    card: computed(() => CARD[radius.value]),
    tile: computed(() => TILE[radius.value]),
    pill: computed(() => PILL[radius.value]),
    mockVars: computed(() => {
      const [r, f, sm] = MOCK[radius.value];
      return { "--k-r": r, "--k-f": f, "--k-s": sm };
    }),
  };
}
