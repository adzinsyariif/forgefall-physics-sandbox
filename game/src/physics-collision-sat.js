// Collision detection (SAT for boxes, analytic for circles) and impulse resolution.
import { bodyCorners, bodyAxes, pointVelocity, applyImpulseAt } from "./physics-rigid-bodies.js";

function projectCorners(corners, axis) {
  let min = Infinity, max = -Infinity;
  for (const p of corners) {
    const d = p.x * axis.x + p.y * axis.y;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

export function collideBoxBox(a, b) {
  const ca = bodyCorners(a), cb = bodyCorners(b);
  const axes = [...bodyAxes(a), ...bodyAxes(b)];
  let bestOverlap = Infinity, bestAxis = null;
  for (const axis of axes) {
    const pa = projectCorners(ca, axis), pb = projectCorners(cb, axis);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (overlap < bestOverlap) { bestOverlap = overlap; bestAxis = axis; }
  }
  let nx = bestAxis.x, ny = bestAxis.y;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  // Contact point: deepest corner of each box inside the other, averaged.
  const deepest = (corners, other) => {
    let best = null, bestD = -Infinity;
    for (const p of corners) {
      const d = (p.x - other.x) * nx + (p.y - other.y) * ny;
      if (d > bestD) { bestD = d; best = p; }
    }
    return best;
  };
  const pa = deepest(ca, b), pb = deepest(cb, a);
  return { nx, ny, depth: bestOverlap, px: (pa.x + pb.x) / 2, py: (pa.y + pb.y) / 2 };
}

export function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const distSq = dx * dx + dy * dy, rSum = a.r + b.r;
  if (distSq >= rSum * rSum) return null;
  const dist = Math.sqrt(distSq) || 0.0001;
  return { nx: dx / dist, ny: dy / dist, depth: rSum - dist, px: a.x + (dx / dist) * a.r, py: a.y + (dy / dist) * a.r };
}

export function collideCircleBox(circle, box, flip) {
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  const dx = circle.x - box.x, dy = circle.y - box.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const hw = box.w / 2, hh = box.h / 2;
  const cx = Math.max(-hw, Math.min(hw, lx)), cy = Math.max(-hh, Math.min(hh, ly));
  const ddx = lx - cx, ddy = ly - cy;
  const distSq = ddx * ddx + ddy * ddy;
  if (distSq > circle.r * circle.r) return null;
  let nlx, nly, depth, plx, ply;
  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    nlx = ddx / dist; nly = ddy / dist; depth = circle.r - dist; plx = cx; ply = cy;
  } else {
    // Centre inside the box: push out along the shallowest face.
    const px = hw - Math.abs(lx), py = hh - Math.abs(ly);
    if (px < py) { nlx = lx >= 0 ? 1 : -1; nly = 0; depth = px + circle.r; plx = nlx * hw; ply = ly; }
    else { nlx = 0; nly = ly >= 0 ? 1 : -1; depth = py + circle.r; plx = lx; ply = nly * hh; }
  }
  const bc = Math.cos(box.angle), bs = Math.sin(box.angle);
  let nx = nlx * bc - nly * bs, ny = nlx * bs + nly * bc;
  if (flip) { nx = -nx; ny = -ny; }
  return { nx, ny, depth, px: box.x + plx * bc - ply * bs, py: box.y + plx * bs + ply * bc };
}

export function detectCollision(a, b) {
  if (a.shape === "circle" && b.shape === "circle") return collideCircleCircle(a, b);
  if (a.shape === "box" && b.shape === "box") return collideBoxBox(a, b);
  if (a.shape === "circle" && b.shape === "box") {
    const hit = collideCircleBox(a, b, false);
    if (hit) { hit.nx = -hit.nx; hit.ny = -hit.ny; }
    return hit;
  }
  return collideCircleBox(b, a, false);
}

export function resolveCollision(a, b, hit, onImpact) {
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  // Positional correction split by inverse mass keeps stacks from sinking.
  const percent = 0.85, slop = 0.4;
  const corr = Math.max(hit.depth - slop, 0) * percent / totalInv;
  if (!a.isStatic) { a.x -= hit.nx * corr * a.invMass; a.y -= hit.ny * corr * a.invMass; }
  if (!b.isStatic) { b.x += hit.nx * corr * b.invMass; b.y += hit.ny * corr * b.invMass; }
  const va = pointVelocity(a, hit.px, hit.py), vb = pointVelocity(b, hit.px, hit.py);
  const rvx = vb.x - va.x, rvy = vb.y - va.y;
  const velAlongNormal = rvx * hit.nx + rvy * hit.ny;
  if (velAlongNormal > 0) return;
  const restitution = Math.min(a.restitution, b.restitution);
  const rax = hit.px - a.x, ray = hit.py - a.y, rbx = hit.px - b.x, rby = hit.py - b.y;
  const raCrossN = rax * hit.ny - ray * hit.nx, rbCrossN = rbx * hit.ny - rby * hit.nx;
  const effMass = totalInv + raCrossN * raCrossN * a.invInertia + rbCrossN * rbCrossN * b.invInertia;
  const j = -(1 + restitution) * velAlongNormal / effMass;
  applyImpulseAt(a, -j * hit.nx, -j * hit.ny, hit.px, hit.py);
  applyImpulseAt(b, j * hit.nx, j * hit.ny, hit.px, hit.py);
  // Friction along the tangent, clamped by Coulomb's law.
  const tx = -hit.ny, ty = hit.nx;
  const va2 = pointVelocity(a, hit.px, hit.py), vb2 = pointVelocity(b, hit.px, hit.py);
  const vt = (vb2.x - va2.x) * tx + (vb2.y - va2.y) * ty;
  const raCrossT = rax * ty - ray * tx, rbCrossT = rbx * ty - rby * tx;
  const effMassT = totalInv + raCrossT * raCrossT * a.invInertia + rbCrossT * rbCrossT * b.invInertia;
  const mu = Math.sqrt(a.friction * b.friction);
  let jt = -vt / effMassT;
  jt = Math.max(-mu * j, Math.min(mu * j, jt));
  applyImpulseAt(a, -jt * tx, -jt * ty, hit.px, hit.py);
  applyImpulseAt(b, jt * tx, jt * ty, hit.px, hit.py);
  if (onImpact && Math.abs(j) > 60) onImpact(a, b, Math.abs(j), hit);
}
