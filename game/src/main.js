// Deep Drop — cast, hook, reel, sell. One day on the dock, dusk ends it.
import { SPECIES, rollFish } from "./fish.js";
import { ensureAudio, sfx } from "./audio.js";

const cv = document.getElementById("game");
const g = cv.getContext("2d");
const W = cv.width, H = cv.height;
const WATER_Y = 300, DOCK_X = 150;
const DAY_SECONDS = 240;

const state = {
  phase: "idle", // idle | charging | casting | waiting | bite | reeling | caught | over
  t: 0, dayLeft: DAY_SECONDS, coins: 0, caught: [], log: [],
  power: 0, powerDir: 1, castT: 0, bobX: 0, bobY: WATER_Y,
  waitLeft: 0, biteLeft: 0, fish: null, tension: 0.35, stamina: 1,
  holding: false, message: "Hold to charge your cast — deeper water, rarer fish.",
  msgUntil: 0, ripples: [], shadows: [], cardUntil: 0, lastCatch: null,
};
for (let i = 0; i < 7; i++) state.shadows.push(newShadow(true));
function newShadow(anywhere = false) {
  return { x: anywhere ? 260 + Math.random() * 760 : W + 40,
           y: WATER_Y + 46 + Math.random() * 240, v: -(14 + Math.random() * 30),
           s: 0.6 + Math.random() * 1.1, ph: Math.random() * 6.28 };
}
function say(text, secs = 3.2) { state.message = text; state.msgUntil = state.t + secs; }
function addLog(text) { state.log.unshift(text); state.log = state.log.slice(0, 7); }

// ---------- input ----------
function press() {
  ensureAudio();
  if (state.phase === "over") { location.reload(); return; }
  state.holding = true;
  if (state.phase === "idle") { state.phase = "charging"; state.power = 0; state.powerDir = 1; }
  else if (state.phase === "bite") hookFish();
  else if (state.phase === "caught" && state.t > state.cardUntil - 2.4) state.phase = "idle";
}
function release() {
  state.holding = false;
  if (state.phase === "charging") {
    state.phase = "casting"; state.castT = 0; sfx.cast();
    state.bobX = 330 + state.power * 640;
  }
}
addEventListener("keydown", (e) => { if (e.code === "Space" && !e.repeat) { e.preventDefault(); press(); } });
addEventListener("keyup", (e) => { if (e.code === "Space") release(); });
cv.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); });
addEventListener("pointerup", release);

function hookFish() {
  state.fish = rollFish(state.power);
  state.phase = "reeling";
  state.tension = 0.4;
  state.stamina = 0.55 + state.fish.strength * 0.75;
  say(`Hooked something ${state.fish.rarity.toLowerCase()} — keep the needle in the green!`);
  sfx.reel();
}
function landFish() {
  const f = state.fish;
  state.caught.push(f);
  state.lastCatch = f;
  state.phase = "caught";
  state.cardUntil = state.t + 3.4;
  addLog(`${f.name} · ${f.kg} kg · ${f.value}c`);
  say(`${f.name}! ${f.kg} kg, worth ${f.value} coins at the shop.`, 3.4);
  sfx.caught(f.rarity === "Rare" || f.rarity === "Legendary");
}
function loseFish(why) {
  state.phase = "idle"; state.fish = null;
  say(why); sfx.snap();
}
function sellAll() {
  if (!state.caught.length) return;
  const sum = state.caught.reduce((a, f) => a + f.value, 0);
  state.coins += sum;
  addLog(`Sold ${state.caught.length} fish for ${sum}c`);
  state.caught = [];
  say(`Sold the whole creel for ${sum} coins.`, 3);
  sfx.coin();
}

