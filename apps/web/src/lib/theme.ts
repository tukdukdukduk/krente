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
    name: "Forest & Bone (Light)",
    mode: "light",
    variables: {
      background: "40 20% 97%",
      foreground: "160 30% 12%",
      card: "40 30% 99%",
      "card-foreground": "160 30% 12%",
      popover: "40 30% 99%",
      "popover-foreground": "160 30% 12%",
      primary: "160 50% 20%",
      "primary-foreground": "40 20% 97%",
      secondary: "40 15% 90%",
      "secondary-foreground": "160 30% 12%",
      muted: "40 10% 90%",
      "muted-foreground": "160 10% 40%",
      accent: "30 70% 50%",
      "accent-foreground": "40 20% 97%",
      destructive: "0 70% 40%",
      "destructive-foreground": "40 20% 97%",
      border: "40 15% 85%",
      input: "40 15% 85%",
      ring: "160 50% 20%"
    }
  },
  {
    id: "default-dark",
    name: "Forest & Bone (Dark)",
    mode: "dark",
    variables: {
      background: "160 20% 10%",
      foreground: "40 20% 97%",
      card: "160 20% 13%",
      "card-foreground": "40 20% 97%",
      popover: "160 20% 13%",
      "popover-foreground": "40 20% 97%",
      primary: "160 40% 40%",
      "primary-foreground": "160 20% 10%",
      secondary: "160 15% 20%",
      "secondary-foreground": "40 20% 97%",
      muted: "160 15% 20%",
      "muted-foreground": "160 10% 65%",
      accent: "30 70% 50%",
      "accent-foreground": "160 20% 10%",
      destructive: "0 60% 45%",
      "destructive-foreground": "40 20% 97%",
      border: "160 15% 20%",
      input: "160 15% 20%",
      ring: "160 40% 40%"
    }
  },
  {
    id: "midnight-blue",
    name: "Midnight Blue",
    mode: "dark",
    variables: {
      background: "222 47% 11%",
      foreground: "210 40% 98%",
      card: "222 47% 15%",
      "card-foreground": "210 40% 98%",
      popover: "222 47% 15%",
      "popover-foreground": "210 40% 98%",
      primary: "217 91% 60%",
      "primary-foreground": "222 47% 11%",
      secondary: "217 32% 17%",
      "secondary-foreground": "210 40% 98%",
      muted: "217 32% 17%",
      "muted-foreground": "215 20% 65%",
      accent: "217 91% 60%",
      "accent-foreground": "222 47% 11%",
      destructive: "0 62.8% 30.6%",
      "destructive-foreground": "210 40% 98%",
      border: "217 32% 17%",
      input: "217 32% 17%",
      ring: "224 76% 48%"
    }
  },
  {
    id: "sunset-glow",
    name: "Sunset Glow",
    mode: "light",
    variables: {
      background: "0 0% 100%",
      foreground: "20 14% 4%",
      card: "0 0% 100%",
      "card-foreground": "20 14% 4%",
      popover: "0 0% 100%",
      "popover-foreground": "20 14% 4%",
      primary: "24 9.8% 10%",
      "primary-foreground": "60 9.1% 97.8%",
      secondary: "60 4.8% 95.9%",
      "secondary-foreground": "24 9.8% 10%",
      muted: "60 4.8% 95.9%",
      "muted-foreground": "25 5.3% 44.7%",
      accent: "12 76% 61%",
      "accent-foreground": "60 9.1% 97.8%",
      destructive: "0 84.2% 60.2%",
      "destructive-foreground": "60 9.1% 97.8%",
      border: "20 5.9% 90%",
      input: "20 5.9% 90%",
      ring: "24 9.8% 10%"
    }
  },
  {
    id: "amoled-black",
    name: "AMOLED Black",
    mode: "dark",
    variables: {
      background: "0 0% 0%",
      foreground: "0 0% 98%",
      card: "0 0% 4%",
      "card-foreground": "0 0% 98%",
      popover: "0 0% 4%",
      "popover-foreground": "0 0% 98%",
      primary: "0 0% 98%",
      "primary-foreground": "0 0% 0%",
      secondary: "0 0% 12%",
      "secondary-foreground": "0 0% 98%",
      muted: "0 0% 12%",
      "muted-foreground": "0 0% 63%",
      accent: "0 0% 12%",
      "accent-foreground": "0 0% 98%",
      destructive: "0 62.8% 30.6%",
      "destructive-foreground": "0 0% 98%",
      border: "0 0% 12%",
      input: "0 0% 12%",
      ring: "0 0% 98%"
    }
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk Neon",
    mode: "dark",
    variables: {
      background: "280 40% 10%",
      foreground: "300 20% 95%",
      card: "280 40% 14%",
      "card-foreground": "300 20% 95%",
      popover: "280 40% 14%",
      "popover-foreground": "300 20% 95%",
      primary: "315 100% 50%",
      "primary-foreground": "280 40% 10%",
      secondary: "185 100% 50%",
      "secondary-foreground": "280 40% 10%",
      muted: "280 30% 20%",
      "muted-foreground": "300 10% 70%",
      accent: "45 100% 50%",
      "accent-foreground": "280 40% 10%",
      destructive: "0 100% 50%",
      "destructive-foreground": "0 0% 100%",
      border: "315 50% 30%",
      input: "280 30% 20%",
      ring: "315 100% 50%"
    }
  },
  {
    id: "nordic-ice",
    name: "Nordic Ice",
    mode: "light",
    variables: {
      background: "210 33% 99%",
      foreground: "214 32% 19%",
      card: "0 0% 100%",
      "card-foreground": "214 32% 19%",
      popover: "0 0% 100%",
      "popover-foreground": "214 32% 19%",
      primary: "221 83% 53%",
      "primary-foreground": "210 40% 98%",
      secondary: "210 40% 96%",
      "secondary-foreground": "222 47% 11%",
      muted: "210 40% 96%",
      "muted-foreground": "215 16% 47%",
      accent: "210 40% 96%",
      "accent-foreground": "222 47% 11%",
      destructive: "0 84% 60%",
      "destructive-foreground": "210 40% 98%",
      border: "214 32% 91%",
      input: "214 32% 91%",
      ring: "221 83% 53%"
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
