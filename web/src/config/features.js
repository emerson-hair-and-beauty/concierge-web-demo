// When ADVISOR_ONLY is true, the app shows only the advisor chat:
// - "/" shows a clear welcome screen, then the full-page advisor chat (no sign-in).
// - src/proxy.js sends all other pages to "/".
// - The PWA install prompt does not show.
// Set it to false to show the full app again. The API routes work in both modes.
export const ADVISOR_ONLY = true;

// Optional Discovery Box shop link shown below product recommendations when set.
export const DISCOVERY_BOX_URL = process.env.NEXT_PUBLIC_DISCOVERY_BOX_URL || "";

