// Preset scenes: each one is a built structure the player can wreck, drive or launch.
import { createBody, createStaticPlatform } from "./physics-rigid-bodies.js";
import { createJoint } from "./physics-joints.js";

export const WORLD = { width: 1600, height: 900, groundY: 800 };

export function buildGroundAndWalls(world) {
  world.bodies.push(createStaticPlatform(WORLD.width / 2, WORLD.groundY + 40, WORLD.width + 400, 80, 0));
  world.bodies.push(createStaticPlatform(-30, WORLD.height / 2, 60, WORLD.height + 400, 0));
  world.bodies.push(createStaticPlatform(WORLD.width + 30, WORLD.height / 2, 60, WORLD.height + 400, 0));
}

function add(world, part, material, x, y, angle) {
  const body = createBody(part, material, x, y, angle || 0);
  world.bodies.push(body);
  return body;
}

export function sceneTowerWreck(world) {
  const baseX = 1050;
  for (let row = 0; row < 7; row++) {
    const y = WORLD.groundY - 22 - row * 45;
    const cols = row % 2 === 0 ? [-46, 0, 46] : [-23, 23];
    for (const dx of cols) add(world, "crate", row > 4 ? "glass" : "wood", baseX + dx, y, 0);
  }
  add(world, "plank", "wood", baseX, WORLD.groundY - 22 - 7 * 45, 0);
  const golden = add(world, "crate", "steel", baseX, WORLD.groundY - 22 - 8 * 45, 0);
  golden.isGolden = true;
  world.goldenBody = golden;
  // A loaded catapult arm on the left, ready to fire a boulder at the tower.
  const pivot = add(world, "crate", "steel", 330, WORLD.groundY - 22, 0);
  const arm = add(world, "beam", "wood", 430, WORLD.groundY - 60, -0.35);
  world.joints.push(createJoint("weld", pivot, arm, 360, WORLD.groundY - 40));
  add(world, "boulder", "steel", 520, WORLD.groundY - 110, 0);
  add(world, "ball", "rubber", 220, WORLD.groundY - 22, 0);
  add(world, "ball", "rubber", 270, WORLD.groundY - 22, 0);
}

export function sceneBridgeRun(world) {
  world.bodies.push(createStaticPlatform(300, WORLD.groundY - 90, 560, 36, 0));
  world.bodies.push(createStaticPlatform(1300, WORLD.groundY - 90, 560, 36, 0));
  // Player-built plank bridge across the gap, already sagging under its own weight.
  const planks = [];
  for (let i = 0; i < 6; i++) {
    planks.push(add(world, "plank", "wood", 585 + i * 86, WORLD.groundY - 112 + Math.sin(i * 1.3) * 2, (i - 2.5) * 0.012));
  }
  for (let i = 0; i < planks.length - 1; i++) {
    world.joints.push(createJoint("weld", planks[i], planks[i + 1], planks[i].x + 43, planks[i].y));
  }
  // A little welded buggy waiting to cross.
  const chassis = add(world, "plank", "steel", 330, WORLD.groundY - 160, 0);
  const w1 = add(world, "wheel", "rubber", 290, WORLD.groundY - 128, 0);
  const w2 = add(world, "wheel", "rubber", 375, WORLD.groundY - 128, 0);
  const cabin = add(world, "crate", "glass", 335, WORLD.groundY - 200, 0);
  world.joints.push(createJoint("weld", chassis, w1, 290, WORLD.groundY - 140));
  world.joints.push(createJoint("weld", chassis, w2, 375, WORLD.groundY - 140));
  world.joints.push(createJoint("weld", chassis, cabin, 335, WORLD.groundY - 178));
  const golden = add(world, "ball", "steel", 1280, WORLD.groundY - 130, 0);
  golden.isGolden = true;
  world.goldenBody = golden;
  world.goalZone = { x: 1180, y: WORLD.groundY - 180, w: 220, h: 90 };
}

export function sceneCatapultLab(world) {
  world.bodies.push(createStaticPlatform(1180, WORLD.groundY - 140, 320, 30, 0));
  const base = add(world, "beam", "steel", 300, WORLD.groundY - 14, 0);
  const arm = add(world, "beam", "wood", 330, WORLD.groundY - 90, 0.5);
  world.joints.push(createJoint("weld", base, arm, 305, WORLD.groundY - 30));
  const weight = add(world, "boulder", "steel", 250, WORLD.groundY - 150, 0);
  world.joints.push(createJoint("rope", arm, weight, 260, WORLD.groundY - 130, 250, WORLD.groundY - 150));
  add(world, "ball", "rubber", 440, WORLD.groundY - 120, 0);
  const golden = add(world, "crate", "steel", 1180, WORLD.groundY - 180, 0);
  golden.isGolden = true;
  world.goldenBody = golden;
  for (let i = 0; i < 4; i++) add(world, "crate", "wood", 1080 + i * 46, WORLD.groundY - 22, 0);
  world.goalZone = { x: 1020, y: WORLD.groundY - 260, w: 320, h: 260 };
}

export function scenePendulumYard(world) {
  const anchor = createStaticPlatform(800, 90, 220, 26, 0);
  world.bodies.push(anchor);
  const bob = add(world, "boulder", "steel", 800, 430, 0);
  world.joints.push(createJoint("rope", anchor, bob, 800, 103, 800, 430));
  const bob2 = add(world, "ball", "rubber", 480, 380, 0);
  world.joints.push(createJoint("spring", anchor, bob2, 720, 103, 480, 380));
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4 - row; col++) {
      add(world, "crate", "wood", 760 + col * 46 + row * 23, WORLD.groundY - 22 - row * 45, 0);
    }
  }
  const golden = add(world, "crate", "steel", 830, WORLD.groundY - 22 - 4 * 45, 0);
  golden.isGolden = true;
  world.goldenBody = golden;
}

export const SCENE_BUILDERS = {
  tower: sceneTowerWreck,
  bridge: sceneBridgeRun,
  catapult: sceneCatapultLab,
  pendulum: scenePendulumYard,
  empty: () => {},
};

export function loadScene(world, sceneKey) {
  world.bodies.length = 0;
  world.joints.length = 0;
  world.goldenBody = null;
  world.goalZone = null;
  world.sceneKey = sceneKey;
  buildGroundAndWalls(world);
  (SCENE_BUILDERS[sceneKey] || SCENE_BUILDERS.tower)(world);
}
