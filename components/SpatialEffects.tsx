"use client";

import { useEffect } from "react";

// Moves the background with the mouse and tilts any element with the "tilt" class.
export default function SpatialEffects() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (reduce || coarse) return;

    const root = document.documentElement;
    let frame = 0;
    let active: HTMLElement | null = null;

    const reset = (el: HTMLElement | null) => {
      if (el) el.style.transform = "";
    };

    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.style.setProperty("--px", String((e.clientX / window.innerWidth - 0.5) * 2));
        root.style.setProperty("--py", String((e.clientY / window.innerHeight - 0.5) * 2));

        const card = (e.target as HTMLElement | null)?.closest?.(".tilt") as HTMLElement | null;
        if (active && active !== card) reset(active);
        active = card;
        if (!card) return;

        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateZ(8px)`;
      });
    };

    const onLeave = () => {
      reset(active);
      active = null;
    };

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      reset(active);
    };
  }, []);

  return null;
}