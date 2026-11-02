export function createGame(root) {
  const W = 480, H = 640;
  const canvas = root.querySelector("#game");
  const ctx = canvas.getContext("2d");
  const stage = root.querySelector(".stage");
  const frameEl = root.querySelector(".frame");

  const scoreEl = root.querySelector("#score");
  const hiEl = root.querySelector("#hiscore");
  const livesEl = root.querySelector("#lives");
  const overlayEl = root.querySelector("#overlay");
  const pauseBtn = root.querySelector("#pause-btn");
  const muteBtn = root.querySelector("#mute-btn");

  const UI_FONT = getComputedStyle(root).fontFamily || "sans-serif";

  const abort = new AbortController();
  const listen = (target, type, handler) =>
    target.addEventListener(type, handler, { signal: abort.signal });

  // Palette (canvas surface)
  const ACCENT = "#46d9ff";
  const ENEMY = "#ff4d7d";
  const TANK = "#ffb14d";
  const FAST = "#a7ff4d";
  const BULLET = "#aef1ff";

  let state = "menu"; // menu | play | pause | over
  let score = 0, hiScore = 0, lives = 3;
  let tripleUntil = 0;

  const player = { x: W / 2, y: H - 72, w: 30, h: 32, r: 13, speed: 300, cooldown: 0, fireRate: 0.18, invuln: 0 };
  let bullets = [];
  let enemies = [];
  let pickups = [];
  let particles = [];
  let stars = [];

  const keys = { left: false, right: false, fire: false };
  let pointer = { active: false, x: 0 };
  let elapsed = 0, spawnTimer = 1.2;

  // ---- Audio ----
  let actx = null, muted = false;
  function ensureAudio() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (actx && actx.state === "suspended") actx.resume();
  }
  function beep(freq, dur, type, vol, slide) {
    if (!actx || muted) return;
    try {
      const t = actx.currentTime;
      const o = actx.createOscillator();
      const g = actx.createGain();
      o.type = type || "square";
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(vol || 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + dur);
    } catch (e) {}
  }
  function boomSound() {
    if (!actx || muted) return;
    try {
      const t = actx.currentTime, len = 0.28;
      const buf = actx.createBuffer(1, Math.floor(actx.sampleRate * len), actx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
      const src = actx.createBufferSource(); src.buffer = buf;
      const f = actx.createBiquadFilter(); f.type = "lowpass";
      f.frequency.setValueAtTime(1200, t);
      f.frequency.exponentialRampToValueAtTime(110, t + len);
      const g = actx.createGain();
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(f).connect(g).connect(actx.destination);
      src.start(t);
    } catch (e) {}
  }
  const shootSound = () => beep(760, 0.07, "square", 0.05, 240);
  const hitSound = () => beep(180, 0.22, "sawtooth", 0.12, 60);
  const powerSound = () => { beep(520, 0.08, "triangle", 0.1, 880); setTimeout(() => beep(880, 0.1, "triangle", 0.1, 1500), 70); };

  // ---- High score ----
  function loadHi() { try { return parseInt(localStorage.getItem("nave-estelar-hi"), 10) || 0; } catch (e) { return 0; } }
  function saveHi(v) { try { localStorage.setItem("nave-estelar-hi", String(v)); } catch (e) {} }

  // ---- Stars ----
  function initStars() {
    stars = [];
    for (let i = 0; i < 90; i++) {
      const z = 0.3 + Math.random() * 0.7;
      stars.push({ x: Math.random() * W, y: Math.random() * H, z, r: 0.5 + z * 1.4 });
    }
  }

  function updateStars(dt) {
    for (const s of stars) {
      s.y += (22 + s.z * 90) * dt;
      if (s.y > H) { s.y = -2; s.x = Math.random() * W; }
    }
  }

  // ---- Helpers ----
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function spawnParticles(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 160;
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35 + Math.random() * 0.35, max: 0.7, color });
    }
  }

  // ---- Entity spawning ----
  function spawnEnemy() {
    const d = Math.min(1, elapsed / 100);
    const roll = Math.random();
    let e;
    if (roll < 0.14) { // tank
      e = { type: "tank", x: Math.random() * (W - 60) + 30, y: -30, r: 22, vy: 52 + d * 22, hp: 3, maxHp: 3, phase: Math.random() * 6.28, color: TANK, score: 40 };
    } else if (roll < 0.34) { // fast
      e = { type: "fast", x: Math.random() * (W - 60) + 30, y: -24, r: 11, vy: 190 + d * 70, hp: 1, maxHp: 1, phase: 0, color: FAST, score: 20 };
    } else { // normal
      e = { type: "normal", x: Math.random() * (W - 60) + 30, y: -24, r: 14, vy: 84 + d * 56, hp: 1, maxHp: 1, phase: Math.random() * 6.28, color: ENEMY, score: 10 };
    }
    enemies.push(e);
  }

  function spawnPickup(x, y) {
    pickups.push({ x, y, r: 12, vy: 70 });
  }

  // ---- Fire ----
  function fire() {
    const triple = performance.now() < tripleUntil;
    const angles = triple ? [-0.22, 0, 0.22] : [0];
    for (const a of angles) {
      bullets.push({ x: player.x + Math.sin(a) * 8, y: player.y - 16, vx: Math.sin(a) * 320, vy: -760 });
    }
    shootSound();
  }

  // ---- Life / state ----
  function renderLives() {
    livesEl.innerHTML = "";
    for (let i = 0; i < lives; i++) {
      const s = document.createElement("span");
      s.className = "life";
      s.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 2 L20 21 L12 16 L4 21 Z" fill="var(--accent)"/></svg>';
      livesEl.appendChild(s);
    }
  }

  function loseLife() {
    lives--;
    renderLives();
    player.invuln = 1.6;
    spawnParticles(player.x, player.y, ACCENT, 26);
    hitSound();
    if (lives <= 0) gameOver();
  }

  function gameOver() {
    state = "over";
    if (score > hiScore) { hiScore = score; saveHi(hiScore); }
    hiEl.textContent = hiScore;
    showOverlay(
      '<h1 class="over">FIM DE JOGO</h1>' +
      '<p class="final">' + score + ' pts</p>' +
      '<p>Recorde: ' + hiScore + ' pts</p>' +
      '<button class="primary" id="restart-btn">Jogar de novo</button>'
    );
    root.querySelector("#restart-btn").onclick = () => startGame();
  }

  function startGame() {
    ensureAudio();
    score = 0; lives = 3; elapsed = 0; spawnTimer = 1.1;
    bullets = []; enemies = []; pickups = []; particles = [];
    tripleUntil = 0;
    player.x = W / 2; player.invuln = 0; player.cooldown = 0;
    scoreEl.textContent = "0"; hiEl.textContent = hiScore; renderLives();
    state = "play";
    hideOverlay();
  }

  // ---- Overlay ----
  function showOverlay(html) { overlayEl.innerHTML = html; overlayEl.style.display = "flex"; }
  function hideOverlay() { overlayEl.style.display = "none"; }

  function showMenu() {
    showOverlay(
      '<h1>NAVE ESTELAR</h1>' +
      '<div class="keys">' +
        '<b>←</b><b>→</b> ou <b>A</b><b>D</b> mover<br>' +
        '<b>ESPAÇO</b> atirar &nbsp;·&nbsp; <b>P</b> pausar<br>' +
        'no celular, arraste para mover (atira sozinho)' +
      '</div>' +
      '<button class="primary" id="start-btn">Jogar</button>'
    );
    root.querySelector("#start-btn").onclick = () => startGame();
  }

  function showPause() {
    showOverlay(
      '<h1>PAUSADO</h1>' +
      '<button class="primary" id="resume-btn">Continuar</button>'
    );
    root.querySelector("#resume-btn").onclick = () => { state = "play"; hideOverlay(); };
  }

  function togglePause() {
    if (state === "play") { state = "pause"; showPause(); }
    else if (state === "pause") { state = "play"; hideOverlay(); }
  }

  // ---- Update ----
  function update(dt) {
    elapsed += dt;

    // movement
    if (pointer.active) {
      const target = (pointer.x / frameEl.clientWidth) * W;
      const dx = target - player.x;
      const step = player.speed * 2.4 * dt;
      if (Math.abs(dx) > 2) player.x += clamp(dx, -step, step);
      if (keys.left) player.x -= player.speed * dt;
      if (keys.right) player.x += player.speed * dt;
    } else {
      if (keys.left) player.x -= player.speed * dt;
      if (keys.right) player.x += player.speed * dt;
    }
    player.x = clamp(player.x, 22, W - 22);
    if (player.invuln > 0) player.invuln -= dt;

    // firing
    player.cooldown -= dt;
    if ((keys.fire || pointer.active) && player.cooldown <= 0) {
      fire();
      player.cooldown = player.fireRate;
    }

    // spawn
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy();
      const d = Math.min(1, elapsed / 100);
      spawnTimer = 1.15 - d * 0.73;
    }

    // bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > W + 20) bullets.splice(i, 1);
    }

    // enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.phase += dt * 3;
      e.y += e.vy * dt;
      if (e.type === "normal") e.x += Math.sin(e.phase) * 22 * dt;

      // off bottom
      if (e.y - e.r > H + 10) { enemies.splice(i, 1); loseLife(); continue; }

      // collide with player
      if (player.invuln <= 0 && dist(e, { x: player.x, y: player.y - 4 }) < e.r + player.r) {
        spawnParticles(e.x, e.y, e.color, 18);
        enemies.splice(i, 1);
        loseLife();
        continue;
      }
    }

    // bullets vs enemies
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (dist(b, e) < e.r + 4) {
          e.hp -= 1;
          hit = true;
          if (e.hp <= 0) {
            score += e.score;
            scoreEl.textContent = score;
            spawnParticles(e.x, e.y, e.color, 20);
            boomSound();
            if (Math.random() < 0.1) spawnPickup(e.x, e.y);
            enemies.splice(j, 1);
          } else {
            beep(300, 0.05, "square", 0.05, 200);
          }
          break;
        }
      }
      if (hit) bullets.splice(i, 1);
    }

    // pickups
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.y += p.vy * dt;
      if (p.y - p.r > H) { pickups.splice(i, 1); continue; }
      if (dist(p, { x: player.x, y: player.y }) < p.r + player.r) {
        tripleUntil = performance.now() + 8000;
        powerSound();
        spawnParticles(p.x, p.y, ACCENT, 16);
        pickups.splice(i, 1);
      }
    }

    // particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  // ---- Render ----
  function drawPlayer() {
    const p = player;
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.invuln > 0 && Math.floor(performance.now() / 90) % 2 === 0) ctx.globalAlpha = 0.35;

    // engine flame
    const flame = 9 + Math.random() * 9;
    const g = ctx.createLinearGradient(0, 13, 0, 13 + flame);
    g.addColorStop(0, "rgba(255,190,90,.95)");
    g.addColorStop(1, "rgba(255,80,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-4, 13); ctx.lineTo(4, 13); ctx.lineTo(0, 13 + flame);
    ctx.closePath(); ctx.fill();

    // wings
    ctx.fillStyle = ACCENT;
    ctx.shadowColor = ACCENT; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(-9, 3); ctx.lineTo(-19, 15); ctx.lineTo(-9, 11); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, 3); ctx.lineTo(19, 15); ctx.lineTo(9, 11); ctx.closePath(); ctx.fill();

    // hull
    ctx.fillStyle = "#eaf7ff";
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 14); ctx.lineTo(0, 8); ctx.lineTo(-11, 14); ctx.closePath(); ctx.fill();

    // cockpit
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ff9d3c";
    ctx.beginPath(); ctx.arc(0, -4, 3.4, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = e.color; ctx.shadowBlur = 12;
    ctx.strokeStyle = e.color; ctx.fillStyle = e.color;

    if (e.type === "normal") {
      ctx.rotate(Math.sin(e.phase) * 0.4);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = i % 2 === 0 ? e.r : e.r * 0.55;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.arc(0, 0, e.r * 0.35, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === "tank") {
      ctx.rotate(e.phase * 0.4);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * e.r, py = Math.sin(a) * e.r;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
      ctx.fillStyle = "#0b1120";
      ctx.beginPath(); ctx.arc(0, 0, e.r * 0.5, 0, Math.PI * 2); ctx.fill();
      // hp pips
      ctx.fillStyle = e.color;
      for (let i = 0; i < e.hp; i++) {
        ctx.fillRect(-7 + i * 6, -2, 4, 4);
      }
    } else { // fast
      ctx.rotate(Math.PI);
      ctx.beginPath(); ctx.moveTo(0, -e.r); ctx.lineTo(e.r, e.r); ctx.lineTo(0, e.r * 0.4); ctx.lineTo(-e.r, e.r);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#04050c";
    ctx.fillRect(0, 0, W, H);

    // stars
    for (const s of stars) {
      ctx.globalAlpha = 0.25 + s.z * 0.6;
      ctx.fillStyle = "#cfe8ff";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (state === "menu") return;

    // pickups
    for (const p of pickups) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(performance.now() / 300);
      ctx.shadowColor = ACCENT; ctx.shadowBlur = 14;
      ctx.strokeStyle = ACCENT; ctx.fillStyle = ACCENT;
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.restore();
      ctx.fillStyle = ACCENT;
      ctx.font = `700 12px ${UI_FONT}`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("P", p.x, p.y + 1);
    }

    // bullets
    ctx.shadowColor = BULLET; ctx.shadowBlur = 8;
    ctx.strokeStyle = BULLET; ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 3;
    for (const b of bullets) {
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.012, b.y + 10); ctx.stroke();
    }

    // enemies
    for (const e of enemies) drawEnemy(e);

    // particles
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.2 * (p.life / p.max) + 0.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawPlayer();

    // powerup timer
    if (performance.now() < tripleUntil) {
      const s = Math.ceil((tripleUntil - performance.now()) / 1000);
      ctx.shadowBlur = 0;
      ctx.fillStyle = ACCENT;
      ctx.font = `600 13px ${UI_FONT}`;
      ctx.textAlign = "left"; ctx.textBaseline = "top";
      ctx.fillText("TRIPLO " + s + "s", 10, 8);
    }
  }

  // ---- Loop ----
  let raf = 0;
  let destroyed = false;
  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    updateStars(dt);
    if (state === "play") update(dt);
    render();
    raf = requestAnimationFrame(frame);
  }

  // ---- Input ----
  listen(window, "keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "arrowright" || k === "arrowup" || k === " " || k === "spacebar") {
      e.preventDefault();
    }
    if (k === "arrowleft" || k === "a") keys.left = true;
    else if (k === "arrowright" || k === "d") keys.right = true;
    else if (k === " " || k === "arrowup") keys.fire = true;
    else if (k === "p") togglePause();
  });
  listen(window, "keyup", (e) => {
    const k = e.key.toLowerCase();
    if (k === "arrowleft" || k === "a") keys.left = false;
    else if (k === "arrowright" || k === "d") keys.right = false;
    else if (k === " " || k === "arrowup") keys.fire = false;
  });

  listen(canvas, "pointerdown", (e) => {
    if (state !== "play") return;
    pointer.active = true;
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    ensureAudio();
  });
  listen(canvas, "pointermove", (e) => {
    if (!pointer.active) return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
  });
  listen(window, "pointerup", () => { pointer.active = false; });
  listen(window, "pointercancel", () => { pointer.active = false; });

  listen(pauseBtn, "click", () => { if (state === "play" || state === "pause") togglePause(); });
  listen(muteBtn, "click", () => {
    muted = !muted;
    muteBtn.textContent = muted ? "🔇" : "🔊";
  });

  listen(document, "visibilitychange", () => {
    if (document.hidden && state === "play") { state = "pause"; showPause(); }
  });

  // ---- Resize ----
  function fit() {
    if (destroyed) return;
    const availW = stage.clientWidth - 32;
    const availH = stage.clientHeight - 20;
    if (availW <= 40 || availH <= 40) { requestAnimationFrame(fit); return; }
    const scale = Math.min(availW / W, availH / H);
    const cssW = Math.max(200, Math.floor(W * scale));
    const cssH = Math.max(200, Math.floor(H * scale));
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
  }
  listen(window, "resize", fit);

  // ---- Boot ----
  hiScore = loadHi();
  hiEl.textContent = hiScore;
  renderLives();
  initStars();
  fit();
  showMenu();
  raf = requestAnimationFrame(frame);

  return () => {
    destroyed = true;
    abort.abort();
    cancelAnimationFrame(raf);
    if (actx) actx.close().catch(() => {});
  };
}
