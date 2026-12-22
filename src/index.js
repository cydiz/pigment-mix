/**
 * pigment-mix — Zero-dependency subtractive paint mixing, RGB & OKLab
 * blending, and CIEDE2000 perceptual color scoring.
 *
 * Extracted from the core color engine behind https://colormixing.co/
 * MIT License
 */

export const STUDIO_PALETTE = Object.freeze({
  red: "#D62F2F",
  yellow: "#F5C518",
  blue: "#1F4E9E",
  white: "#FFFFFF",
  black: "#1C1A19"
});

const GREEN_CONTROL = [70, 128.5, 117];
const VIOLET_CONTROL = [130, 62, 155];
const RAD = Math.PI / 180;

const unit = (x) => Math.min(1, Math.max(0, x));

/**
 * Parse a #RRGGBB hex string into an [r, g, b] byte tuple (0–255).
 * @param {string} hex
 * @returns {[number, number, number]}
 */
export function hexToRgb(hex) {
  if (typeof hex !== "string" || !/^#[0-9a-f]{6}$/i.test(hex)) {
    throw new TypeError(`Expected a #RRGGBB color, received: ${String(hex)}`);
  }
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

/**
 * Format an [r, g, b] channel array (0–255) as an uppercase #RRGGBB hex string.
 * @param {[number, number, number]} channels
 * @returns {string}
 */
export function rgbToHex(channels) {
  return (
    "#" +
    channels
      .map((v) =>
        Math.round(Math.min(255, Math.max(0, v)) + 1e-10)
          .toString(16)
          .padStart(2, "0")
      )
      .join("")
      .toUpperCase()
  );
}

function normalizeWeights(colors, parts) {
  if (!Array.isArray(colors) || !Array.isArray(parts) || colors.length !== parts.length) {
    throw new RangeError("Expected one numeric weight per color");
  }
  const weights = parts.map((n) => (Number.isFinite(+n) ? Math.max(0, +n) : 0));
  const total = weights.reduce((a, b) => a + b, 0);
  return { weights, total };
}

/**
 * Subtractive-inspired pigment mix using quadratic blue+yellow (green) and
 * blue+red (violet) control pulls, so physical paint combinations avoid gray.
 *
 * @param {string[]} colors Array of #RRGGBB hex strings
 * @param {number[]} parts Matching positive weights
 * @returns {string} Mixed #RRGGBB hex color
 */
export function mixPaint(colors, parts) {
  const { weights, total } = normalizeWeights(colors, parts);
  if (!total) return "#FFFFFF";

  const mean = [0, 0, 0];
  let red = 0;
  let yellow = 0;
  let blue = 0;

  for (let i = 0; i < colors.length; i++) {
    if (!weights[i]) continue;
    const [r, g, b] = hexToRgb(colors[i]);
    const y = unit((Math.min(r, g) - b) / 170);
    const w = weights[i] / total;
    red += w * (1 - y) * unit((r - Math.max(g, b)) / 165);
    yellow += w * y;
    blue += w * unit((b - Math.max(r, g)) / 80);
    mean[0] += w * r;
    mean[1] += w * g;
    mean[2] += w * b;
  }

  const green = 2 * blue * yellow;
  const violet = 2 * blue * red;

  return rgbToHex([
    mean[0] * (1 - green - violet) + green * GREEN_CONTROL[0] + violet * VIOLET_CONTROL[0],
    mean[1] * (1 - green - violet) + green * GREEN_CONTROL[1] + violet * VIOLET_CONTROL[1],
    mean[2] * (1 - green - violet) + green * GREEN_CONTROL[2] + violet * VIOLET_CONTROL[2]
  ]);
}

/**
 * Standard weighted sRGB channel average.
 * @param {string[]} colors
 * @param {number[]} parts
 * @returns {string}
 */
export function mixRgb(colors, parts) {
  const { weights, total } = normalizeWeights(colors, parts);
  if (!total) return "#FFFFFF";

  const mean = [0, 0, 0];
  for (let i = 0; i < colors.length; i++) {
    if (!weights[i]) continue;
    const w = weights[i] / total;
    const [r, g, b] = hexToRgb(colors[i]);
    mean[0] += w * r;
    mean[1] += w * g;
    mean[2] += w * b;
  }
  return rgbToHex(mean);
}

function srgbByteToLinear(byte) {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function linearToSrgbByte(c) {
  const clamped = unit(c);
  return (clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * clamped ** (1 / 2.4) - 0.055) * 255;
}

/**
 * Convert #RRGGBB to Björn Ottosson's OKLab [L, a, b].
 * @param {string} hex
 * @returns {[number, number, number]}
 */
export function hexToOklab(hex) {
  const [r, g, b] = hexToRgb(hex).map(srgbByteToLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
  ];
}

/**
 * Convert OKLab [L, a, b] back to clamped #RRGGBB.
 * @param {[number, number, number]} oklab
 * @returns {string}
 */
export function oklabToHex([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return rgbToHex([
    linearToSrgbByte(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgbByte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgbByte(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
  ]);
}

/**
 * Perceptually uniform weighted OKLab mix.
 * @param {string[]} colors
 * @param {number[]} parts
 * @returns {string}
 */
export function mixOklab(colors, parts) {
  const { weights, total } = normalizeWeights(colors, parts);
  if (!total) return "#FFFFFF";

  const acc = [0, 0, 0];
  for (let i = 0; i < colors.length; i++) {
    if (!weights[i]) continue;
    const w = weights[i] / total;
    const [L, a, b] = hexToOklab(colors[i]);
    acc[0] += w * L;
    acc[1] += w * a;
    acc[2] += w * b;
  }
  return oklabToHex(acc);
}

/**
 * Mix the same inputs across Paint, RGB, and OKLab side by side.
 * @param {string[]} colors
 * @param {number[]} parts
 */
export function compareMixes(colors, parts) {
  const paint = mixPaint(colors, parts);
  const rgb = mixRgb(colors, parts);
  const oklab = mixOklab(colors, parts);
  return {
    paint,
    rgb,
    oklab,
    deltaPaintVsRgb: Number(deltaE2000(hexToLab(paint), hexToLab(rgb)).toFixed(2)),
    deltaPaintVsOklab: Number(deltaE2000(hexToLab(paint), hexToLab(oklab)).toFixed(2))
  };
}

/**
 * Convert #RRGGBB to CIELAB [L*, a*, b*] under D65 reference white.
 * @param {string} hex
 * @returns {[number, number, number]}
 */
export function hexToLab(hex) {
  const [r, g, b] = hexToRgb(hex).map(srgbByteToLinear);
  const f = (v) => (v > 216 / 24389 ? Math.cbrt(v) : ((24389 * v) / 27 + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.0721750 * b);
  const z = f((0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const labHue = (a, b) => (Math.atan2(b, a) / RAD + 360) % 360;
const chromaFactor = (c) => Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7));

/**
 * Compute CIEDE2000 perceptual color difference (unit weighting kL=kC=kH=1).
 * @param {[number, number, number]} lab1
 * @param {[number, number, number]} lab2
 * @returns {number}
 */
export function deltaE2000([l1, a1, b1], [l2, a2, b2]) {
  const chroma = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const scale = 1.5 - 0.5 * chromaFactor(chroma);
  a1 *= scale;
  a2 *= scale;
  const c1 = Math.hypot(a1, b1);
  const c2 = Math.hypot(a2, b2);
  const h1 = labHue(a1, b1);
  const h2 = labHue(a2, b2);
  const c = (c1 + c2) / 2;
  const neutral = c1 * c2 < 1e-10;
  const diff = h2 - h1;
  const arc = neutral
    ? 0
    : Math.abs(diff) <= 180 + 1e-10
      ? diff
      : diff - Math.sign(diff) * 360;
  const h = neutral ? h1 + h2 : (h1 + arc / 2 + 360) % 360;
  const t =
    1 -
    0.17 * Math.cos((h - 30) * RAD) +
    0.24 * Math.cos(2 * h * RAD) +
    0.32 * Math.cos((3 * h + 6) * RAD) -
    0.2 * Math.cos((4 * h - 63) * RAD);
  const offset = ((l1 + l2) / 2 - 50) ** 2;
  const dl = (l2 - l1) / (1 + (0.015 * offset) / Math.sqrt(20 + offset));
  const dc = (c2 - c1) / (1 + 0.045 * c);
  const dh = (2 * Math.sqrt(c1 * c2) * Math.sin((arc * RAD) / 2)) / (1 + 0.015 * c * t);
  const rotation = 60 * RAD * Math.exp(-(((h - 275) / 25) ** 2));
  const cross = -2 * chromaFactor(c) * Math.sin(rotation);
  return Math.sqrt(dl * dl + dc * dc + dh * dh + cross * dc * dh);
}

/**
 * Perceptual match score from 0 to 100 based on CIEDE2000 (Delta E = 0 -> 100%).
 * @param {string} hexA
 * @param {string} hexB
 * @returns {number}
 */
export function matchScore(hexA, hexB) {
  return Math.max(0, Math.round(1000 - 25 * deltaE2000(hexToLab(hexA), hexToLab(hexB))) / 10);
}

/**
 * Convert #RRGGBB to [h (0-360), s (0-100), l (0-100)].
 * @param {string} hex
 * @returns {[number, number, number]}
 */
export function hexToHsl(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h =
      max === r
        ? (g - b) / d + (g < b ? 6 : 0)
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

/**
 * Convert #RRGGBB to [c, m, y, k] percentages (0-100).
 * @param {string} hex
 * @returns {[number, number, number, number]}
 */
export function hexToCmyk(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const k = 1 - Math.max(r, g, b);
  if (k >= 0.9999) return [0, 0, 0, 100];
  return [
    Math.round(((1 - r - k) / (1 - k)) * 100),
    Math.round(((1 - g - k) / (1 - k)) * 100),
    Math.round(((1 - b - k) / (1 - k)) * 100),
    Math.round(k * 100)
  ];
}

/**
 * Return a broad human-readable hue family name for any #RRGGBB hex color.
 * @param {string} hex
 * @returns {string}
 */
export function colorName(hex) {
  const [r, g, b] = hexToRgb(hex);
  const hi = Math.max(r, g, b);
  const lo = Math.min(r, g, b);
  const range = hi - lo;
  if (hi < 36) return "Black";
  if (lo > 244) return "White";
  if (range < 13) return "Gray";
  const sector =
    hi === r ? (g - b) / range : hi === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  const hue = (sector * 60 + 360) % 360;
  if (hue < 12 || hue >= 345) return lo > 120 ? "Pink" : "Red";
  if (hue < 45) return hi < 180 ? "Brown" : "Orange";
  if (hue < 75) return hi < 158 ? "Olive" : "Yellow";
  if (hue < 170) return "Green";
  if (hue < 195) return hi < 170 ? "Teal" : "Cyan";
  if (hue < 255) return "Blue";
  if (hue < 300) return "Purple";
  return lo > 100 ? "Pink" : "Magenta";
}
