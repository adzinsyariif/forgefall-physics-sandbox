// Challenges give the sandbox goals beyond free play: wreck, deliver and launch targets.
import { WORLD } from "./world-scenes.js";

export const CHALLENGES = {
  tower: {
    name: "Topple the Tower",
    desc: "Knock the golden ★ crate off the tower and onto the ground.",
    check(world) {
      const g = world.goldenBody;
      if (!g) return { progress: 0, done: false };
      const startY = WORLD.groundY - 22 - 8 * 45;
      const progress = Math.max(0, Math.min(1, (g.y - startY) / (WORLD.groundY - 40 - startY)));
      return { progress, done: g.y > WORLD.groundY - 70 };
    },
  },
  bridge: {
    name: "Bridge Delivery",
    desc: "Drive or carry the golden ball into the green GOAL ZONE.",
    check(world) {
      const g = world.goldenBody, z = world.goalZone;
      if (!g || !z) return { progress: 0, done: false };
      const inside = g.x > z.x && g.x < z.x + z.w && g.y > z.y && g.y < z.y + z.h;
      const progress = inside ? 1 : Math.max(0, 1 - Math.abs(g.x - (z.x + z.w / 2)) / 900);
      return { progress, done: inside };
    },
  },
  catapult: {
    name: "Catapult Strike",
    desc: "Launch anything into the target zone and knock the golden crate down.",
    check(world) {
      const g = world.goldenBody;
      if (!g) return { progress: 0, done: false };
      const moved = Math.hypot(g.x - g.spawnX, g.y - g.spawnY);
      return { progress: Math.min(1, moved / 160), done: moved > 140 || g.y > WORLD.groundY - 80 };
    },
  },
  pendulum: {
    name: "Pendulum Wreck",
    desc: "Swing the boulder and smash the golden crate off the pyramid.",
    check(world) {
      const g = world.goldenBody;
      if (!g) return { progress: 0, done: false };
      const moved = Math.hypot(g.x - g.spawnX, g.y - g.spawnY);
      return { progress: Math.min(1, moved / 180), done: moved > 160 };
    },
  },
  empty: {
    name: "Free Build",
    desc: "No target. Weld a vehicle, stack a tower, blast it apart — your yard, your rules.",
    check(world) {
      const built = world.bodies.filter((b) => !b.isStatic).length;
      return { progress: Math.min(1, built / 25), done: built >= 25 };
    },
  },
};

export function starsFor(progress, done) {
  if (done) return "★★★";
  if (progress > 0.66) return "★★☆";
  if (progress > 0.33) return "★☆☆";
  return "☆☆☆";
}
