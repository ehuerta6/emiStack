import { useEffect, useRef } from "react";

type WaterHorizonProps = {
  variant?: "hero" | "subtle" | "mini";
  className?: string;
};

// Standard 2x4 Braille cell dot coordinates (col 0..1, row 0..3)
const BRAILLE_DOTS = [
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 0],
  [1, 1],
  [1, 2],
  [1, 3],
] as const;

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
    let lastTime = 0;
    let simAccum = 0;

    const isHero = variant === "hero";
    const isMini = variant === "mini";
    const cellW = isMini ? 10 : isHero ? 12 : 13;
    const cellH = isMini ? 14 : 18;
    const dotStepX = isMini ? 3.5 : isHero ? 4.2 : 4.4;
    const dotStepY = isMini ? 3.1 : isHero ? 3.9 : 4.0;

    // 2D shallow-water heightfield simulation (isotropic wave equation).
    // Grid matches Braille columns horizontally and 2x rows vertically for
    // smooth circular "bloop" ripples and fluid finger-drag Kelvin wakes.
    let simW = 0;
    let simH = 0;
    let prevField = new Float32Array(0);
    let currField = new Float32Array(0);
    let nextField = new Float32Array(0);

    const pointer = {
      inside: false,
      x: 0,
      y: 0,
      hasLast: false,
    };

    function ensureSimGrid(cols: number, rows: number) {
      const targetW = Math.max(16, cols + 2);
      const targetH = Math.max(10, rows * 2 + 2);
      if (targetW === simW && targetH === simH) return;
      simW = targetW;
      simH = targetH;
      const len = simW * simH;
      prevField = new Float32Array(len);
      currField = new Float32Array(len);
      nextField = new Float32Array(len);
    }

    // Stamp a smooth Gaussian impulse (negative = finger dipping into water,
    // which naturally rebounds upward into a "bloop" and radiates outward).
    function disturbAt(px: number, py: number, strength: number, radiusCells: number) {
      if (reduced.matches || !visible || simW === 0 || simH === 0) return;
      const width = canvas!.clientWidth;
      const height = canvas!.clientHeight;
      if (width === 0 || height === 0) return;

      const gx = (px / width) * (simW - 2) + 1;
      const gy = (py / height) * (simH - 2) + 1;
      const rCeil = Math.ceil(radiusCells * 2.2);
      const minX = Math.max(1, Math.floor(gx - rCeil));
      const maxX = Math.min(simW - 2, Math.ceil(gx + rCeil));
      const minY = Math.max(1, Math.floor(gy - rCeil));
      const maxY = Math.min(simH - 2, Math.ceil(gy + rCeil));
      const invTwoSigma2 = 1 / (2 * radiusCells * radiusCells);

      for (let y = minY; y <= maxY; y++) {
        const dy = y - gy;
        const rowOff = y * simW;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - gx;
          // Slight perspective foreshortening so rings read as flat water surface
          const d2 = dx * dx + dy * dy * 1.35;
          const weight = Math.exp(-d2 * invTwoSigma2);
          if (weight > 0.01) {
            const idx = rowOff + x;
            // Softly clamp so rapid drags never blow out the surface
            currField[idx] = Math.max(
              -2.2,
              Math.min(2.2, currField[idx] + strength * weight)
            );
          }
        }
      }
    }

    function stepSimulation() {
      if (simW < 3 || simH < 3) return;
      // Isotropic 8-neighbor Laplacian + gentle damping (unconditionally stable)
      const c2 = 0.34;
      const damping = 0.964;

      for (let y = 1; y < simH - 1; y++) {
        const row = y * simW;
        const up = row - simW;
        const dn = row + simW;
        for (let x = 1; x < simW - 1; x++) {
          const i = row + x;
          const center = currField[i];
          const lap =
            (currField[i - 1] +
              currField[i + 1] +
              currField[up + x] +
              currField[dn + x]) *
              0.2 +
            (currField[up + x - 1] +
              currField[up + x + 1] +
              currField[dn + x - 1] +
              currField[dn + x + 1]) *
              0.05 -
            center;

          const val = (2 * center - prevField[i] + c2 * lap) * damping;
          nextField[i] = Math.abs(val) < 0.0005 ? 0 : val;
        }
      }

      // Absorbing edges so wakes glide off cleanly instead of bouncing back
      for (let x = 0; x < simW; x++) {
        nextField[x] = 0;
        nextField[(simH - 1) * simW + x] = 0;
      }
      for (let y = 0; y < simH; y++) {
        nextField[y * simW] = 0;
        nextField[y * simW + (simW - 1)] = 0;
      }

      const tmp = prevField;
      prevField = currField;
      currField = nextField;
      nextField = tmp;
    }

    // Bilinear sample of heightfield + horizontal slope for natural dot parting
    function sampleField(nx: number, ny: number): [number, number] {
      if (simW < 3 || simH < 3) return [0, 0];
      const fx = Math.max(1, Math.min(simW - 2.001, nx * (simW - 2) + 1));
      const fy = Math.max(1, Math.min(simH - 2.001, ny * (simH - 2) + 1));
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;

      const row0 = y0 * simW;
      const row1 = (y0 + 1) * simW;
      const h00 = currField[row0 + x0];
      const h10 = currField[row0 + x0 + 1];
      const h01 = currField[row1 + x0];
      const h11 = currField[row1 + x0 + 1];

      const h0 = h00 + (h10 - h00) * tx;
      const h1 = h01 + (h11 - h01) * tx;
      const h = h0 + (h1 - h0) * ty;
      const slopeX = (h10 - h00) * (1 - ty) + (h11 - h01) * ty;
      return [h, slopeX];
    }

    function draw(time: number, isReduced: boolean) {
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

      const cols = Math.ceil(width / cellW);
      const rows = Math.ceil(height / cellH);
      ensureSimGrid(cols, rows);

      ctx.clearRect(0, 0, width, height);

      const styles = getComputedStyle(canvas);
      const peakColor =
        styles.getPropertyValue("--water-dot-peak").trim() || "#f7f7f2";
      const crestColor =
        styles.getPropertyValue("--water-dot").trim() || "#c9d6df";
      const troughColor =
        styles.getPropertyValue("--water-dot-muted").trim() || "#4e5d6c";

      const baseAlpha = isHero ? 1 : 0.65;

      for (let row = 0; row < rows; row++) {
        // Perspective depth: 0 at distant top horizon -> 1 at foreground bottom
        const depth = rows > 1 ? row / (rows - 1) : 0.5;
        const perspectiveScale = 0.68 + depth * 0.52;
        const baseDotRadius = (isHero ? 1.0 : 0.9) * perspectiveScale;
        const rowY = row * cellH + cellH * 0.5;
        const vFade = Math.sin(
          Math.min(1, Math.max(0.06, (row + 0.5) / rows)) * Math.PI
        );
        const horizonBand = 0.38 + 0.62 * Math.pow(vFade, 0.55);

        for (let col = 0; col < cols; col++) {
          const cellX = col * cellW + cellW * 0.5;

          for (let d = 0; d < BRAILLE_DOTS.length; d++) {
            const [dc, dr] = BRAILLE_DOTS[d];
            const dotX = cellX + (dc - 0.5) * dotStepX;
            const dotY = rowY + (dr - 1.5) * dotStepY;

            // Calm ambient liquid swell field sampled per Braille dot
            const freq = 0.015 + (1 - depth) * 0.014;
            const w1 = Math.sin(dotX * freq - time * 1.15 + dotY * 0.135);
            const w2 = Math.sin(dotX * (freq * 1.85) + time * 0.78 - dotY * 0.11);
            const w3 = Math.cos(dotX * 0.008 - time * 0.48 + depth * 4.2);

            let simHVal = 0;
            let simSlopeX = 0;
            if (!isReduced) {
              const [h, sx] = sampleField(dotX / width, dotY / height);
              simHVal = Math.tanh(h * 0.9);
              simSlopeX = Math.tanh(sx * 1.1);
            }

            // Combine ambient swells with real fluid heightfield displacement
            const rawWave = w1 * 0.54 + w2 * 0.28 + w3 * 0.18 + simHVal * 0.78;
            const crest = Math.pow(
              Math.max(0, Math.min(1.18, (rawWave + 1) * 0.5)),
              1.65
            );
            const simBoost = Math.max(0, simHVal) * 0.28;
            const energy = Math.max(0, Math.min(1.2, crest + simBoost));

            // Displace dots vertically with wave height and subtly sideways as water parts
            const displaceX = -simSlopeX * 2.1 * perspectiveScale;
            const displaceY =
              (rawWave * 1.85 + simHVal * 2.4) * perspectiveScale;

            const isPeak = energy > 0.85;
            const isLit = energy > 0.36;

            let alpha: number;
            if (isPeak) {
              ctx.fillStyle = peakColor;
              alpha = Math.min(
                0.88,
                (0.58 + energy * 0.24) * horizonBand * baseAlpha
              );
            } else if (isLit) {
              ctx.fillStyle = crestColor;
              alpha = Math.min(
                0.7,
                (0.24 + energy * 0.5) * horizonBand * baseAlpha
              );
            } else {
              ctx.fillStyle = troughColor;
              alpha = (0.12 + energy * 0.2) * horizonBand * baseAlpha;
            }

            const radius =
              baseDotRadius * (isPeak ? 1.1 : isLit ? 0.98 : 0.74);

            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(dotX + displaceX, dotY - displaceY, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.globalAlpha = 1;
    }

    function schedule() {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (reduced.matches) {
        prevField.fill(0);
        currField.fill(0);
        nextField.fill(0);
        pointer.inside = false;
        pointer.hasLast = false;
        draw(1.4, true);
        return;
      }
      frame = requestAnimationFrame((now) => {
        const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
        lastTime = now;

        // Fixed 60 Hz fluid simulation steps for consistent wave physics across displays
        simAccum += dt;
        const stepDt = 1 / 60;
        let steps = 0;
        while (simAccum >= stepDt && steps < 3) {
          stepSimulation();
          simAccum -= stepDt;
          steps++;
        }

        draw(now / 1000, false);
        schedule();
      });
    }

    function onPointerMove(event: PointerEvent) {
      if (reduced.matches) return;
      const rect = canvas!.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (!pointer.hasLast) {
        pointer.x = x;
        pointer.y = y;
        pointer.inside = true;
        pointer.hasLast = true;
        // Gentle entry dip when finger enters the water
        disturbAt(x, y, isHero ? -0.32 : -0.18, 1.35);
        return;
      }

      const dx = x - pointer.x;
      const dy = y - pointer.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 1.2) {
        // Interpolate along the stroke so moving the finger parts water continuously
        const segments = Math.min(6, Math.max(1, Math.ceil(dist / 10)));
        const speedScale = Math.min(1.0, 0.35 + dist * 0.022);
        const strength = (isHero ? -0.26 : -0.15) * speedScale / Math.sqrt(segments);
        for (let s = 1; s <= segments; s++) {
          const t = s / segments;
          disturbAt(pointer.x + dx * t, pointer.y + dy * t, strength, 1.25);
        }
        pointer.x = x;
        pointer.y = y;
      }
      pointer.inside = true;
    }

    function onPointerDown(event: PointerEvent) {
      if (reduced.matches) return;
      const rect = canvas!.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointer.x = x;
      pointer.y = y;
      pointer.inside = true;
      pointer.hasLast = true;
      // Finger poke ("bloop"): crisp downward dimple that rebounds upward and radiates
      disturbAt(x, y, isHero ? -1.45 : -0.85, 1.65);
    }

    function onPointerLeave() {
      pointer.inside = false;
      pointer.hasLast = false;
    }

    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) lastTime = 0;
      schedule();
    });
    intersectionObserver.observe(canvas);

    function onWaterPulse(event: Event) {
      if (reduced.matches || !visible || document.hidden) return;
      if (variant === "subtle") return;
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      if (w <= 0 || h <= 0) return;
      const custom = event as CustomEvent<{ strength?: number }>;
      const mult = custom.detail?.strength ?? 1;
      const x = w * (0.28 + Math.random() * 0.44);
      const y = h * 0.5;
      disturbAt(x, y, (isHero ? -1.55 : -1.25) * mult, isMini ? 1.5 : 1.9);
    }

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("emistack:water-pulse", onWaterPulse);
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);

    schedule();

    // Subtle initial ambient "bloop" drops so visitors discover the water physics organically
    let dropTimer1: number | undefined;
    let dropTimer2: number | undefined;
    if (isHero && !reduced.matches) {
      dropTimer1 = window.setTimeout(() => {
        if (!visible || document.hidden || pointer.inside) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w > 0 && h > 0) disturbAt(w * 0.36, h * 0.48, -1.65, 2.0);
      }, 480);
      dropTimer2 = window.setTimeout(() => {
        if (!visible || document.hidden || pointer.inside) return;
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w > 0 && h > 0) disturbAt(w * 0.68, h * 0.52, -1.35, 1.85);
      }, 1150);
    }

    return () => {
      window.clearTimeout(dropTimer1);
      window.clearTimeout(dropTimer2);
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("emistack:water-pulse", onWaterPulse);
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
