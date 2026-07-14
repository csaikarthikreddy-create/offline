"use client";

import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";

/** The landing hero's one signature moment: the wordmark + logo vaporise.
 *  The full lockup ("offline." + struck signal bars) is rasterised to an
 *  offscreen canvas, sampled into particles, and cycled through
 *  formed → vaporise (left-to-right sweep, particles drift up like smoke)
 *  → reform. Pure canvas, no deps. Reduced motion gets the static Logo. */

interface Particle {
  tx: number; // target (formed) position
  ty: number;
  vx: number; // drift direction while vaporised
  vy: number;
  drift: number; // how far it travels
  wobble: number; // phase for sinusoidal wander
  color: string;
  size: number;
}

// cycle timing (ms)
const HOLD = 2400;
const VAPOR = 1500;
const GONE = 500;
const REFORM = 1500;
const SWEEP = 600; // extra per-particle delay budget across the word, l→r
const CYCLE = HOLD + VAPOR + SWEEP + GONE + REFORM + SWEEP;

const easeInCubic = (t: number) => t * t * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export default function VaporWordmark() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const [reduced, setReduced] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reduced !== false) return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const probe = probeRef.current;
    if (!wrap || !canvas || !probe) return;

    let raf = 0;
    let particles: Particle[] = [];
    let dpr = 1;
    let W = 0;
    let H = 0;
    let cancelled = false;

    const ink = "#0a0a0a";
    const flash = "#ff2d92";

    const build = () => {
      const family =
        getComputedStyle(probe).fontFamily || "sans-serif";
      W = wrap.clientWidth;
      if (W === 0) return; // pre-layout (StrictMode first pass); ResizeObserver re-runs us
      const fs = Math.min(120, Math.max(56, W * 0.19));
      H = Math.round(fs * 1.3);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.height = `${H}px`;

      // rasterise the lockup offscreen: "offline" + flash dot + signal bars
      const off = document.createElement("canvas");
      off.width = W;
      off.height = H;
      const octx = off.getContext("2d")!;
      octx.textBaseline = "alphabetic";
      octx.font = `800 ${fs}px ${family}`;
      const baseline = Math.round(fs * 1.0);
      const wordW = octx.measureText("offline").width;
      const dotW = octx.measureText(".").width;

      octx.fillStyle = ink;
      octx.fillText("offline", 0, baseline);
      octx.fillStyle = flash;
      octx.fillText(".", wordW, baseline);

      // the struck signal bars, drawn to scale after the word
      const g = fs * 0.42; // glyph box
      const gx = wordW + dotW + fs * 0.18;
      const gy = baseline - g;
      const u = g / 24;
      octx.fillStyle = ink;
      octx.fillRect(gx + 2 * u, gy + 14 * u, 4 * u, 8 * u);
      octx.fillRect(gx + 10 * u, gy + 8 * u, 4 * u, 14 * u);
      octx.strokeStyle = ink;
      octx.lineWidth = 1.5 * u;
      octx.strokeRect(gx + 18 * u, gy + 2 * u, 4 * u, 20 * u);
      octx.strokeStyle = flash;
      octx.lineWidth = 2.5 * u;
      octx.beginPath();
      octx.moveTo(gx, gy + 24 * u);
      octx.lineTo(gx + 24 * u, gy);
      octx.stroke();

      // sample pixels → particles
      const gap = W > 520 ? 3 : 2;
      const data = octx.getImageData(0, 0, W, H).data;
      particles = [];
      for (let y = 0; y < H; y += gap) {
        for (let x = 0; x < W; x += gap) {
          const i = (y * W + x) * 4;
          if (data[i + 3] > 128) {
            const isFlash = data[i] > 180 && data[i + 2] > 80;
            particles.push({
              tx: x,
              ty: y,
              vx: (Math.random() - 0.5) * 1.6,
              vy: -(0.6 + Math.random()),
              drift: 30 + Math.random() * 70,
              wobble: Math.random() * Math.PI * 2,
              color: isFlash ? flash : ink,
              size: gap * 0.72,
            });
          }
        }
      }
    };

    const ctx = canvas.getContext("2d")!;
    let start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) % CYCLE;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      for (const p of particles) {
        // left→right sweep: each particle's phase is shifted by its x
        const delay = (p.tx / W) * SWEEP;
        let alpha = 1;
        let dx = 0;
        let dy = 0;

        if (t < HOLD) {
          // formed
        } else if (t < HOLD + VAPOR + SWEEP) {
          const p1 = Math.min(1, Math.max(0, (t - HOLD - delay) / VAPOR));
          const e = easeInCubic(p1);
          alpha = 1 - e;
          dx = p.vx * e * p.drift + Math.sin(p.wobble + e * 6) * 4 * e;
          dy = p.vy * e * p.drift;
        } else if (t < HOLD + VAPOR + SWEEP + GONE) {
          alpha = 0;
        } else {
          const rt = t - (HOLD + VAPOR + SWEEP + GONE);
          const p1 = Math.min(1, Math.max(0, (rt - delay) / REFORM));
          const e = 1 - easeOutCubic(p1); // 1 → 0 (displaced → home)
          alpha = 1 - e;
          dx = p.vx * e * p.drift + Math.sin(p.wobble + e * 6) * 4 * e;
          dy = p.vy * e * p.drift;
        }

        if (alpha <= 0.01) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.tx + dx, p.ty + dy, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    };

    // the loop is unconditional and exception-proof: a failed build or a bad
    // frame logs and skips — it never kills the animation chain
    const frame = (now: number) => {
      if (cancelled) return;
      try {
        draw(now);
      } catch (err) {
        console.error("[vapor] draw failed", err);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const safeBuild = () => {
      try {
        build();
        start = performance.now(); // begin the cycle formed, not mid-phase
      } catch (err) {
        console.error("[vapor] build failed", err);
      }
    };

    document.fonts.ready.then(() => !cancelled && safeBuild()).catch(() => safeBuild());

    const ro = new ResizeObserver(() => !cancelled && safeBuild());
    ro.observe(wrap);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [reduced]);

  // reduced motion (or SSR/first paint): the static lockup, no vapor
  if (reduced !== false)
    return (
      <div className="text-ink">
        <Logo size="hero" />
      </div>
    );

  return (
    <div ref={wrapRef} className="w-full">
      {/* invisible probe so canvas can read the resolved display font */}
      <span
        ref={probeRef}
        aria-hidden
        className="absolute h-0 w-0 overflow-hidden"
        style={{ fontFamily: "var(--font-display)" }}
      />
      <span className="sr-only">offline</span>
      <canvas ref={canvasRef} className="block w-full" aria-hidden />
    </div>
  );
}
