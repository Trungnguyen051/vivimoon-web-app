import localFont from "next/font/local";

// The kit sets everything at weight 400; Bold and the italics stay out until a screen uses them (#270).
export const utmAvo = localFont({
  src: "./fonts/utm-avo.ttf",
  weight: "400",
  variable: "--font-utm-avo",
  fallback: ["system-ui", "sans-serif"],
});

export const mightyWings = localFont({
  src: "./fonts/dfvn-mighty-wings.otf",
  weight: "400",
  variable: "--font-mighty-wings",
  fallback: ["Georgia", "serif"],
});
