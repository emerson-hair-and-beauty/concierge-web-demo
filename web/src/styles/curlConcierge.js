import { createTheme } from "@mui/material/styles";

// The Curl Concierge colours and fonts. They come from the Curl Concierge card
// for the Emerson pop-up: a pink background, dark ink, a slate accent, a serif
// for titles, and Inter for all other text.

export const BLUSH = "#F5E4DE"; // The page background
export const SURFACE = "#FFFBF9"; // Cards, bubbles, and fields on BLUSH
export const SURFACE_SOFT = "#FBEFEA"; // Panels inside a SURFACE card
export const INK = "#2B2725"; // Titles and main text
export const BODY_TEXT = "#4F4744";
// The small grey text. It has at least 4.5:1 contrast on every background in
// the flow: 5.3 on BLUSH, 6.4 on SURFACE, and 4.8 on a selected option card.
export const MUTED_TEXT = "#665B57";
export const SLATE = "#34403E"; // Buttons, selected items, and user bubbles
export const SLATE_DARK = "#26302E"; // The hover colour for SLATE
export const SLATE_TINT = "rgba(52, 64, 62, 0.07)"; // The background of a selected item
export const SLATE_TINT_STRONG = "rgba(52, 64, 62, 0.12)";
export const BORDER = "rgba(43, 39, 37, 0.12)";
export const BORDER_STRONG = "rgba(43, 39, 37, 0.24)";
export const RULE = "rgba(43, 39, 37, 0.35)";

export const SERIF = "var(--font-newsreader), Georgia, 'Times New Roman', serif";
export const SANS = '"Inter", system-ui, sans-serif';

// The question title on each profile builder step.
export const questionTitleSx = {
  fontFamily: SERIF,
  fontWeight: 500,
  color: INK,
  letterSpacing: "-0.01em",
  lineHeight: 1.2,
};

// The theme for the guest flow (AdvisorHome). Without it, MUI uses Roboto and
// its default blue for focus rings, progress bars, and spinners.
export const curlConciergeTheme = createTheme({
  palette: {
    primary: { main: SLATE, dark: SLATE_DARK, contrastText: "#FFFFFF" },
    text: { primary: INK, secondary: MUTED_TEXT },
    background: { default: BLUSH, paper: SURFACE },
    divider: BORDER,
  },
  typography: { fontFamily: SANS },
  shape: { borderRadius: 6 },
  components: {
    // MUI draws the placeholder at 42% opacity, which gives only 2.5:1 contrast.
    MuiInputBase: {
      styleOverrides: {
        input: { "&::placeholder": { color: MUTED_TEXT, opacity: 1 } },
      },
    },
  },
});