// ---------- update ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
function update(dt) {
  state.t += dt;
  if (state.phase !== "over") {
    state.dayLeft -= dt;
    if (state.dayLeft <= 0) {
      state.dayLeft = 0; state.phase = "over";
      if (state.caught.length) sellAll();
      say("Dusk. The dock shop settles up — click to fish another day.", 99);
    }
  }
  for (const s of state.shadows) {
    s.x += s.v * dt; s.ph += dt * 3;
    if (s.x < 210) Object.assign(s, newShadow());
  }
  state.ripples = state.ripples.filter((r) => (r.r += dt * 46, r.a -= dt * 0.5, r.a > 0));

  if (state.phase === "charging") {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.phase === "casting") {
    state.castT += dt * 1.7;
    if (state.castT >= 1) {
      state.phase = "waiting";
      state.waitLeft = state.caught.length === 0 ? 1.6 + Math.random() * 1.6
                                                 : 2.2 + Math.random() * 4.5;
      state.ripples.push({ x: state.bobX, y: WATER_Y + 4, r: 4, a: 0.8 });
      sfx.splash();
      say("Bobber down. Watch for the ! …");
    }
  } else if (state.phase === "waiting") {
    state.waitLeft -= dt;
    if (Math.random() < dt * 0.7)
      state.ripples.push({ x: state.bobX + (Math.random() - 0.5) * 60, y: WATER_Y + 4, r: 3, a: 0.5 });
    if (state.waitLeft <= 0) {
      state.phase = "bite"; state.biteLeft = 0.85; sfx.bite();
      state.ripples.push({ x: state.bobX, y: WATER_Y + 4, r: 6, a: 1 });
    }
  } else if (state.phase === "bite") {
    state.biteLeft -= dt;
    if (state.biteLeft <= 0) loseFish("Too slow — it spat the hook. Cast again.");
  } else if (state.phase === "reeling") {
    const f = state.fish;
    const surge = Math.sin(state.t * (1.6 + f.strength)) * 0.22 * f.strength;
    state.tension += ((state.holding ? 0.62 : -0.5) + surge) * dt;
    state.tension = Math.max(0, Math.min(1.15, state.tension));
    if (state.tension >= 1) return loseFish("The line snapped! Ease off when it surges.");
    if (state.tension <= 0.02) return loseFish("Slack line — it shook free. Keep some tension on.");
    const inGreen = state.tension > 0.32 && state.tension < 0.78;
    state.stamina -= dt * (inGreen ? 0.16 : 0.045);
    if (state.holding && Math.random() < dt * 6) sfx.reel();
    if (state.stamina <= 0) landFish();
  } else if (state.phase === "caught" && state.t > state.cardUntil) {
    state.phase = "idle";
    say(state.caught.length >= 4 ? "Creel is heavy — press S to sell at the shop." : "Hold to cast again.");
  }
}
addEventListener("keydown", (e) => { if (e.code === "KeyS") sellAll(); });

