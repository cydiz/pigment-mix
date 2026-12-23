# pigment-mix

Zero-dependency JavaScript library for **subtractive paint mixing**, **sRGB & OKLab comparison**, and **CIEDE2000 perceptual color scoring**.

Extracted from the color engine behind **[ColorMixing.co](https://colormixing.co/)** — a free browser paint mixing game and studio with a full-Retina WebGL2 palette-knife canvas.

> **Try the live WebGL2 studio:** [https://colormixing.co/](https://colormixing.co/)
> **Try the interactive 3-model demo (GitHub Pages):** [https://cydiz.github.io/pigment-mix/demo/](https://cydiz.github.io/pigment-mix/demo/)
> **Interactive recipe guides:** [Blue + Yellow](https://colormixing.co/mix/blue-and-yellow/) · [Sage Green](https://colormixing.co/colors/sage-green/) · [Terracotta](https://colormixing.co/colors/terracotta/) · [Olive Green](https://colormixing.co/colors/olive-green/)

---

## Why not just average RGB?

In digital sRGB, averaging Blue (`#1F4E9E`) and Yellow (`#F5C518`) produces muddy gray-olive (`#8A8A5B`) because RGB simulates **additive light**, not **subtractive pigments**.

`pigment-mix` gives you a lightweight (~3 KB, zero dependencies) subtractive paint mixer alongside standard **sRGB** and **OKLab** mixers, plus exact **CIEDE2000 ΔE** perceptual scoring:

| Mix (1 : 1) | Paint (`mixPaint`) | sRGB (`mixRgb`) | OKLab (`mixOklab`) | ΔE (Paint vs sRGB) |
|---|---|---|---|---|
| Blue `#1F4E9E` + Yellow `#F5C518` | **Green** `#688568` | Olive-Gray `#8A8A5B` | Muted Slate `#898F82` | `11.67` |
| Red `#D62F2F` + Blue `#1F4E9E` | **Violet** `#7E3E81` | Dusty Plum `#7B3F67` | Mauve `#865171` | `6.95` |
| Blue + Yellow + White (1:1:1) | **Sage Green** `#99A68B` | Pale Olive `#B1B192` | Cool Gray `#AEB3AA` | `6.52` |

---

## Quick Start

Works in Node.js 18+ and modern browsers with zero build step and zero runtime dependencies.

```js
import {
  STUDIO_PALETTE,
  mixPaint,
  compareMixes,
  matchScore,
  deltaE2000,
  hexToLab
} from "./src/index.js";

const { red, yellow, blue, white } = STUDIO_PALETTE;

// 1. Subtractive pigment mix (Blue + Yellow -> Green)
const green = mixPaint([blue, yellow], [1, 1]);

// 2. Compare Paint vs sRGB vs OKLab side by side
const diff = compareMixes([blue, yellow, white], [1, 1, 1]);
console.log(diff);
// { paint: "#99A68B", rgb: "#B1B192", oklab: "#AEB3AA", deltaPaintVsRgb: 6.52, deltaPaintVsOklab: 9.17 }

// 3. Perceptual accuracy score (0-100%) using CIEDE2000
const accuracy = matchScore(green, "#668466");
const deltaE = deltaE2000(hexToLab(green), hexToLab("#668466"));
console.log({ accuracy, deltaE });
```

### Run the Unit Tests

```bash
npm test
```

### Run the Interactive Browser Demo

Open `demo/index.html` with any local static server (e.g. `npx serve .` or `python3 -m http.server`) to drag pigment sliders and compare **Paint vs sRGB vs OKLab** in real time.

---

## API Reference

- `STUDIO_PALETTE`: Default 5-tube artist palette (`red`, `yellow`, `blue`, `white`, `black`).
- `mixPaint(colors, parts)`: Subtractive-inspired pigment blend using quadratic green (`blue × yellow`) and violet (`blue × red`) control pulls. Invariant to splitting a color across multiple wells.
- `mixRgb(colors, parts)`: Weighted sRGB linear channel average.
- `mixOklab(colors, parts)`: Weighted Björn Ottosson OKLab perceptual blend.
- `compareMixes(colors, parts)`: Returns `{ paint, rgb, oklab, deltaPaintVsRgb, deltaPaintVsOklab }`.
- `hexToLab(hex)` / `deltaE2000(labA, labB)`: Full D65 CIELAB conversion and standard CIEDE2000 perceptual difference (`kL = kC = kH = 1`).
- `matchScore(hexA, hexB)`: Maps CIEDE2000 ΔE to a 0–100% perceptual match score (used for the Daily Challenge at [ColorMixing.co](https://colormixing.co/daily/)).
- `hexToRgb(hex)`, `rgbToHex(channels)`, `hexToHsl(hex)`, `hexToCmyk(hex)`, `colorName(hex)`: Zero-dependency utilities.

---

## Used In Production

- **[Color Mixing Studio & Game](https://colormixing.co/)** — Stir glossy acrylic paints on a WebGL2 porcelain dish, play the 5-round Daily Challenge, compare Paint vs RGB vs OKLab ratios, or extract paint recipes from any local photo.

## License

MIT © Color Mixing Studio
