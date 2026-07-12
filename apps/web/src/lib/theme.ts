export type AppTheme = {
  id: string;
  name: string;
  mode: "light" | "dark";
  variables: {
    background: string;
    foreground: string;
    card: string;
    "card-foreground": string;
    popover: string;
    "popover-foreground": string;
    primary: string;
    "primary-foreground": string;
    secondary: string;
    "secondary-foreground": string;
    muted: string;
    "muted-foreground": string;
    accent: string;
    "accent-foreground": string;
    destructive: string;
    "destructive-foreground": string;
    border: string;
    input: string;
    ring: string;
  };
};

export const predefinedThemes: AppTheme[] = [
  {
    id: "default-light",
    name: "Studio Bone",
    mode: "light",
    variables: {
      background: "48 31.25% 93.73%",
      foreground: "161.05 37.25% 10%",
      card: "51.43 100% 98.63%",
      "card-foreground": "161.05 37.25% 10%",
      popover: "51.43 100% 98.63%",
      "popover-foreground": "161.05 37.25% 10%",
      primary: "162 58.82% 20%",
      "primary-foreground": "51.43 100% 98.63%",
      secondary: "113 15% 89%",
      "secondary-foreground": "161.05 37.25% 10%",
      muted: "53 14% 90%",
      "muted-foreground": "152 7.18% 40.98%",
      accent: "71.16 81.13% 68.82%",
      "accent-foreground": "168 76.92% 5.1%",
      destructive: "0 52.94% 46.67%",
      "destructive-foreground": "51.43 100% 98.63%",
      border: "53.33 10.11% 82.55%",
      input: "53.33 10.11% 82.55%",
      ring: "162 58.82% 20%"
    }
  },
  {
    id: "mineral-desk",
    name: "Mineral Desk",
    mode: "light",
    variables: {
      background: "112.5 21.05% 92.55%",
      foreground: "161.05 37.25% 10%",
      card: "85.71 46.67% 97.06%",
      "card-foreground": "161.05 37.25% 10%",
      popover: "85.71 46.67% 97.06%",
      "popover-foreground": "161.05 37.25% 10%",
      primary: "162 58.82% 20%",
      "primary-foreground": "51.43 100% 98.63%",
      secondary: "120 20.69% 88.63%",
      "secondary-foreground": "161.05 37.25% 10%",
      muted: "114 19.23% 89.8%",
      "muted-foreground": "154.29 11.6% 35.49%",
      accent: "71.16 81.13% 68.82%",
      "accent-foreground": "168 76.92% 5.1%",
      destructive: "0 52.94% 46.67%",
      "destructive-foreground": "51.43 100% 98.63%",
      border: "129.23 13.4% 80.98%",
      input: "129.23 13.4% 80.98%",
      ring: "162 58.82% 20%"
    }
  },
  {
    id: "default-dark",
    name: "Forest Night",
    mode: "dark",
    variables: {
      background: "168 76.92% 5.1%",
      foreground: "48 31.25% 93.73%",
      card: "163.9 65.08% 12.35%",
      "card-foreground": "48 31.25% 93.73%",
      popover: "163.9 65.08% 12.35%",
      "popover-foreground": "48 31.25% 93.73%",
      primary: "71.16 81.13% 68.82%",
      "primary-foreground": "168 76.92% 5.1%",
      secondary: "162 58.82% 20%",
      "secondary-foreground": "48 31.25% 93.73%",
      muted: "163.64 55% 15.69%",
      "muted-foreground": "148.16 39.2% 75.49%",
      accent: "71.16 81.13% 68.82%",
      "accent-foreground": "168 76.92% 5.1%",
      destructive: "0 52.94% 46.67%",
      "destructive-foreground": "51.43 100% 98.63%",
      border: "163.02 47.75% 21.76%",
      input: "163.02 47.75% 21.76%",
      ring: "71.16 81.13% 68.82%"
    }
  },
  {
    id: "deep-moss",
    name: "Deep Moss",
    mode: "dark",
    variables: {
      background: "164.52 58.49% 10.39%",
      foreground: "48 31.25% 93.73%",
      card: "164.62 52% 14.71%",
      "card-foreground": "48 31.25% 93.73%",
      popover: "164.62 52% 14.71%",
      "popover-foreground": "48 31.25% 93.73%",
      primary: "70.21 87.04% 78.82%",
      "primary-foreground": "168 76.92% 5.1%",
      secondary: "163.04 46% 19.61%",
      "secondary-foreground": "48 31.25% 93.73%",
      muted: "163.78 43.53% 16.67%",
      "muted-foreground": "150 22.54% 72.16%",
      accent: "71.16 81.13% 68.82%",
      "accent-foreground": "168 76.92% 5.1%",
      destructive: "0 52.94% 46.67%",
      "destructive-foreground": "51.43 100% 98.63%",
      border: "160.47 33.33% 25.29%",
      input: "160.47 33.33% 25.29%",
      ring: "71.16 81.13% 68.82%"
    }
  }
];

export function hexToHslString(hex: string): string {
  hex = hex.replace(/^#/, "");
  if (hex.length === 3) {
    hex = hex.split("").map((c) => c + c).join("");
  }

  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function hslStringToHex(hslString: string): string {
  // Expected input: "160 50% 20%"
  const parts = hslString.split(" ");
  if (parts.length !== 3) return "#000000";

  const h = parseFloat(parts[0]) / 360;
  const s = parseFloat(parts[1].replace("%", "")) / 100;
  const l = parseFloat(parts[2].replace("%", "")) / 100;

  let r, g, b;

  if (s === 0) {
    r = g = b = l;
  } else {
    const hue2rgb = (p: number, q: number, t: number) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };

    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }

  const toHex = (x: number) => {
    const hex = Math.round(x * 255).toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
