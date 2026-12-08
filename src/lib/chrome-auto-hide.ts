// Auto-hide rules for the fixed top chrome (action banner + site header).
// Kept as a pure function so the scroll behaviour can be tested without a browser.

export const CHROME_SCROLL_THRESHOLD = 9;

export type ChromeScrollInput = {
  /** Current vertical scroll offset in px (may be negative during iOS overscroll). */
  y: number;
  /** Scroll offset of the last processed movement in px. */
  lastY: number;
  /** Rendered height of the top chrome in px. */
  chromeHeight: number;
  /** True while the mobile menu or a dialog such as the cart is open. */
  lockedOpen: boolean;
  /** Current hidden state of the chrome. */
  hidden: boolean;
};

export type ChromeScrollResult = {
  hidden: boolean;
  /** Offset to remember for the next movement. */
  lastY: number;
};

export function nextChromeScrollState({
  y,
  lastY,
  chromeHeight,
  lockedOpen,
  hidden,
}: ChromeScrollInput): ChromeScrollResult {
  // An open mobile menu or cart dialog keeps both bars in view.
  if (lockedOpen) return { hidden: false, lastY: y };

  // Overscroll and the very top of the page always show the bars.
  if (y <= CHROME_SCROLL_THRESHOLD) return { hidden: false, lastY: y };

  const delta = y - lastY;
  // Movements below the threshold are ignored so nothing flickers.
  if (Math.abs(delta) < CHROME_SCROLL_THRESHOLD) return { hidden, lastY };

  // Any scroll upwards brings them back immediately.
  if (delta < 0) return { hidden: false, lastY: y };

  // Downwards: hide only once more than the chrome height has been scrolled.
  if (y <= chromeHeight) return { hidden: false, lastY: y };

  return { hidden: true, lastY: y };
}
