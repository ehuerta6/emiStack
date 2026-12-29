import { useEffect, useRef } from "react";

type Ripple = {
  x: number;
  y: number;
  start: number;
  strength: number;
};

type WaterHorizonProps = {
  variant?: "hero" | "subtle";
  className?: string;
};

const MAX_RIPPLES = 9;
const RIPPLE_LIFE = 2.1;

export default function WaterHorizon({
  variant = "hero",
  className = "",
}: WaterHorizonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    let frame = 0;
    let lastDraw = 0;
    let lastMoveSpawn = 0;
    let pointerX = -1;
    let ripples: Ripple[] = [];

    const lineCount = variant === "hero" ? 30 : 12;

    function draw(time: number) {
      if (!canvas || !ctx) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;

      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const pxW = Math.round(width * scale);
      const pxH = Math.round(height * scale);
      if (canvas.width !== pxW || canvas.height !== pxH) {
        canvas.width = pxW;
        canvas.height = pxH;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }

      ctx.clearRect(0, 0, width, height);

      // Prune expired ripples
      ripples = ripples.filter((r) => time - r.start < RIPPLE_LIFE);

      // Horizontal caustic gradient that shifts subtly toward pointer or ambient drift
      const focusNorm =
        pointerX >= 0
          ? Math.max(0.18, Math.min(0.82, pointerX / width))
          : 0.48 + 0.1 * Math.sin(time * 0.55);

      const light = ctx.createLinearGradient(0, 0, width, 0);
      light.addColorStop(0, "rgba(28, 72, 108, 0.45)");
      light.addColorStop(
        Math.max(0.05, focusNorm - 0.22),
        "rgba(56, 152, 184, 0.72)",
      );
      light.addColorStop(focusNorm, "rgba(182, 244, 255, 0.96)");
      light.addColorStop(
        Math.min(0.95, focusNorm + 0.18),
        "rgba(82, 196, 214, 0.78)",
      );
      light.addColorStop(1, "rgba(32, 82, 128, 0.42)");

      ctx.strokeStyle = light;
      const topPad = variant === "hero" ? 14 : 6;
      const span = Math.max(24, height - topPad * 2);

      for (let i = 0; i < lineCount; i++) {
        const depth = i / (lineCount - 1);
        const yBase = topPad + depth * depth * span;
        const envelope = Math.sin(depth * Math.PI);
        const shimmer = 0.36 + 0.26 * Math.sin(i * 3.1 + time * 1.15);
        ctx.globalAlpha = Math.max(
          0.06,
          envelope * shimmer * (variant === "hero" ? 0.95 : 0.62),
        );
        ctx.lineWidth = variant === "hero" ? 0.75 + depth * 0.85 : 0.85;

        ctx.beginPath();
        const step = width > 720 ? 4 : 5;
        for (let x = 0; x <= width + step; x += step) {
          const swell =
            Math.sin(x * 0.015 + time * 0.9 + i * 0.22) *
              (variant === "hero" ? 4.4 : 2.1) +
            Math.cos(x * 0.036 - time * 1.35 + i * 0.37) *
              (variant === "hero" ? 1.8 : 0.9);

          let rippleOffset = 0;
          for (let rIdx = 0; rIdx < ripples.length; rIdx++) {
            const r = ripples[rIdx];
            const age = time - r.start;
            const dist = Math.hypot(x - r.x, (yBase - r.y) * 2.65);
            const phase = dist - age * 145;
            const decay =
              Math.exp((-phase * phase) / 2400) * (1 - age / RIPPLE_LIFE);
            rippleOffset += r.strength * Math.sin(phase * 0.16) * decay;
          }

          const y = yBase + swell + rippleOffset;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function schedule() {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (reduced.matches) {
        ripples = [];
        draw(0);
        return;
      }
      frame = requestAnimationFrame((now) => {
        if (now - lastDraw >= 28) {
          draw(now / 1000);
          lastDraw = now;
        }
        schedule();
      });
    }

    function spawnRipple(x: number, y: number, strength: number) {
      if (reduced.matches || !visible) return;
      const now = performance.now() / 1000;
      ripples.push({ x, y, start: now, strength });
      if (ripples.length > MAX_RIPPLES) {
        ripples.shift();
      }
    }

    function onPointerMove(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointerX = x;
      const now = performance.now();
      if (now - lastMoveSpawn > 95) {
        spawnRipple(x, y, variant === "hero" ? 6.5 : 4);
        lastMoveSpawn = now;
      }
    }

    function onPointerDown(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointerX = x;
      spawnRipple(x, y, variant === "hero" ? 11.5 : 6.5);
    }

    function onPointerLeave() {
      pointerX = -1;
    }

    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    intersectionObserver.observe(canvas);

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerleave", onPointerLeave);
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);

    // Gentle initial ambient disturbance on hero mount
    if (variant === "hero" && !reduced.matches) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0) {
        spawnRipple(rect.width * 0.5, rect.height * 0.52, 7.5);
      }
    }
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      reduced.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [variant]);

  return (
    <div
      className={`water-horizon water-horizon-${variant} ${className}`.trim()}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="water-canvas" />
    </div>
  );
}
