// Joints that weld parts into vehicles and structures: rigid welds, springs and ropes.
let nextJointId = 1;

export function createJoint(type, bodyA, bodyB, worldX, worldY, worldBX, worldBY) {
  // Each body gets its own anchor point; the second defaults to body B's centre.
  // A weld pins both bodies at the same shared point; ropes and springs span two points.
  const bx = worldBX === undefined ? (type === "weld" ? worldX : bodyB.x) : worldBX;
  const by = worldBY === undefined ? (type === "weld" ? worldY : bodyB.y) : worldBY;
  const toLocal = (body, px, py) => {
    const c = Math.cos(-body.angle), s = Math.sin(-body.angle);
    const dx = px - body.x, dy = py - body.y;
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  };
  const la = toLocal(bodyA, worldX, worldY), lb = toLocal(bodyB, bx, by);
  // Rest length is the distance between the two anchor points at creation time,
  // so a rope or spring starts neither stretched nor slack.
  const anchorDist = Math.hypot(bx - worldX, by - worldY);
  return {
    id: nextJointId++, type, a: bodyA, b: bodyB, la, lb,
    restLength: Math.max(4, anchorDist),
    restAngle: bodyB.angle - bodyA.angle,
    stiffness: type === "spring" ? 0.08 : 1,
    broken: false, stress: 0,
  };
}

export function jointAnchorWorld(body, local) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  return { x: body.x + local.x * c - local.y * s, y: body.y + local.x * s + local.y * c };
}

export function solveJoint(joint) {
  if (joint.broken) return;
  const { a, b } = joint;
  if (a.isStatic && b.isStatic) return;
  const pa = jointAnchorWorld(a, joint.la), pb = jointAnchorWorld(b, joint.lb);
  let dx = pb.x - pa.x, dy = pb.y - pa.y;
  const dist = Math.hypot(dx, dy);
  if (joint.type === "rope" && dist <= joint.restLength) { joint.stress = 0; return; }
  if (dist < 0.0001) return;
  dx /= dist; dy /= dist;
  const target = joint.type === "weld" ? 0 : joint.restLength;
  const error = (dist - target) * (joint.type === "spring" ? joint.stiffness : 0.9);
  joint.stress = Math.abs(dist - target);
  if (joint.type !== "spring" && joint.stress > 300) { joint.broken = true; return; }
  const totalInv = a.invMass + b.invMass;
  if (totalInv === 0) return;
  const shareA = a.invMass / totalInv, shareB = b.invMass / totalInv;
  if (!a.isStatic) { a.x += dx * error * shareA; a.y += dy * error * shareA; }
  if (!b.isStatic) { b.x -= dx * error * shareB; b.y -= dy * error * shareB; }
  // Velocity damping along the joint keeps welded vehicles from jittering apart.
  const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
  const along = rvx * dx + rvy * dy;
  const damp = joint.type === "spring" ? 0.25 : 0.6;
  if (!a.isStatic) { a.vx += dx * along * damp * shareA; a.vy += dy * along * damp * shareA; }
  if (!b.isStatic) { b.vx -= dx * along * damp * shareB; b.vy -= dy * along * damp * shareB; }
  if (joint.type === "weld") {
    const angleError = (b.angle - a.angle - joint.restAngle) * 0.5;
    const totalInvI = a.invInertia + b.invInertia;
    if (totalInvI > 0) {
      if (!a.isStatic) { a.angle += angleError * (a.invInertia / totalInvI); a.va += (b.va - a.va) * 0.4 * (a.invInertia / totalInvI); }
      if (!b.isStatic) { b.angle -= angleError * (b.invInertia / totalInvI); b.va += (a.va - b.va) * 0.4 * (b.invInertia / totalInvI); }
    }
  }
}

export function jointsOfBody(joints, body) {
  return joints.filter((j) => !j.broken && (j.a === body || j.b === body));
}
