// Rigid body definitions: shapes, materials, mass and inertia for every sandbox part.
export const MATERIALS = {
  wood:   { density: 0.6, friction: 0.55, restitution: 0.18, color: "#b45309", edge: "#7c2d12", label: "Wood" },
  steel:  { density: 2.4, friction: 0.35, restitution: 0.08, color: "#94a3b8", edge: "#475569", label: "Steel" },
  glass:  { density: 0.9, friction: 0.25, restitution: 0.30, color: "#7dd3fc", edge: "#0369a1", label: "Glass" },
  rubber: { density: 0.7, friction: 0.80, restitution: 0.82, color: "#334155", edge: "#0f172a", label: "Rubber" },
};

export const PART_CATALOG = {
  crate:   { shape: "box",    w: 44, h: 44,  name: "Crate" },
  plank:   { shape: "box",    w: 150, h: 18, name: "Plank" },
  beam:    { shape: "box",    w: 190, h: 24, name: "Beam" },
  ball:    { shape: "circle", r: 22,       name: "Ball" },
  wheel:   { shape: "circle", r: 26,       name: "Wheel" },
  boulder: { shape: "circle", r: 34,       name: "Boulder" },
  barrel:  { shape: "box",    w: 38, h: 54, name: "Barrel" },
  balloon: { shape: "circle", r: 26,       name: "Balloon" },
};

let nextBodyId = 1;

export function createBody(partKey, materialKey, x, y, angle) {
  const def = PART_CATALOG[partKey] || PART_CATALOG.crate;
  const mat = MATERIALS[materialKey] || MATERIALS.wood;
  const area = def.shape === "circle" ? Math.PI * def.r * def.r : def.w * def.h;
  const mass = Math.max(0.2, (area / 1000) * mat.density);
  let inertia;
  if (def.shape === "circle") inertia = 0.5 * mass * def.r * def.r;
  else inertia = (mass * (def.w * def.w + def.h * def.h)) / 12;
  return {
    id: nextBodyId++,
    part: partKey, material: materialKey, shape: def.shape,
    w: def.w || 0, h: def.h || 0, r: def.r || 0,
    x, y, angle: angle || 0, vx: 0, vy: 0, va: 0,
    mass, invMass: 1 / mass, inertia, invInertia: 1 / inertia,
    friction: mat.friction, restitution: mat.restitution,
    isStatic: false, isGolden: false, isWheel: partKey === "wheel",
    isBalloon: partKey === "balloon", broken: false,
    spawnX: x, spawnY: y, hitFlash: 0, sleepTime: 0,
  };
}

export function createStaticPlatform(x, y, w, h, angle) {
  return {
    id: nextBodyId++, part: "platform", material: "steel", shape: "box",
    w, h, r: 0, x, y, angle: angle || 0, vx: 0, vy: 0, va: 0,
    mass: Infinity, invMass: 0, inertia: Infinity, invInertia: 0,
    friction: 0.7, restitution: 0.05, isStatic: true, isGolden: false,
    isWheel: false, isBalloon: false, broken: false, spawnX: x, spawnY: y, hitFlash: 0, sleepTime: 0,
  };
}

export function bodyCorners(body) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  const hw = body.w / 2, hh = body.h / 2;
  return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([lx, ly]) => ({
    x: body.x + lx * c - ly * s, y: body.y + lx * s + ly * c,
  }));
}

export function bodyAxes(body) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  return [{ x: c, y: s }, { x: -s, y: c }];
}

export function pointVelocity(body, px, py) {
  const rx = px - body.x, ry = py - body.y;
  return { x: body.vx - body.va * ry, y: body.vy + body.va * rx };
}

export function applyImpulseAt(body, ix, iy, px, py) {
  if (body.isStatic) return;
  body.vx += ix * body.invMass;
  body.vy += iy * body.invMass;
  const rx = px - body.x, ry = py - body.y;
  body.va += (rx * iy - ry * ix) * body.invInertia;
}

export function kineticEnergy(body) {
  if (body.isStatic) return 0;
  return 0.5 * body.mass * (body.vx * body.vx + body.vy * body.vy) + 0.5 * body.inertia * body.va * body.va;
}
