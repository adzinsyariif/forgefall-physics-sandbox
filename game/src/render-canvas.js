// Canvas renderer: sky, ground, goal zones, bodies with material finishes, joints and effects.
import { WORLD } from "./world-scenes.js";
import { jointAnchorWorld } from "./physics-joints.js";
import { drawWoodGrain, drawSteelFinish, drawGlassFinish, drawRubberFinish, drawGoldenFinish, materialPalette } from "./render-materials.js";

export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  let view = { scale: 1, ox: 0, oy: 0 };
  function resize() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(640, Math.floor(rect.width));
    canvas.height = Math.max(420, Math.floor(rect.height));
    const sx = canvas.width / WORLD.width, sy = canvas.height / WORLD.height;
    view.scale = Math.min(sx, sy);
    view.ox = (canvas.width - WORLD.width * view.scale) / 2;
    view.oy = (canvas.height - WORLD.height * view.scale) / 2;
  }
  function toWorld(px, py) {
    return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
  }
  function drawSkyAndGround(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    grad.addColorStop(0, "#7dd3fc"); grad.addColorStop(0.55, "#bae6fd"); grad.addColorStop(1, "#e0f2fe");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 317 + time * 6) % (WORLD.width + 240)) - 120;
      const cy = 70 + (i % 3) * 46;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 17, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 38, cy + 5, 44, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath(); ctx.arc(1460, 92, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(251,191,36,0.25)";
    ctx.beginPath(); ctx.arc(1460, 92, 66, 0, Math.PI * 2); ctx.fill();
    // Distant hills and workshop skyline give the yard depth.
    ctx.fillStyle = "#86efac";
    ctx.beginPath();
    ctx.moveTo(0, WORLD.groundY);
    for (let x = 0; x <= WORLD.width; x += 80) ctx.lineTo(x, WORLD.groundY - 46 - Math.sin(x * 0.008) * 30);
    ctx.lineTo(WORLD.width, WORLD.groundY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#78716c";
    ctx.fillRect(0, WORLD.groundY, WORLD.width, WORLD.height - WORLD.groundY);
    ctx.fillStyle = "#57534e";
    for (let x = 0; x < WORLD.width; x += 64) ctx.fillRect(x, WORLD.groundY, 3, 26);
    ctx.fillStyle = "#a8a29e";
    ctx.fillRect(0, WORLD.groundY, WORLD.width, 5);
  }
  function drawGoalZone(zone) {
    if (!zone) return;
    ctx.save();
    ctx.fillStyle = "rgba(34,197,94,0.20)";
    ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 7]);
    ctx.strokeRect(zone.x, zone.y, zone.w, zone.h);
    ctx.setLineDash([]);
    ctx.fillStyle = "#14532d";
    ctx.font = "bold 17px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("GOAL ZONE", zone.x + zone.w / 2, zone.y + 24);
    ctx.restore();
  }
  function drawBody(body) {
    ctx.save();
    ctx.translate(body.x, body.y);
    ctx.rotate(body.angle);
    const pal = materialPalette(body.material);
    if (body.isStatic) {
      ctx.fillStyle = "#44403c";
      ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
      ctx.fillStyle = "#a8a29e";
      ctx.fillRect(-body.w / 2, -body.h / 2, body.w, 5);
      ctx.restore();
      return;
    }
    if (body.shape === "circle") {
      if (body.isBalloon) {
        ctx.fillStyle = "#f472b6";
        ctx.beginPath(); ctx.ellipse(0, 0, body.r * 0.88, body.r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#be185d"; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, body.r); ctx.lineTo(0, body.r + 12); ctx.stroke();
      } else if (body.isWheel) {
        drawRubberFinish(ctx, 0, 0, true, body.r);
        ctx.fillStyle = "#cbd5e1";
        ctx.beginPath(); ctx.arc(0, 0, body.r * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#475569";
        ctx.beginPath(); ctx.arc(0, 0, body.r * 0.16, 0, Math.PI * 2); ctx.fill();
      } else if (body.part === "boulder") {
        ctx.fillStyle = "#6b7280";
        ctx.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2, rr = body.r * (0.88 + 0.12 * Math.sin(body.id * 3 + i * 2.1));
          const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#374151"; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.strokeStyle = "rgba(31,41,55,0.5)";
        ctx.beginPath(); ctx.moveTo(-body.r * 0.5, -body.r * 0.2); ctx.lineTo(body.r * 0.1, body.r * 0.3); ctx.lineTo(body.r * 0.55, -body.r * 0.1); ctx.stroke();
      } else if (body.isGolden) {
        const grad = ctx.createRadialGradient(-body.r * 0.3, -body.r * 0.3, 2, 0, 0, body.r);
        grad.addColorStop(0, "#fde68a"); grad.addColorStop(1, "#d97706");
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, body.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#92400e"; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.fillStyle = "#78350f";
        ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("★", 0, 1);
      } else {
        ctx.fillStyle = body.material === "rubber" ? "#1e293b" : "#38bdf8";
        ctx.beginPath(); ctx.arc(0, 0, body.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(2,132,199,0.8)"; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.beginPath(); ctx.ellipse(-body.r * 0.35, -body.r * 0.4, body.r * 0.28, body.r * 0.16, -0.6, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      if (body.isGolden) drawGoldenFinish(ctx, body.w, body.h);
      else if (body.material === "steel") drawSteelFinish(ctx, body.w, body.h);
      else if (body.material === "glass") drawGlassFinish(ctx, body.w, body.h);
      else if (body.material === "rubber") drawRubberFinish(ctx, body.w, body.h, false, 0);
      else { ctx.fillStyle = pal.color; ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h); drawWoodGrain(ctx, body.w, body.h, body.id); }
      ctx.strokeStyle = body.isGolden ? "#92400e" : pal.edge;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(-body.w / 2, -body.h / 2, body.w, body.h);
      if (body.part === "crate" && !body.isGolden) {
        ctx.strokeStyle = "rgba(0,0,0,0.28)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-body.w / 2, -body.h / 2); ctx.lineTo(body.w / 2, body.h / 2);
        ctx.moveTo(body.w / 2, -body.h / 2); ctx.lineTo(-body.w / 2, body.h / 2);
        ctx.stroke();
      }
      if (body.part === "barrel") {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(-body.w / 2, -body.h * 0.18, body.w, 5);
        ctx.fillRect(-body.w / 2, body.h * 0.18, body.w, 5);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("TNT", 0, 4);
      }
    }
    if (body.hitFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.65, body.hitFlash)})`;
      if (body.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, body.r, 0, Math.PI * 2); ctx.fill(); }
      else ctx.fillRect(-body.w / 2, -body.h / 2, body.w, body.h);
    }
    ctx.restore();
  }
  function drawJoints(joints) {
    for (const j of joints) {
      if (j.broken) continue;
      const pa = jointAnchorWorld(j.a, j.la), pb = jointAnchorWorld(j.b, j.lb);
      ctx.save();
      if (j.type === "weld") {
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(pa.x, pa.y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#78350f";
        ctx.beginPath(); ctx.arc(pa.x, pa.y, 2.6, 0, Math.PI * 2); ctx.fill();
      } else if (j.type === "spring") {
        ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 3;
        ctx.beginPath();
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = pa.x + (pb.x - pa.x) * t + Math.sin(t * Math.PI * 8) * 7;
          const y = pa.y + (pb.y - pa.y) * t + Math.cos(t * Math.PI * 8) * 7;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        ctx.strokeStyle = "#92400e"; ctx.lineWidth = 3.4;
        ctx.setLineDash([7, 4]);
        ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      }
      ctx.restore();
    }
  }
  function drawParticles(particles) {
    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function drawGhost(ghost) {
    if (!ghost) return;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle);
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3; ctx.setLineDash([8, 5]);
    if (ghost.shape === "circle") { ctx.beginPath(); ctx.arc(0, 0, ghost.r, 0, Math.PI * 2); ctx.stroke(); }
    else ctx.strokeRect(-ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h);
    ctx.restore();
  }
  function render(world, ghost, time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    drawSkyAndGround(time);
    drawGoalZone(world.goalZone);
    for (const body of world.bodies) if (body.isStatic) drawBody(body);
    for (const body of world.bodies) if (!body.isStatic) drawBody(body);
    drawJoints(world.joints);
    drawParticles(world.particles);
    drawGhost(ghost);
  }
  return { resize, render, toWorld, view };
}
