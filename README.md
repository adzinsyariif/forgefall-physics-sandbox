# FORGEFALL — Physics Sandbox

![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)
![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/adzinsyariif/forgefall-physics-sandbox/rank.svg)
![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/adzinsyariif/forgefall-physics-sandbox/reward.svg)

Entry for the make.fun bounty [Make the best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

FORGEFALL is an original 2D physics sandbox: place crates, planks, beams, balls, wheels,
boulders, barrels and balloons in four materials (wood, steel, glass, rubber), weld them
into vehicles and structures, link them with springs and ropes, then wreck everything with
blasts — and rebuild it better. Five preset scenes each carry a challenge with star ratings:
Topple the Tower, Bridge Delivery, Catapult Strike, Pendulum Wreck and Free Build.

The rigid-body engine is written from scratch (SAT collision, impulse resolution with
friction, weld/spring/rope joints). No libraries, no network: open `game/index.html` in
desktop Chrome and play offline with keyboard and mouse.

Run locally: `node serve.ts` then open http://localhost:8080.

Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
