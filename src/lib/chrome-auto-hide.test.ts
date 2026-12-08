import { describe, expect, test } from "bun:test";
import { CHROME_SCROLL_THRESHOLD, nextChromeScrollState } from "./chrome-auto-hide";

// Desktop chrome: 64 px action banner + 118 px header.
const chromeHeight = 182;
const base = { chromeHeight, lockedOpen: false, hidden: false };

describe("smart header scroll rules", () => {
  test("threshold sits between 8 and 10 px", () => {
    expect(CHROME_SCROLL_THRESHOLD).toBeGreaterThanOrEqual(8);
    expect(CHROME_SCROLL_THRESHOLD).toBeLessThanOrEqual(10);
  });

  test("movements below the threshold change nothing", () => {
    expect(nextChromeScrollState({ ...base, y: 500, lastY: 495, hidden: true })).toEqual({
      hidden: true,
      lastY: 495,
    });
    expect(nextChromeScrollState({ ...base, y: 500, lastY: 505, hidden: false })).toEqual({
      hidden: false,
      lastY: 505,
    });
  });

  test("scrolling down hides only past the chrome height", () => {
    expect(nextChromeScrollState({ ...base, y: 170, lastY: 155 })).toEqual({ hidden: false, lastY: 170 });
    expect(nextChromeScrollState({ ...base, y: 182, lastY: 160 })).toEqual({ hidden: false, lastY: 182 });
    expect(nextChromeScrollState({ ...base, y: 200, lastY: 185 })).toEqual({ hidden: true, lastY: 200 });
  });

  test("any scroll up shows the bars again at once", () => {
    expect(nextChromeScrollState({ ...base, y: 400, lastY: 420, hidden: true })).toEqual({
      hidden: false,
      lastY: 400,
    });
  });

  test("both bars stay visible near the top of the page", () => {
    expect(nextChromeScrollState({ ...base, y: 4, lastY: 0, hidden: true })).toEqual({ hidden: false, lastY: 4 });
  });

  test("an open mobile menu or cart dialog blocks hiding", () => {
    expect(
      nextChromeScrollState({ ...base, y: 900, lastY: 400, hidden: true, lockedOpen: true }),
    ).toEqual({ hidden: false, lastY: 900 });
  });

  test("iOS overscroll with a negative offset keeps them visible", () => {
    expect(nextChromeScrollState({ ...base, y: -30, lastY: 0, hidden: true })).toEqual({
      hidden: false,
      lastY: -30,
    });
  });
});
