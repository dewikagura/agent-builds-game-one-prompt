/* Bounty Rush — Free Bounty Hunter.
 * One prompt: "Can you work on all the new free bounties on make.fun,
 * especially the free ones?" The game IS the answer: you are the agent,
 * you race to catch FREE bounties and dodge PAID and SCAM ones.
 * Original code, no libraries, no network. Canvas 2D + Web Audio bleeps.
 */
"use strict";

const cv = document.getElementById("game");
const ctx = cv.getContext("2d");
const W = cv.width, H = cv.height;
const DEMO = new URLSearchParams(location.search).has("demo");

const GOAL_FREE = 10;      // free bounties to win
const ROUND_SECS = 60;     // seconds on the clock
const START_LIVES = 3;

let state = "title";       // title | play | win | lose
let score = 0, caught = 0, lives = START_LIVES, timeLeft = ROUND_SECS;
let items = [], parts = [], floats = [];
let spawnT = 0, elapsed = 0, lastTs = 0, trauma = 0, flash = 0;
let keys = {};
let pointerX = null;
let demoT = 0;

const player = { x: W / 2, y: H - 64, w: 86, h: 52, vx: 0 };

/* ---------- tiny synth: bleeps only, no audio files ---------- */
let actx = null;
function beep(freq, dur, type, vol) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type || "square"; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.06, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + dur);
  } catch (e) { /* headless / no audio: stay silent */ }
}

/* ---------- items ---------- */
function spawnItem() {
  const r = Math.random();
  let kind;
  if (r < 0.55) kind = "free";
  else if (r < 0.85) kind = "paid";
  else kind = "scam";
  const price = kind === "paid" ? [5, 9, 20, 50][(Math.random() * 4) | 0] : 0;
  items.push({
    kind, price,
    x: 40 + Math.random() * (W - 80),
    y: -30,
    vy: 150 + Math.random() * 130 + Math.min(90, elapsed * 1.5),
    r: kind === "free" ? 26 : 24,
    wob: Math.random() * Math.PI * 2,
  });
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 180;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.6, color });
  }
}

function addFloat(x, y, text, color) {
  floats.push({ x, y, text, color, life: 1.0 });
}

/* ---------- input ---------- */
addEventListener("keydown", (e) => {
  keys[e.key.toLowerCase()] = true;
  if ((e.key === " " || e.key === "Enter") && state !== "play") startGame();
  if (e.key.startsWith("Arrow")) e.preventDefault();
});
addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
cv.addEventListener("pointermove", (e) => {
  const b = cv.getBoundingClientRect();
  pointerX = (e.clientX - b.left) * (W / b.width);
});
cv.addEventListener("pointerdown", (e) => {
  const b = cv.getBoundingClientRect();
  pointerX = (e.clientX - b.left) * (W / b.width);
  if (state !== "play") startGame();
});

/* ---------- flow ---------- */
function startGame() {
  state = "play";
  score = 0; caught = 0; lives = START_LIVES; timeLeft = ROUND_SECS;
  items = []; parts = []; floats = [];
  spawnT = 0; elapsed = 0; trauma = 0; flash = 0;
  player.x = W / 2; player.vx = 0;
  beep(520, 0.12, "square", 0.05);
}

function endGame(win) {
  state = win ? "win" : "lose";
  beep(win ? 880 : 180, 0.5, "triangle", 0.08);
  if (win) burst(player.x, player.y - 20, "#ffd23f", 60);
}

