// Colours shared by every card. They come from the README's banner and 3D contribution graph.
export const themes = {
  dark: {
    card: "#0a1419",
    border: "#16303a",
    tile: "#0f1d24",
    text: "#e3fafc",
    muted: "#8fb0b8",
    accent: "#66d9e8",
    violet: "#b197fc",
    squares: ["#10242b", "#0b4a57", "#0b7285", "#15aabf", "#66d9e8"], // empty to full
    portrait: ["#0d5260", "#0f7f93", "#15aabf", "#66d9e8", "#d6fbff"], // dark hair to bright skin
    // The languages card names these and adds up the rest as "Other". Neighbours in the card stay easy to
    // tell apart with colour blindness, so check that again before changing or reordering them.
    languages: {
      TypeScript: "#338ced",
      Rust: "#e24d8b",
      JavaScript: "#d28e05",
      Dart: "#00a888",
      Shell: "#e76624",
      Python: "#9887ef",
      PHP: "#eb6263",
    },
    other: "#5c7a83",
  },
  light: {
    card: "#f1fbfc",
    border: "#cdebef",
    tile: "#e3f5f7",
    text: "#0b2b33",
    muted: "#4b6b73",
    accent: "#0b7285",
    violet: "#6741d9",
    squares: ["#dcf0f3", "#99e9f2", "#3bc9db", "#1098ad", "#0b7285"],
    portrait: ["#07343e", "#0b7285", "#1098ad", "#66d9e8", "#b5eff7"],
    languages: {
      TypeScript: "#257de0",
      Rust: "#ee7fac",
      JavaScript: "#f2a600",
      Dart: "#00b894",
      Shell: "#f47230",
      Python: "#6a4ce2",
      PHP: "#ec4647",
    },
    other: "#7d979e",
  },
};

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Colour at position t (0 to 1) along a list of evenly spaced stops.
export function ramp(stops, t) {
  const at = Math.min(t * (stops.length - 1), stops.length - 1 - 1e-9);
  const [a, b] = [channels(stops[Math.floor(at)]), channels(stops[Math.floor(at) + 1])];
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * (at % 1)).toString(16).padStart(2, "0")).join("");
}

// WCAG contrast ratio between two colours.
export function contrast(first, second) {
  const luminance = (hex) => {
    const [r, g, b] = channels(hex).map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}
