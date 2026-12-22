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

// The member card's desktop values alone (Figma 1007:3321), so it loads when a card draws it and not on every page. A Latin and Vietnamese subset.
export const beVietnamPro = localFont({
  src: "./fonts/be-vietnam-pro-semibold.woff2",
  weight: "600",
  variable: "--font-be-vietnam-pro",
  fallback: ["system-ui", "sans-serif"],
  preload: false,
});