/* ---------- update ---------- */
function update(dt) {
  if (state !== "play") { updateFx(dt); return; }
  elapsed += dt;
  timeLeft = Math.max(0, ROUND_SECS - elapsed);
  if (timeLeft <= 0) { endGame(caught >= GOAL_FREE); return; }

  // steering: demo autopilot chases the nearest FREE bounty; human uses keys/pointer
  let target = null;
  if (DEMO) {
    let best = null;
    for (const it of items) {
      if (it.kind !== "free") continue;
      if (!best || it.y > best.y) best = it;
    }
    target = best ? best.x : W / 2;
  } else if (pointerX !== null) {
    target = pointerX;
  }
  const accel = 2600, maxV = 520;
  if (target !== null) {
    const dx = target - player.x;
    player.vx = Math.max(-maxV, Math.min(maxV, dx * 10));
    player.x += player.vx * dt;
  } else {
    if (keys["arrowleft"] || keys["a"]) player.vx -= accel * dt;
    if (keys["arrowright"] || keys["d"]) player.vx += accel * dt;
    player.vx *= Math.exp(-8 * dt);
    player.vx = Math.max(-maxV, Math.min(maxV, player.vx));
    player.x += player.vx * dt;
  }
  player.x = Math.max(player.w / 2, Math.min(W - player.w / 2, player.x));

  spawnT -= dt;
  if (spawnT <= 0) { spawnItem(); spawnT = 0.55 + Math.random() * 0.45; }

  const py = player.y, px = player.x;
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    it.y += it.vy * dt;
    it.wob += dt * 3;
    it.x += Math.sin(it.wob) * 18 * dt;
    if (it.y > H + 40) { items.splice(i, 1); continue; }
    const dx = it.x - px, dy = it.y - py;
    if (Math.abs(dx) < player.w / 2 + it.r * 0.7 && Math.abs(dy) < player.h / 2 + it.r * 0.7) {
      items.splice(i, 1);
      if (it.kind === "free") {
        score += 10; caught++;
        burst(it.x, it.y, "#7ee787", 18);
        addFloat(it.x, it.y - 10, "+10 FREE", "#7ee787");
        beep(660 + caught * 40, 0.1, "square", 0.06);
        if (caught >= GOAL_FREE) { endGame(true); return; }
      } else if (it.kind === "paid") {
        score = Math.max(0, score - 10);
        trauma = Math.min(1, trauma + 0.5); flash = 0.25;
        addFloat(it.x, it.y - 10, "-10 PAID!", "#ff6b6b");
        beep(160, 0.18, "sawtooth", 0.06);
      } else {
        lives--;
        trauma = 1; flash = 0.4;
        addFloat(it.x, it.y - 10, "SCAM! -1 LIFE", "#c792ea");
        beep(110, 0.3, "sawtooth", 0.08);
        if (lives <= 0) { endGame(false); return; }
      }
    }
  }
  updateFx(dt);
}

function updateFx(dt) {
  trauma = Math.max(0, trauma - dt * 1.6);
  flash = Math.max(0, flash - dt);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; p.life -= dt;
    if (p.life <= 0) parts.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.y -= 42 * dt; f.life -= dt * 0.9;
    if (f.life <= 0) floats.splice(i, 1);
  }
}

