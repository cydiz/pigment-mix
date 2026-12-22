import test from "node:test";
import assert from "node:assert/strict";
import {
  STUDIO_PALETTE,
  hexToRgb,
  rgbToHex,
  mixPaint,
  mixRgb,
  mixOklab,
  compareMixes,
  hexToLab,
  deltaE2000,
  matchScore,
  hexToHsl,
  hexToCmyk,
  colorName
} from "../src/index.js";

test("blue + yellow mixes into real green in paint mode, unlike gray in sRGB", () => {
  const { blue, yellow } = STUDIO_PALETTE;
  const paintHex = mixPaint([blue, yellow], [1, 1]);
  const rgbHex = mixRgb([blue, yellow], [1, 1]);

  assert.equal(colorName(paintHex), "Green");
  const [pr, pg, pb] = hexToRgb(paintHex);
  assert.ok(pg > pr && pg > pb, `Expected green channel dominance, got ${paintHex}`);

  // Standard sRGB averaging stays muddy/olive-gray with noticeably lower green dominance
  assert.notEqual(paintHex, rgbHex);
});

test("red + blue pulls toward rich violet in paint mode", () => {
  const { red, blue } = STUDIO_PALETTE;
  const violet = mixPaint([red, blue], [1, 1]);
  assert.equal(colorName(violet), "Purple");
});

test("splitting identical paint across multiple wells is invariant", () => {
  const { blue, yellow, white } = STUDIO_PALETTE;
  const combined = mixPaint([blue, yellow, white], [2, 2, 2]);
  const split = mixPaint([blue, blue, yellow, yellow, white, white], [1, 1, 1, 1, 1, 1]);
  assert.equal(combined, split);
});

test("sage green recipe matches expected soft muted green", () => {
  const { blue, yellow, white } = STUDIO_PALETTE;
  const sage = mixPaint([blue, yellow, white], [1, 1, 1]);
  assert.equal(colorName(sage), "Green");
});

test("CIEDE2000 is zero for identical colors and symmetric", () => {
  const labA = hexToLab("#8EA594");
  const labB = hexToLab("#C55A44");
  assert.equal(deltaE2000(labA, labA), 0);
  assert.ok(Math.abs(deltaE2000(labA, labB) - deltaE2000(labB, labA)) < 1e-9);
  assert.equal(matchScore("#8EA594", "#8EA594"), 100);
  assert.ok(matchScore("#8EA594", "#8FA695") > 95);
  assert.ok(matchScore("#D62F2F", "#1F4E9E") < 30);
});

test("compareMixes returns Paint, RGB, OKLab and perceptual deltas", () => {
  const { blue, yellow } = STUDIO_PALETTE;
  const result = compareMixes([blue, yellow], [1, 1]);
  assert.match(result.paint, /^#[0-9A-F]{6}$/);
  assert.match(result.rgb, /^#[0-9A-F]{6}$/);
  assert.match(result.oklab, /^#[0-9A-F]{6}$/);
  assert.ok(result.deltaPaintVsRgb > 5, "Expected significant visual difference vs sRGB");
});

test("color space conversions and validation", () => {
  assert.deepEqual(hexToRgb("#FF8000"), [255, 128, 0]);
  assert.equal(rgbToHex([255, 128, 0]), "#FF8000");
  assert.deepEqual(hexToHsl("#FFFFFF"), [0, 0, 100]);
  assert.deepEqual(hexToCmyk("#000000"), [0, 0, 0, 100]);
  assert.equal(mixOklab(["#1F4E9E", "#F5C518"], [1, 1]).length, 7);
  assert.throws(() => hexToRgb("not-a-color"), TypeError);
  assert.throws(() => mixPaint(["#FFFFFF"], [1, 2]), RangeError);
});
