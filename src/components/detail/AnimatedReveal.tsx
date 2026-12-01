"use client";

import { type ReactNode, useRef, useEffect, useLayoutEffect } from "react";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function AnimatedReveal({
  children,
  delay = 0,
  unlockOverflowParent = false,
}: {
  children: ReactNode;
  delay?: number;
  unlockOverflowParent?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Hide synchronously before paint (not in SSR HTML)
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";

    const unlockParent = () => {
      const parent = el.parentElement;
      if (parent) {
        parent.classList.remove("overflow-hidden");
        parent.classList.add("overflow-y-auto");
      }
    };

    // Reveal after delay
    const timer = setTimeout(() => {
      el.style.transition = "opacity 600ms ease-out, transform 600ms ease-out";
      el.style.opacity = "1";
      el.style.transform = "translateY(0)";

      if (unlockOverflowParent) {
        el.addEventListener("transitionend", unlockParent, { once: true });
      }
    }, delay);

    return () => {
      clearTimeout(timer);
      el.removeEventListener("transitionend", unlockParent);
    };
  }, [delay, unlockOverflowParent]);

  return <div ref={ref}>{children}</div>;
}