/* ---------- draw ---------- */
function drawRobot(x, y) {
  ctx.save();
  ctx.translate(x, y);
  // antenna
  ctx.strokeStyle = "#7ee787"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -36); ctx.stroke();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath(); ctx.arc(0, -38, 5, 0, Math.PI * 2); ctx.fill();
  // body
  ctx.fillStyle = "#3b82f6";
  roundRect(-34, -26, 68, 44, 10); ctx.fill();
  ctx.fillStyle = "#1d4ed8";
  roundRect(-34, 8, 68, 10, 5); ctx.fill();
  // eyes
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-13, -10, 8, 0, Math.PI * 2); ctx.arc(13, -10, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#0d0f1a";
  ctx.beginPath(); ctx.arc(-11, -10, 4, 0, Math.PI * 2); ctx.arc(15, -10, 4, 0, Math.PI * 2); ctx.fill();
  // smile
  ctx.strokeStyle = "#0d0f1a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 2, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // arms
  ctx.strokeStyle = "#3b82f6"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-34, -4); ctx.lineTo(-46, 8); ctx.moveTo(34, -4); ctx.lineTo(46, 8); ctx.stroke();
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawItem(it) {
  ctx.save();
  ctx.translate(it.x, it.y);
  if (it.kind === "free") {
    ctx.fillStyle = "#22c55e";
    ctx.beginPath(); ctx.arc(0, 0, it.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#052e12";
    ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("FREE", 0, 0);
    ctx.strokeStyle = "#7ee787"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, it.r - 2, 0, Math.PI * 2); ctx.stroke();
  } else if (it.kind === "paid") {
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(0, 0, it.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("$" + it.price, 0, 0);
    ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, it.r - 2, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = "#6b7280";
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * it.r, py = Math.sin(a) * it.r;
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f3e8ff";
    ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("SCAM", 0, 0);
  }
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = "#f2f4ff";
  ctx.font = "bold 22px sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "top";
  ctx.fillText("Score " + score, 16, 14);
  ctx.fillText("FREE " + caught + "/" + GOAL_FREE, 16, 44);
  ctx.textAlign = "right";
  ctx.fillText("⏱ " + Math.ceil(timeLeft) + "s", W - 16, 14);
  ctx.fillText("♥".repeat(Math.max(0, lives)) + "♡".repeat(Math.max(0, START_LIVES - lives)), W - 16, 44);
  ctx.textAlign = "center";
}

function drawCenter(title, sub, color) {
  ctx.fillStyle = "rgba(10, 12, 26, 0.72)";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = color || "#ffd23f";
  ctx.font = "bold 52px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(title, W / 2, H / 2 - 46);
  ctx.fillStyle = "#f2f4ff";
  ctx.font = "22px sans-serif";
  sub.split("\n").forEach((line, i) => ctx.fillText(line, W / 2, H / 2 + 6 + i * 32));
  ctx.fillStyle = "#7ee787";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(state === "title" ? "Press SPACE or click to start" : "Press SPACE or click to play again", W / 2, H / 2 + 108);
}

function draw() {
  ctx.save();
  if (trauma > 0) {
    const s = trauma * trauma * 12;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  // sky
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b1440"); g.addColorStop(0.6, "#12142a"); g.addColorStop(1, "#0d0f1a");
  ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
  // stars
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  for (let i = 0; i < 40; i++) {
    const sx = (i * 173) % W, sy = (i * 97) % 220;
    ctx.fillRect(sx, sy, 2, 2);
  }
  // ground
  ctx.fillStyle = "#1e2a4a"; ctx.fillRect(-20, H - 26, W + 40, 46);
  ctx.fillStyle = "#7ee787"; ctx.fillRect(-20, H - 26, W + 40, 4);

  for (const it of items) drawItem(it);
  drawRobot(player.x, player.y);
  for (const p of parts) {
    ctx.globalAlpha = Math.max(0, p.life / 0.6);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  for (const f of floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.font = "bold 20px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  drawHUD();
  if (flash > 0) {
    ctx.fillStyle = "rgba(255,60,60," + (flash * 0.5) + ")";
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  if (state === "title") {
    drawCenter("BOUNTY RUSH",
      "Catch 10 FREE bounties in 60 seconds.\nDodge the PAID ones. Avoid the SCAMS.\nThe agent works the free bounties — yes, all of them.", "#ffd23f");
  } else if (state === "win") {
    drawCenter("YOU WIN!",
      "10 FREE bounties caught — $0 spent.\nThe agent really can work all the free bounties.\nCome build on make.fun!", "#7ee787");
  } else if (state === "lose") {
    drawCenter("OUT OF TIME",
      "You caught " + caught + " of " + GOAL_FREE + " FREE bounties.\nThe free ones are still there — try again!", "#ff6b6b");
  }
  ctx.restore();
}

/* ---------- loop ---------- */
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  if (state === "play" || DEMO) update(dt);
  else updateFx(dt);
  if (DEMO && state === "title") { demoT += dt; if (demoT > 0.8) startGame(); }
  if (DEMO && (state === "win" || state === "lose")) { demoT += dt; if (demoT > 2.5) { demoT = 0; startGame(); } }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
