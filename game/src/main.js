// FORGEFALL — Physics Sandbox: boot, fixed-step simulation loop and HUD wiring.
import { detectCollision, resolveCollision } from "./physics-collision-sat.js";
import { solveJoint } from "./physics-joints.js";
import { loadScene, WORLD } from "./world-scenes.js";
import { createRenderer } from "./render-canvas.js";
import { attachInput } from "./input-pointer.js";
import { ghostFor, blastAt, spawnImpactParticles } from "./builder-tools.js";
import { CHALLENGES, starsFor } from "./challenges-goals.js";
import { createAudio } from "./audio-synth.js";

const canvas = document.getElementById("game");
const renderer = createRenderer(canvas);
const audio = createAudio();
const world = { bodies: [], joints: [], particles: [], goldenBody: null, goalZone: null, sceneKey: "tower" };
const state = {
  tool: "place", part: "crate", material: "wood", ghostAngle: 0,
  paused: false, slow: false, gravityScale: 1, mouse: null, won: false,
};

const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2200);
}

function stepSimulation(dt) {
  const gravity = 980 * state.gravityScale;
  for (const body of world.bodies) {
    if (body.isStatic) continue;
    const g = body.isBalloon ? -gravity * 0.55 : gravity;
    body.vy += g * dt;
    body.vx *= 0.999; body.vy *= 0.999; body.va *= 0.995;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.va * dt;
    if (body.y > WORLD.height + 300) { body.y = -80; body.vy = 0; }
    if (body.hitFlash > 0) body.hitFlash = Math.max(0, body.hitFlash - dt * 3);
  }
  for (let iter = 0; iter < 4; iter++) {
    for (const joint of world.joints) solveJoint(joint);
    for (let i = 0; i < world.bodies.length; i++) {
      for (let j = i + 1; j < world.bodies.length; j++) {
        const a = world.bodies[i], b = world.bodies[j];
        if (a.isStatic && b.isStatic) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const reach = (a.shape === "circle" ? a.r : Math.max(a.w, a.h)) + (b.shape === "circle" ? b.r : Math.max(b.w, b.h));
        if (dx * dx + dy * dy > reach * reach * 1.2) continue;
        const hit = detectCollision(a, b);
        if (hit) {
          resolveCollision(a, b, hit, (x, y, strength, h) => {
            x.hitFlash = Math.min(0.8, strength / 1600);
            y.hitFlash = Math.min(0.8, strength / 1600);
            if (iter === 0) {
              spawnImpactParticles(world, h.px, h.py, strength);
              if (strength > 500) audio.clank(); else audio.thud(strength);
              if ((x.material === "rubber" || y.material === "rubber") && strength > 300) audio.boing();
            }
          });
        }
      }
    }
  }
  world.joints = world.joints.filter((j) => !j.broken);
  for (const p of world.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
}

function updateChallengePanel() {
  const challenge = CHALLENGES[world.sceneKey] || CHALLENGES.tower;
  const result = challenge.check(world);
  document.getElementById("challenge-name").textContent = challenge.name;
  document.getElementById("challenge-desc").textContent = challenge.desc;
  document.getElementById("challenge-bar").style.width = `${Math.round(result.progress * 100)}%`;
  document.getElementById("challenge-stars").textContent = starsFor(result.progress, result.done);
  if (result.done && !state.won) {
    state.won = true;
    toast("★ CHALLENGE COMPLETE! ★");
    audio.win();
    document.getElementById("status").textContent = `Challenge complete: ${challenge.name}`;
  }
  if (!result.done) state.won = false;
}

function setTool(tool) {
  state.tool = tool;
  document.querySelectorAll(".tool-btn").forEach((b) => b.classList.toggle("selected", b.dataset.tool === tool));
  document.getElementById("stat-mode").textContent = tool.toUpperCase();
}

function wireHud() {
  document.querySelectorAll(".part-btn").forEach((b) => b.addEventListener("click", () => {
    state.part = b.dataset.part;
    document.querySelectorAll(".part-btn").forEach((x) => x.classList.toggle("selected", x === b));
    setTool("place");
  }));
  document.querySelectorAll(".mat-btn").forEach((b) => b.addEventListener("click", () => {
    state.material = b.dataset.material;
    document.querySelectorAll(".mat-btn").forEach((x) => x.classList.toggle("selected", x === b));
  }));
  document.querySelectorAll(".tool-btn").forEach((b) => b.addEventListener("click", () => setTool(b.dataset.tool)));
  document.querySelectorAll(".scene-btn").forEach((b) => b.addEventListener("click", () => {
    loadScene(world, b.dataset.scene);
    state.won = false;
    toast(`Scene: ${b.textContent}`);
  }));
  document.getElementById("btn-pause").addEventListener("click", togglePause);
  document.getElementById("btn-slow").addEventListener("click", toggleSlow);
  document.getElementById("btn-step").addEventListener("click", () => stepSimulation(1 / 60));
  document.getElementById("btn-reset").addEventListener("click", resetScene);
  document.getElementById("btn-clear").addEventListener("click", clearParts);
  const slider = document.getElementById("gravity-slider");
  slider.addEventListener("input", () => {
    state.gravityScale = Number(slider.value) / 100;
    document.getElementById("gravity-value").textContent = `${state.gravityScale.toFixed(2)}×`;
  });
}
function togglePause() {
  state.paused = !state.paused;
  document.getElementById("btn-pause").textContent = state.paused ? "▶ Play" : "❚❚ Pause";
}
function toggleSlow() {
  state.slow = !state.slow;
  document.getElementById("btn-slow").classList.toggle("selected", state.slow);
}
function resetScene() { loadScene(world, world.sceneKey); state.won = false; toast("Scene reset"); }
function clearParts() {
  world.bodies = world.bodies.filter((b) => b.isStatic);
  world.joints = []; world.goldenBody = null; state.won = false;
  toast("Yard cleared — build something!");
}

attachInput(canvas, renderer, world, state, {
  onPlace: () => audio.place(),
  onWeld: () => { audio.weld(); toast("Linked! Parts now move together."); },
  onBlast: () => audio.blast(),
  onToast: toast,
  onTogglePause: togglePause,
  onToggleSlow: toggleSlow,
  onStep: () => stepSimulation(1 / 60),
  onClear: clearParts,
  onReset: resetScene,
  onToolKey: setTool,
});

// Deterministic screenshot setups: a fixed scene, a scripted blast, then fixed steps.
function setupShot(mode) {
  if (mode === "cover") {
    loadScene(world, "tower");
    for (let i = 0; i < 30; i++) stepSimulation(1 / 60);
    blastAt(world, 1050, 540, 760);
    for (let i = 0; i < 17; i++) stepSimulation(1 / 60);
  } else if (mode === "flight") {
    loadScene(world, "bridge");
    for (let i = 0; i < 20; i++) stepSimulation(1 / 60);
    for (const b of world.bodies) {
      if (!b.isStatic && b.x < 500) { b.vx = 560; b.vy = -330; }
    }
    for (let i = 0; i < 26; i++) stepSimulation(1 / 60);
  } else if (mode === "collapse") {
    loadScene(world, "pendulum");
    const bob = world.bodies.find((b) => b.part === "boulder");
    if (bob) { bob.x = 520; bob.y = 330; bob.vx = 380; }
    for (let i = 0; i < 46; i++) stepSimulation(1 / 60);
  } else if (mode === "build") {
    loadScene(world, "catapult");
    for (let i = 0; i < 25; i++) stepSimulation(1 / 60);
    blastAt(world, 1180, 640, 520);
    for (let i = 0; i < 30; i++) stepSimulation(1 / 60);
  }
  state.paused = true;
  updateChallengePanel();
}

wireHud();
renderer.resize();
window.addEventListener("resize", () => renderer.resize());
if (shotMode) setupShot(shotMode);
else loadScene(world, "tower");

let last = performance.now(), accumulator = 0, frames = 0, fpsTime = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dtReal = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames++; fpsTime += dtReal;
  if (fpsTime >= 0.5) {
    document.getElementById("stat-fps").textContent = `${Math.round(frames / fpsTime)} fps`;
    frames = 0; fpsTime = 0;
  }
  if (!state.paused) {
    accumulator += dtReal * (state.slow ? 0.25 : 1);
    const step = 1 / 60;
    let guard = 0;
    while (accumulator >= step && guard < 5) { stepSimulation(step); accumulator -= step; guard++; }
  }
  const ghost = state.tool === "place" && state.mouse ? ghostFor(state, state.mouse.x, state.mouse.y) : null;
  renderer.render(world, ghost, now / 1000);
  document.getElementById("stat-bodies").textContent = `${world.bodies.filter((b) => !b.isStatic).length} parts`;
  if (!shotMode) updateChallengePanel();
}
requestAnimationFrame(frame);
