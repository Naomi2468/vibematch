// Fixed counters only. Never include user input, account data or URL parameters.
export const countEnabled = location.origin === "https://vibematch-37y2.onrender.com"
  && !!import.meta.env.VITE_DEMO_DATA && import.meta.env.VITE_SPOTIFY_BETA !== "1";

export function count(event: "views" | "mixes" | "cards" | "x") {
  if (!countEnabled || navigator.doNotTrack === "1" ||
      (navigator as Navigator & {globalPrivacyControl?: boolean}).globalPrivacyControl) return;
  void fetch("https://countapi.mileshilliard.com/api/v1/hit/vibematch37y2_" + event, {
    credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer",
    keepalive: true, redirect: "error",
  }).catch(() => {});
}
