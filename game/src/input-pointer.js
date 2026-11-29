// Pointer and keyboard input: precise placement, grab-and-throw dragging, hotkeys.
import { bodyAtPoint, placePart, linkBodies, blastAt, eraseAt } from "./builder-tools.js";

export function attachInput(canvas, renderer, world, state, hooks) {
  let dragBody = null, dragDX = 0, dragDY = 0, linkFirst = null;
  let lastX = 0, lastY = 0, lastT = 0, throwVX = 0, throwVY = 0;
  function worldPos(event) {
    const rect = canvas.getBoundingClientRect();
    return renderer.toWorld(event.clientX - rect.left, event.clientY - rect.top);
  }
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    const p = worldPos(event);
    state.mouse = p;
    if (state.tool === "place") {
      placePart(world, state, p.x, p.y);
      hooks.onPlace();
    } else if (state.tool === "drag") {
      dragBody = bodyAtPoint(world, p.x, p.y);
      if (dragBody) {
        dragDX = dragBody.x - p.x; dragDY = dragBody.y - p.y;
        lastX = p.x; lastY = p.y; lastT = performance.now(); throwVX = 0; throwVY = 0;
      }
    } else if (state.tool === "weld" || state.tool === "spring" || state.tool === "rope") {
      const body = bodyAtPoint(world, p.x, p.y);
      if (body && !linkFirst) { linkFirst = body; hooks.onToast("Now click the second part to link"); }
      else if (body && body !== linkFirst) {
        linkBodies(world, state.tool, linkFirst, body, p.x, p.y);
        linkFirst = null;
        hooks.onWeld();
      }
    } else if (state.tool === "blast") {
      blastAt(world, p.x, p.y, 720);
      hooks.onBlast();
    } else if (state.tool === "erase") {
      if (eraseAt(world, p.x, p.y)) hooks.onPlace();
    }
  });
  canvas.addEventListener("pointermove", (event) => {
    const p = worldPos(event);
    state.mouse = p;
    if (dragBody) {
      const now = performance.now();
      const dt = Math.max(1, now - lastT) / 1000;
      throwVX = (p.x - lastX) / dt; throwVY = (p.y - lastY) / dt;
      lastX = p.x; lastY = p.y; lastT = now;
      dragBody.x = p.x + dragDX; dragBody.y = p.y + dragDY;
      dragBody.vx = 0; dragBody.vy = 0; dragBody.va *= 0.6; dragBody.sleepTime = 0;
    }
  });
  canvas.addEventListener("pointerup", () => {
    if (dragBody) {
      dragBody.vx = Math.max(-1400, Math.min(1400, throwVX));
      dragBody.vy = Math.max(-1400, Math.min(1400, throwVY));
      dragBody = null;
    }
  });
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key === "r" && state.tool === "place") state.ghostAngle += Math.PI / 12;
    else if (key === " ") { event.preventDefault(); hooks.onTogglePause(); }
    else if (key === "s") hooks.onToggleSlow();
    else if (key === ".") hooks.onStep();
    else if (key === "c") hooks.onClear();
    else if (key === "b" && state.mouse) { blastAt(world, state.mouse.x, state.mouse.y, 720); hooks.onBlast(); }
    else if (["1", "2", "3", "4", "5", "6", "7"].includes(key)) {
      hooks.onToolKey(["place", "drag", "weld", "spring", "rope", "blast", "erase"][Number(key) - 1]);
    } else if (key === "r") hooks.onReset();
  });
  return { getLinkFirst: () => linkFirst };
}
