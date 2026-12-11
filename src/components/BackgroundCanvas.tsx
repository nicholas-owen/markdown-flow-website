import { useEffect, useRef } from "react";

export type BgFxMode = "sumi" | "dots" | "off";

interface Drip {
  x: number;
  y0: number;
  len: number;
  max: number;
  speed: number;
  w: number;
  phase: number;
  age: number;
  fade: number;
}

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

const GLYPH = "流";
const FONT_STACK =
  '"Noto Serif JP", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", "MS Mincho", serif';

const THEME_FX = {
  light: {
    paperRgb: "244, 243, 239",
    ink: "26, 27, 38",
    inkA: 0.11,
    dotRgb: "92, 98, 134",
    dotA: 0.55,
  },
  dark: {
    paperRgb: "12, 13, 17",
    ink: "210, 215, 240",
    inkA: 0.09,
    dotRgb: "165, 180, 252",
    dotA: 0.48,
  },
} as const;

/**
 * Interactive ambient canvas inspired directly by markdown-flow's Sumi-e ("流")
 * and Drifting Dots background modes. Respects prefers-reduced-motion.
 */
export default function BackgroundCanvas({
  mode,
  theme,
}: {
  mode: BgFxMode;
  theme: "light" | "dark";
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || mode === "off") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = performance.now();
    let resizeTimer = 0;

    const cursor = { x: -9999, y: -9999, on: false };
    const onMove = (e: PointerEvent) => {
      cursor.x = e.clientX;
      cursor.y = e.clientY;
      cursor.on = true;
    };
    const onLeave = () => {
      cursor.on = false;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    const palette = THEME_FX[theme];

    if (mode === "sumi") {
      let paper: HTMLCanvasElement | null = null;
      let glyph: HTMLCanvasElement | null = null;
      let edges: [number, number][] = [];
      let drips: Drip[] = [];
      let spawnClock = 0;
      let cursorClock = 0;
      const { paperRgb, ink, inkA } = palette;

      const makeLayer = (W: number, H: number) => {
        const c = document.createElement("canvas");
        c.width = Math.max(1, W);
        c.height = Math.max(1, H);
        return c;
      };

      const build = () => {
        dpr = Math.min(2, window.devicePixelRatio || 1);
        w = window.innerWidth;
        h = window.innerHeight;
        const W = Math.round(w * dpr);
        const H = Math.round(h * dpr);
        canvas.width = W;
        canvas.height = H;

        // Textured washi paper / dark slate layer
        paper = makeLayer(W, H);
        const pc = paper.getContext("2d")!;
        pc.fillStyle = `rgb(${paperRgb})`;
        pc.fillRect(0, 0, W, H);

        // Subtle paper grain
        const grainCount = Math.min(18000, Math.floor((w * h) / 70));
        for (let i = 0; i < grainCount; i++) {
          pc.fillStyle = `rgba(${ink}, ${(0.012 + Math.random() * 0.022).toFixed(3)})`;
          const s = (0.5 + Math.random() * 1.1) * dpr;
          pc.fillRect(Math.random() * W, Math.random() * H, s, s);
        }

        // Faint paper fibres
        pc.lineWidth = dpr * 0.6;
        for (let i = 0; i < 48; i++) {
          pc.strokeStyle = `rgba(${ink}, ${(0.01 + Math.random() * 0.014).toFixed(3)})`;
          const x = Math.random() * W;
          const y = Math.random() * H;
          const a = Math.random() * Math.PI;
          const L = (16 + Math.random() * 44) * dpr;
          pc.beginPath();
          pc.moveTo(x, y);
          pc.quadraticCurveTo(
            x + Math.cos(a) * L * 0.5,
            y + Math.sin(a) * L * 0.5 + 3 * dpr,
            x + Math.cos(a) * L,
            y + Math.sin(a) * L
          );
          pc.stroke();
        }

        // Large calligraphic 流 ("flow") watermark on right side
        glyph = makeLayer(W, H);
        const gc = glyph.getContext("2d")!;
        const fs = Math.min(h * 0.88, w * 0.44) * dpr;
        gc.font = `900 ${fs}px ${FONT_STACK}`;
        gc.textAlign = "center";
        gc.textBaseline = "middle";
        gc.fillStyle = `rgb(${ink})`;
        gc.strokeStyle = `rgb(${ink})`;
        gc.lineJoin = "round";
        gc.lineWidth = fs * 0.03;
        const cx = w * 0.82 * dpr;
        const cy = h * 0.52 * dpr;
        gc.shadowColor = `rgba(${ink}, 0.85)`;
        gc.shadowBlur = fs * 0.014;
        gc.fillText(GLYPH, cx, cy);
        gc.strokeText(GLYPH, cx, cy);
        gc.shadowBlur = 0;

        // Dry-brush grain
        gc.globalCompositeOperation = "destination-out";
        const scratchCount = Math.min(4500, Math.floor((fs * fs) / 140));
        for (let i = 0; i < scratchCount; i++) {
          gc.fillStyle = `rgba(0,0,0,${(0.22 + Math.random() * 0.48).toFixed(2)})`;
          const s = (0.5 + Math.random() * 1.5) * dpr;
          gc.fillRect(
            cx + (Math.random() - 0.5) * fs * 1.05,
            cy + (Math.random() - 0.5) * fs * 1.05,
            s,
            s * (1 + Math.random() * 2)
          );
        }
        gc.globalCompositeOperation = "source-over";

        // Sample lower ink edges for slow paint drips
        edges = [];
        const data = gc.getImageData(0, 0, W, H).data;
        const step = Math.max(3, Math.round(4 * dpr));
        for (let x = 0; x < W; x += step) {
          for (let y = 0; y < H - 2; y += 2) {
            const a = data[(y * W + x) * 4 + 3];
            const b = data[((y + 2) * W + x) * 4 + 3];
            if (a > 140 && b <= 140) {
              edges.push([x / dpr, (y + 2) / dpr]);
            }
          }
        }
        drips = [];
      };

      const spawn = (e: [number, number]) => {
        if (drips.length >= 42) return;
        drips.push({
          x: e[0] + (Math.random() - 0.5) * 1.4,
          y0: e[1] - 1,
          len: 0,
          max: 36 + Math.random() * 170,
          speed: 7 + Math.random() * 12,
          w: 2.6 + Math.random() * 4.2,
          phase: Math.random() * 6.28,
          age: 0,
          fade: 8 + Math.random() * 9,
        });
      };

      const renderFrame = (t: number) => {
        if (!reduced) raf = requestAnimationFrame(renderFrame);
        if (document.hidden || !paper || !glyph) {
          last = t;
          return;
        }
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;

        // Subtle vertical parallax drift for the calligraphic 流 watermark
        const parallaxY = reduced ? 0 : -Math.min(140, window.scrollY * 0.045);

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(paper, 0, 0);
        ctx.globalAlpha = inkA;
        ctx.drawImage(glyph, 0, Math.round(parallaxY * dpr));
        ctx.globalAlpha = 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (reduced) return;

        spawnClock += dt;
        if (spawnClock > 0.7 && edges.length) {
          spawnClock = 0;
          spawn(edges[Math.floor(Math.random() * edges.length)]);
        }

        cursorClock += dt;
        if (cursor.on && cursorClock > 0.24 && edges.length) {
          cursorClock = 0;
          let best: [number, number] | null = null;
          let bd = 130;
          for (let i = 0; i < 90; i++) {
            const e = edges[Math.floor(Math.random() * edges.length)];
            const d = Math.hypot(e[0] - cursor.x, (e[1] + parallaxY) - cursor.y);
            if (d < bd) {
              bd = d;
              best = e;
            }
          }
          if (best) spawn(best);
        }

        const dripA = Math.min(1, inkA * 1.15);
        for (let i = drips.length - 1; i >= 0; i--) {
          const d = drips[i];
          if (d.len < d.max) {
            d.len += d.speed * (0.2 + 0.8 * (1 - d.len / d.max)) * dt;
          } else {
            d.age += dt;
            if (d.age > d.fade) {
              drips.splice(i, 1);
              continue;
            }
          }
          const life = d.len < d.max ? 1 : 1 - d.age / d.fade;
          const a = dripA * life;
          const x = d.x + Math.sin(d.len * 0.05 + d.phase) * 0.55;
          const y0 = d.y0 + parallaxY;
          const y1 = y0 + d.len;
          ctx.fillStyle = `rgba(${ink}, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(x - d.w / 2, y0);
          ctx.lineTo(x + d.w / 2, y0);
          ctx.lineTo(x + d.w * 0.22, y1);
          ctx.lineTo(x - d.w * 0.22, y1);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x, y1, d.w * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      build();
      if (reduced) {
        renderFrame(performance.now());
      } else {
        raf = requestAnimationFrame(renderFrame);
      }

      // The watermark is baked once, so redraw it when the 流 font arrives instead of keeping
      // whichever fallback was ready on the first frame.
      let disposed = false;
      document.fonts
        ?.load(`900 1em "Noto Serif JP"`, GLYPH)
        .then(() => {
          if (disposed) return;
          build();
          if (reduced) renderFrame(performance.now());
        })
        .catch(() => {
          /* keep the fallback glyph */
        });

      const onResize = () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(build, 180);
      };
      window.addEventListener("resize", onResize);

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        window.clearTimeout(resizeTimer);
        window.removeEventListener("resize", onResize);
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      };
    }

    // Mode: "dots" — drifting constellation linked to cursor
    let dots: Dot[] = [];
    const { dotRgb, dotA } = palette;

    const buildDots = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      const count = Math.min(72, Math.max(28, Math.floor((w * h) / 24000)));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.5) * 20,
        r: 1.4 + Math.random() * 1.6,
      }));
    };

    const renderDots = (t: number) => {
      if (!reduced) raf = requestAnimationFrame(renderDots);
      if (document.hidden) {
        last = t;
        return;
      }
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      for (const d of dots) {
        if (!reduced) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.x < -10) d.x = w + 10;
          if (d.x > w + 10) d.x = -10;
          if (d.y < -10) d.y = h + 10;
          if (d.y > h + 10) d.y = -10;
        }
        ctx.fillStyle = `rgba(${dotRgb}, ${(dotA * 0.55).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Connect nearby dots + cursor
      ctx.lineWidth = 1;
      for (let i = 0; i < dots.length; i++) {
        const a = dots[i];
        for (let j = i + 1; j < dots.length; j++) {
          const b = dots[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist < 130) {
            ctx.strokeStyle = `rgba(${dotRgb}, ${((1 - dist / 130) * dotA * 0.28).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        if (cursor.on) {
          const cd = Math.hypot(a.x - cursor.x, a.y - cursor.y);
          if (cd < 170) {
            ctx.strokeStyle = `rgba(${dotRgb}, ${((1 - cd / 170) * dotA * 0.55).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(cursor.x, cursor.y);
            ctx.stroke();
          }
        }
      }
    };

    buildDots();
    if (reduced) {
      renderDots(performance.now());
    } else {
      raf = requestAnimationFrame(renderDots);
    }

    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(buildDots, 180);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [mode, theme]);

  if (mode === "off") return null;
  return <canvas ref={ref} className="bg-fx-canvas" aria-hidden="true" />;
}
