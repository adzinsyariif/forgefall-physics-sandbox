// Material rendering: wood grain, brushed steel, glass shine and rubber tread, all procedural.
import { MATERIALS } from "./physics-rigid-bodies.js";

export function drawWoodGrain(ctx, w, h, seed) {
  ctx.strokeStyle = "rgba(124,45,18,0.45)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const y = -h / 2 + ((i + 0.5) * h) / 4 + Math.sin(seed * 7 + i * 3) * 2;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 3, y);
    ctx.bezierCurveTo(-w / 6, y + 3, w / 6, y - 3, w / 2 - 3, y + 1);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(69,26,3,0.55)";
  ctx.beginPath();
  ctx.arc(Math.sin(seed * 13) * w * 0.25, Math.cos(seed * 5) * h * 0.2, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawSteelFinish(ctx, w, h) {
  const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  grad.addColorStop(0, "#cbd5e1"); grad.addColorStop(0.5, "#94a3b8"); grad.addColorStop(1, "#64748b");
  ctx.fillStyle = grad;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = "#334155";
  const r = Math.min(3.4, h * 0.14);
  for (const [x, y] of [[-w / 2 + 7, -h / 2 + 7], [w / 2 - 7, -h / 2 + 7], [-w / 2 + 7, h / 2 - 7], [w / 2 - 7, h / 2 - 7]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawGlassFinish(ctx, w, h) {
  ctx.fillStyle = "rgba(125,211,252,0.55)";
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 6, h / 2 - 8);
  ctx.lineTo(-w / 6, -h / 2 + 8);
  ctx.moveTo(-w / 6 + 8, h / 2 - 8);
  ctx.lineTo(w / 8, -h / 2 + 8);
  ctx.stroke();
}

export function drawRubberFinish(ctx, w, h, isCircle, r) {
  ctx.fillStyle = "#1e293b";
  if (isCircle) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); }
  else ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  if (isCircle) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
      ctx.lineTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97);
      ctx.stroke();
    }
  }
}

export function drawGoldenFinish(ctx, w, h) {
  const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
  grad.addColorStop(0, "#fde68a"); grad.addColorStop(0.5, "#f59e0b"); grad.addColorStop(1, "#b45309");
  ctx.fillStyle = grad;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = "#78350f";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("★", 0, 1);
}

export function materialPalette(materialKey) {
  return MATERIALS[materialKey] || MATERIALS.wood;
}
