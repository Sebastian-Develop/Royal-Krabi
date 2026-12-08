import { useEffect, useRef, useState, type ReactNode } from "react";
import { nextChromeScrollState } from "@/lib/chrome-auto-hide";

// The mobile menu markup and any open dialog (mini cart, lightbox) keep the bars visible.
const OPEN_OVERLAY_SELECTOR = ".mobile-nav, [role='dialog']";

export function SiteChrome({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let lastY = window.scrollY;
    let isHidden = false;
    let ticking = false;
    let frame = 0;

    const evaluate = () => {
      ticking = false;
      frame = 0;
      const next = nextChromeScrollState({
        y: window.scrollY,
        lastY,
        chromeHeight: el.offsetHeight,
        lockedOpen: Boolean(document.querySelector(OPEN_OVERLAY_SELECTOR)),
        hidden: isHidden,
      });
      lastY = next.lastY;
      if (next.hidden !== isHidden) {
        isHidden = next.hidden;
        setHidden(next.hidden);
      }
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      frame = requestAnimationFrame(evaluate);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    evaluate();

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className={`site-chrome${hidden ? " chrome-hidden" : ""}`}>
      {children}
    </div>
  );
}
