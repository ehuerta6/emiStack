export {};

// Isolated Vite development entry at /emiStack/water.html. No production import.
const band = document.createElement("canvas");
band.id = "water";
band.setAttribute("aria-hidden", "true");
const context = band.getContext("2d");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let visible = false;
let frame = 0;
let lastDraw = 0;
let ripple: { x: number; y: number; start: number } | undefined;

function draw(ctx: CanvasRenderingContext2D, time: number) {
  const width = band.clientWidth;
  const height = band.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  const pixelsX = Math.round(width * scale);
  const pixelsY = Math.round(height * scale);
  if (band.width !== pixelsX || band.height !== pixelsY) {
    band.width = pixelsX;
    band.height = pixelsY;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  ctx.clearRect(0, 0, width, height);
  const light = ctx.createLinearGradient(0, 0, width, 0);
  light.addColorStop(0, "#235780");
  light.addColorStop(0.42 + 0.08 * Math.sin(time), "#51bfcd");
  light.addColorStop(0.55 + 0.08 * Math.sin(time), "#d5f7ff");
  light.addColorStop(1, "#326aab");
  ctx.strokeStyle = light;
  const age = ripple ? time - ripple.start : 0;
  if (age > 1.6) ripple = undefined;

  // Draw spaced wave crests in perspective. One damped circular disturbance
  // travels across the surface, compressed along the viewer's line of sight.
  for (let i = 0; i < 28; i++) {
    const depth = i / 28;
    const y = 16 + depth * depth * 64;
    ctx.globalAlpha = Math.sin(depth * Math.PI) * (0.44 + 0.25 * Math.sin(i * 4 + time));
    ctx.beginPath();
    for (let x = 0; x <= width + 4; x += 4) {
      const swell = Math.sin(x * 0.019 + time + i * 0.24) * 5
        + Math.cos(x * 0.044 - time * 1.7 + i * 0.4) * 2;
      let offset = 0;
      if (ripple) {
        const distance = Math.hypot(x - ripple.x, (y - ripple.y) * 2.8);
        const phase = distance - age * 135;
        offset = 9 * Math.sin(phase * 0.17) * Math.exp(-phase * phase / 2300)
          * (1 - age / 1.6);
      }
      ctx.lineTo(x, y + swell + offset);
    }
    ctx.stroke();
  }
}

function refresh() {
  cancelAnimationFrame(frame);
  if (!context || !visible || document.hidden) return;
  if (reduced.matches) {
    ripple = undefined;
    draw(context, 0);
    return;
  }
  frame = requestAnimationFrame((now) => {
    if (now - lastDraw >= 32) {
      draw(context, now / 1000);
      lastDraw = now;
    }
    refresh();
  });
}

function disturb(event: PointerEvent) {
  if (reduced.matches || !visible) return;
  ripple = { x: event.offsetX, y: event.offsetY, start: performance.now() / 1000 };
}

band.addEventListener("pointerdown", disturb);
band.addEventListener("pointermove", disturb);
reduced.addEventListener("change", refresh);
document.addEventListener("visibilitychange", refresh);
new ResizeObserver(refresh).observe(band);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  refresh();
}).observe(band);

// Attach only on Overview, including when returning from a different view.
function attach() {
  if (!band.isConnected) document.querySelector(".overview-intro")?.append(band);
}
new MutationObserver(attach).observe(document.getElementById("root")!, {
  childList: true,
  subtree: true,
});
attach();
