"use client";

import { useEffect, useRef, useState } from "react";

export type Stage = { start(): void; stop(): void; resize(): void; setTheme(): void; dispose(): void };

/**
 * Starts a three.js scene once its canvas is close to the screen, runs it only while it can be seen, and keeps its
 * size and theme in step with the page. `make` is read once.
 */
export function useStage<T extends Stage>(make: (canvas: HTMLCanvasElement) => Promise<T | null>) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<T | null>(null);
  const maker = useRef(make);
  const [state, setState] = useState<"waiting" | "loading" | "ready" | "failed">("waiting");

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let gone = false, seen = false, asked = false;
    const run = () => { if (seen && !document.hidden) stage.current?.start(); else stage.current?.stop(); };
    const load = async () => {
      asked = true;
      setState("loading");
      try {
        const made = await maker.current(el);
        if (gone) { made?.dispose(); return; }
        stage.current = made;
        setState(made ? "ready" : "failed");
        made?.resize();
        run();
      } catch (e) {
        console.warn("The 3D view did not load", e);
        if (!gone) setState("failed");
      }
    };
    const close = new IntersectionObserver(([e]) => { if (e.isIntersecting && !asked) void load(); }, { rootMargin: "500px" });
    const visible = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
    const size = new ResizeObserver(() => stage.current?.resize());
    const theme = new MutationObserver(() => stage.current?.setTheme());
    close.observe(el); visible.observe(el); size.observe(el);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", run);
    return () => {
      gone = true;
      close.disconnect(); visible.disconnect(); size.disconnect(); theme.disconnect();
      document.removeEventListener("visibilitychange", run);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  return { canvas, stage, state };
}
