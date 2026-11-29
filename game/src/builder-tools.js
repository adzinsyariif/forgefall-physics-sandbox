// Builder tools: place, grab-and-throw, weld/spring/rope linking, blast and erase.
import { createBody, PART_CATALOG } from "./physics-rigid-bodies.js";
import { createJoint } from "./physics-joints.js";

export function bodyAtPoint(world, x, y) {
  for (let i = world.bodies.length - 1; i >= 0; i--) {
    const b = world.bodies[i];
    if (b.isStatic) continue;
    if (b.shape === "circle") {
      if (Math.hypot(x - b.x, y - b.y) <= b.r + 4) return b;
    } else {
      const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
      const lx = (x - b.x) * c - (y - b.y) * s, ly = (x - b.x) * s + (y - b.y) * c;
      if (Math.abs(lx) <= b.w / 2 + 4 && Math.abs(ly) <= b.h / 2 + 4) return b;
    }
  }
  return null;
}

export function placePart(world, state, x, y) {
  const body = createBody(state.part, state.material, x, y, state.ghostAngle);
  world.bodies.push(body);
  return body;
}

export function ghostFor(state, x, y) {
  const def = PART_CATALOG[state.part];
  return { shape: def.shape, w: def.w || 0, h: def.h || 0, r: def.r || 0, x, y, angle: state.ghostAngle };
}

export function linkBodies(world, tool, first, second, x, y) {
  const type = tool === "weld" ? "weld" : tool === "spring" ? "spring" : "rope";
  const joint = createJoint(type, first, second, x, y);
  world.joints.push(joint);
  return joint;
}

export function blastAt(world, x, y, power) {
  const radius = 260;
  for (const b of world.bodies) {
    if (b.isStatic) continue;
    const dx = b.x - x, dy = b.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist > radius) continue;
    const fall = 1 - dist / radius;
    const nx = dist > 1 ? dx / dist : 0, ny = dist > 1 ? dy / dist : -1;
    b.vx += nx * power * fall / Math.sqrt(b.mass);
    b.vy += (ny * power * fall - power * 0.35 * fall) / Math.sqrt(b.mass);
    b.va += (Math.random() - 0.5) * 6 * fall;
    b.hitFlash = 0.6;
    b.sleepTime = 0;
  }
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 380;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
      life: 0.5 + Math.random() * 0.7, maxLife: 1.2,
      size: 3 + Math.random() * 6,
      color: ["#f59e0b", "#ef4444", "#fbbf24", "#78716c"][i % 4],
    });
  }
}

export function eraseAt(world, x, y) {
  const body = bodyAtPoint(world, x, y);
  if (!body) return false;
  world.bodies = world.bodies.filter((b) => b !== body);
  world.joints = world.joints.filter((j) => j.a !== body && j.b !== body);
  if (world.goldenBody === body) world.goldenBody = null;
  return true;
}

export function spawnImpactParticles(world, x, y, strength) {
  const count = Math.min(10, 2 + Math.floor(strength / 220));
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 8,
      vx: (Math.random() - 0.5) * 160, vy: -40 - Math.random() * 110,
      life: 0.35 + Math.random() * 0.35, maxLife: 0.7,
      size: 2 + Math.random() * 3.4, color: "#d6d3d1",
    });
  }
}