// ---------- drawing ----------
function rr(x, y, w, h, r) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
}
function drawFishShape(x, y, s, color, belly, flip = 1, tailPh = 0) {
  g.save(); g.translate(x, y); g.scale(flip * s, s);
  const wag = Math.sin(tailPh) * 6;
  g.fillStyle = color;
  g.beginPath(); // tail
  g.moveTo(-34, 0); g.lineTo(-56, -16 + wag); g.lineTo(-56, 16 + wag); g.closePath(); g.fill();
  g.beginPath(); g.ellipse(0, 0, 38, 17, 0, 0, 6.29); g.fill(); // body
  g.fillStyle = belly;
  g.beginPath(); g.ellipse(4, 7, 30, 9, 0, 0, 6.29); g.fill();
  g.fillStyle = color; // dorsal fin
  g.beginPath(); g.moveTo(-12, -14); g.lineTo(4, -26); g.lineTo(16, -13); g.closePath(); g.fill();
  g.fillStyle = "#10222e"; g.beginPath(); g.arc(24, -4, 3.4, 0, 6.29); g.fill();
  g.fillStyle = "#fff"; g.beginPath(); g.arc(25.2, -5.2, 1.2, 0, 6.29); g.fill();
  g.restore();
}
function draw() {
  const dusk = 1 - state.dayLeft / DAY_SECONDS;
  const sky = g.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, dusk > 0.75 ? "#3a4470" : "#8fd0ee");
  sky.addColorStop(1, dusk > 0.75 ? "#e88a5a" : "#dff3fb");
  g.fillStyle = sky; g.fillRect(0, 0, W, WATER_Y);
  // sun sliding down
  const sunX = 240 + dusk * 640, sunY = 70 + dusk * 190;
  g.fillStyle = "rgba(255,214,110,.35)"; g.beginPath(); g.arc(sunX, sunY, 52, 0, 6.29); g.fill();
  g.fillStyle = "#ffd66e"; g.beginPath(); g.arc(sunX, sunY, 34, 0, 6.29); g.fill();
  // far hills
  g.fillStyle = "rgba(70,120,130,.55)";
  g.beginPath(); g.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) g.lineTo(x, WATER_Y - 34 - Math.sin(x * 0.008 + 2) * 26);
  g.lineTo(W, WATER_Y); g.fill();
  // water
  const sea = g.createLinearGradient(0, WATER_Y, 0, H);
  sea.addColorStop(0, "#2e86a8"); sea.addColorStop(0.35, "#1c5f84"); sea.addColorStop(1, "#0a2e4a");
  g.fillStyle = sea; g.fillRect(0, WATER_Y, W, H - WATER_Y);
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 14 + i * 13, off = Math.sin(state.t * 1.4 + i * 1.7) * 16;
    g.beginPath(); g.moveTo(230 + ((i * 173) % 880) + off, y);
    g.lineTo(270 + ((i * 173) % 880) + off, y); g.stroke();
  }
  // fish shadows cruising
  for (const s of state.shadows)
    drawFishShape(s.x, s.y + Math.sin(s.ph) * 4, s.s, "rgba(8,40,60,.5)", "rgba(8,40,60,.35)", -1, s.ph * 2);
  // ripples
  for (const r of state.ripples) {
    g.strokeStyle = `rgba(255,255,255,${r.a})`; g.lineWidth = 2;
    g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, 6.29); g.stroke();
  }
  drawDock();
  drawAnglerAndLine();
  drawHud();
  if (state.phase === "caught" && state.lastCatch) drawCatchCard(state.lastCatch);
  if (state.phase === "over") drawDayOver();
}
function drawDock() {
  g.fillStyle = "#8a5a34"; g.fillRect(0, WATER_Y - 16, 250, 18);
  g.fillStyle = "#6f4525";
  for (let x = 8; x < 250; x += 42) g.fillRect(x, WATER_Y - 16, 4, 18);
  g.fillRect(30, WATER_Y, 14, 90); g.fillRect(200, WATER_Y, 14, 110);
  // shop hut + sign
  g.fillStyle = "#a9743f"; g.fillRect(14, WATER_Y - 118, 118, 102);
  g.fillStyle = "#7c4a26";
  g.beginPath(); g.moveTo(4, WATER_Y - 118); g.lineTo(73, WATER_Y - 162); g.lineTo(142, WATER_Y - 118); g.fill();
  g.fillStyle = "#3d2812"; g.fillRect(52, WATER_Y - 74, 42, 58);
  g.fillStyle = "#ffe9b0"; rr(24, WATER_Y - 108, 98, 26, 5); g.fill();
  g.fillStyle = "#5a3a16"; g.font = "bold 16px Trebuchet MS"; g.textAlign = "center";
  g.fillText("DOCK SHOP", 73, WATER_Y - 90);
  g.font = "13px Trebuchet MS"; g.fillStyle = "#ffe9b0";
  g.fillText("press S to sell", 73, WATER_Y - 24);
  // creel
  g.fillStyle = "#c79a55"; rr(196, WATER_Y - 44, 44, 30, 6); g.fill();
  g.fillStyle = "#5a3a16"; g.font = "bold 15px Trebuchet MS";
  g.fillText(String(state.caught.length), 218, WATER_Y - 24);
}
function rodTip() { return { x: DOCK_X + 92, y: WATER_Y - 128 }; }
function drawAnglerAndLine() {
  const bx = DOCK_X + 34, by = WATER_Y - 16;
  g.strokeStyle = "#26343f"; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx - 4, by - 42); g.stroke();       // legs
  g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + 14, by - 40); g.stroke();
  g.strokeStyle = "#d9573b"; g.lineWidth = 11;
  g.beginPath(); g.moveTo(bx + 4, by - 40); g.lineTo(bx + 8, by - 78); g.stroke(); // torso
  g.fillStyle = "#f2c79b"; g.beginPath(); g.arc(bx + 10, by - 92, 12, 0, 6.29); g.fill();
  g.fillStyle = "#2e6f8e"; g.beginPath(); g.arc(bx + 10, by - 96, 13, 3.14, 6.29); g.fill(); // cap
  g.fillRect(bx + 10, by - 98, 20, 4);
  const tip = rodTip();
  const bend = state.phase === "reeling" ? state.tension * 26 : state.phase === "charging" ? -state.power * 14 : 0;
  g.strokeStyle = "#4a3220"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(bx + 16, by - 66);
  g.quadraticCurveTo(bx + 60, by - 108 + bend * 0.4, tip.x, tip.y + bend); g.stroke();

  let lure = null;
  if (state.phase === "casting") {
    const k = state.castT;
    lure = { x: tip.x + (state.bobX - tip.x) * k,
             y: tip.y + bend + (WATER_Y - tip.y) * k - Math.sin(k * 3.14) * 130 };
  } else if (["waiting", "bite", "reeling"].includes(state.phase)) {
    const dip = state.phase === "bite" ? 9 : Math.sin(state.t * 2.4) * 3;
    lure = { x: state.bobX, y: WATER_Y + dip };
  }
  if (lure) {
    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(tip.x, tip.y + bend);
    g.quadraticCurveTo((tip.x + lure.x) / 2, Math.min(tip.y, lure.y) + 46, lure.x, lure.y); g.stroke();
    g.fillStyle = "#e33f2e"; g.beginPath(); g.arc(lure.x, lure.y - 3, 6, 0, 6.29); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(lure.x, lure.y + 2, 6, 0, 3.14); g.fill();
  }
  if (state.phase === "bite") {
    g.fillStyle = "#ffd23e"; g.font = "bold 54px Trebuchet MS"; g.textAlign = "center";
    g.strokeStyle = "#7a4d00"; g.lineWidth = 6;
    const yy = WATER_Y - 52 + Math.sin(state.t * 18) * 4;
    g.strokeText("!", state.bobX, yy); g.fillText("!", state.bobX, yy);
  }
  if (state.phase === "reeling" && state.fish) {
    const fx = state.bobX - 30 + Math.sin(state.t * 5) * 16;
    const fy = WATER_Y + 44 + Math.cos(state.t * 3.4) * 12;
    drawFishShape(fx, fy, 0.9 + state.fish.kg * 0.05, state.fish.color, state.fish.belly, -1, state.t * 14);
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(state.bobX, WATER_Y); g.lineTo(fx + 30, fy - 6); g.stroke();
  }
  if (state.phase === "charging") drawPowerBar();
  if (state.phase === "reeling") drawTensionBar();
}
function bar(x, y, w, h, frac, color) {
  g.fillStyle = "rgba(6,26,40,.75)"; rr(x - 4, y - 4, w + 8, h + 8, 8); g.fill();
  g.fillStyle = color; rr(x, y, Math.max(0, Math.min(1, frac)) * w, h, 5); g.fill();
}
function drawPowerBar() {
  const x = 330, y = H - 64, w = 520;
  bar(x, y, w, 18, state.power, state.power > 0.8 ? "#ffd23e" : "#57c785");
  g.fillStyle = "#fff"; g.font = "bold 16px Trebuchet MS"; g.textAlign = "center";
  g.fillText(state.power > 0.8 ? "DEEP WATER — rare fish!" : "CAST POWER — release to throw", x + w / 2, y - 12);
}
function drawTensionBar() {
  const x = 330, y = H - 96, w = 520;
  g.fillStyle = "rgba(6,26,40,.75)"; rr(x - 4, y - 4, w + 8, 26, 8); g.fill();
  g.fillStyle = "#57c785"; g.fillRect(x + w * 0.32, y, w * 0.46, 18);
  g.fillStyle = "#e33f2e"; g.fillRect(x + w * 0.86, y, w * 0.14, 18);
  const nx = x + Math.min(1, state.tension) * w;
  g.fillStyle = "#fff"; g.fillRect(nx - 3, y - 6, 6, 30);
  g.font = "bold 16px Trebuchet MS"; g.textAlign = "center";
  g.fillText("LINE TENSION — hold to reel, ease off in the red", x + w / 2, y - 14);
  bar(x, y + 34, w, 12, Math.max(0, state.stamina), "#6ec6e8");
  g.fillStyle = "#dff3fb"; g.font = "13px Trebuchet MS";
  g.fillText("fish stamina", x + w / 2, y + 60);
}
function drawHud() {
  g.fillStyle = "rgba(6,26,40,.72)"; rr(14, 14, 560, 54, 12); g.fill();
  g.textAlign = "left"; g.fillStyle = "#ffd97a"; g.font = "bold 24px Trebuchet MS";
  g.fillText(`🪙 ${state.coins}`, 30, 50);
  g.fillStyle = "#fff";
  g.fillText(`🐟 caught ${state.caught.length}`, 150, 50);
  const mins = Math.floor(state.dayLeft / 60), secs = Math.floor(state.dayLeft % 60);
  g.fillText(`☀ ${mins}:${String(secs).padStart(2, "0")} to dusk`, 330, 50);
  // catch log / shop worth panel
  const worth = state.caught.reduce((a, f) => a + f.value, 0);
  g.fillStyle = "rgba(6,26,40,.72)"; rr(W - 304, 14, 290, 196, 12); g.fill();
  g.fillStyle = "#ffd97a"; g.font = "bold 18px Trebuchet MS";
  g.fillText("CATCH LOG", W - 284, 42);
  g.fillStyle = "#b9d6e4"; g.font = "15px Trebuchet MS";
  if (!state.log.length) g.fillText("Nothing yet — first cast is lucky.", W - 284, 68);
  state.log.forEach((line, i) => g.fillText(line, W - 284, 68 + i * 21));
  g.fillStyle = "#57c785"; g.font = "bold 16px Trebuchet MS";
  g.fillText(`Creel worth ${worth}c — S sells`, W - 284, 196);
  // codex strip
  g.fillStyle = "rgba(6,26,40,.55)"; rr(14, H - 172, 252, 158, 12); g.fill();
  g.fillStyle = "#ffd97a"; g.font = "bold 14px Trebuchet MS";
  g.fillText("SPECIES IN THIS LAKE", 28, H - 148);
  SPECIES.forEach((s, i) => {
    const seen = state.caught.some((f) => f.name === s.name) ||
                 (state.lastCatch && state.lastCatch.name === s.name);
    g.fillStyle = seen ? s.color : "rgba(185,214,228,.45)";
    g.font = "13px Trebuchet MS";
    g.fillText(`${seen ? "●" : "○"} ${s.name} (${s.rarity})`, 28, H - 128 + i * 16);
  });
  if (state.t < state.msgUntil || state.phase === "idle") {
    g.fillStyle = "rgba(6,26,40,.78)"; rr(300, 84, 580, 40, 20); g.fill();
    g.fillStyle = "#fff"; g.font = "bold 18px Trebuchet MS"; g.textAlign = "center";
    g.fillText(state.message, 590, 110);
  }
}
function drawCatchCard(f) {
  g.fillStyle = "rgba(6,26,40,.82)"; rr(390, 170, 400, 210, 18); g.fill();
  g.strokeStyle = f.rarity === "Legendary" ? "#ffd23e" : "#57c785"; g.lineWidth = 3;
  rr(390, 170, 400, 210, 18); g.stroke();
  drawFishShape(590, 245, 1.5, f.color, f.belly, 1, state.t * 8);
  g.textAlign = "center"; g.fillStyle = "#ffd97a"; g.font = "bold 30px Trebuchet MS";
  g.fillText(f.name, 590, 322);
  g.fillStyle = "#fff"; g.font = "19px Trebuchet MS";
  g.fillText(`${f.rarity} · ${f.kg} kg · worth ${f.value} coins`, 590, 352);
}
function drawDayOver() {
  const best = state.log[0] || "no fish today";
  g.fillStyle = "rgba(6,26,40,.85)"; rr(340, 180, 500, 220, 18); g.fill();
  g.textAlign = "center"; g.fillStyle = "#ffd97a"; g.font = "bold 38px Trebuchet MS";
  g.fillText("DUSK — DAY'S WORTH", 590, 240);
  g.fillStyle = "#fff"; g.font = "24px Trebuchet MS";
  g.fillText(`Coins banked: ${state.coins}`, 590, 292);
  g.font = "18px Trebuchet MS"; g.fillStyle = "#b9d6e4";
  g.fillText(`Last log entry: ${best}`, 590, 330);
  g.fillText("Click to fish another day", 590, 368);
}
requestAnimationFrame(frame);
