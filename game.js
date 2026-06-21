/* =================================================================
   game.js — "Adventure Mode": an OPT-IN side-scroller used to
   navigate the portfolio. It is fully optional: the site works
   100% by scrolling, and this overlay only appears when a visitor
   explicitly clicks a "Adventure Mode" button.

   No assets, no dependencies — everything is drawn on a canvas.
   ================================================================= */
(function () {
  "use strict";

  // ---- World layout ------------------------------------------------------
  const WORLD_W = 3900;
  const GROUND_H = 96;          // ground thickness from bottom
  const reduceMotion = window.matchMedia("(prefers-reduce-motion: reduce)").matches ||
                       window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Section banners (checkpoints). order = run from left to right.
  const BANNERS = [
    { x: 520,  id: "about",    label: "About",    icon: "📜" },
    { x: 1100, id: "flagship", label: "Flagship", icon: "⚔" },
    { x: 1720, id: "projects", label: "Projects", icon: "🛠" },
    { x: 2340, id: "skills",   label: "Skills",   icon: "🔮" },
    { x: 2900, id: "journey",  label: "Journey",  icon: "🧭" },
    { x: 3460, id: "contact",  label: "Contact",  icon: "✉" },
  ];

  // Floating platforms (offset = height of top surface above the ground).
  const PLATFORMS = [
    { x: 760,  w: 120, off: 120 },
    { x: 1380, w: 130, off: 150 },
    { x: 2000, w: 120, off: 130 },
    { x: 2600, w: 130, off: 170 },
    { x: 3150, w: 120, off: 140 },
  ];

  // ---- Physics -----------------------------------------------------------
  const GRAVITY = 2100;
  const MOVE_SPEED = 330;
  const JUMP_V = 760;

  // ---- State -------------------------------------------------------------
  let canvas, ctx, dpr = 1, W = 0, H = 0, groundY = 0;
  let rafId = null, lastT = 0, running = false;
  let cameraX = 0;
  let activeBanner = null;
  let starField = [];

  const keys = { left: false, right: false, jump: false };
  const hero = { x: 120, y: 0, vx: 0, vy: 0, w: 26, h: 42, onGround: false, face: 1, runPhase: 0 };

  // ---- Setup -------------------------------------------------------------
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    groundY = H - GROUND_H;
  }

  function buildStars() {
    // Deterministic-ish scatter (no Math.random dependence on first frame fidelity).
    starField = [];
    for (let i = 0; i < 90; i++) {
      const x = (i * 137.5) % WORLD_W;
      const y = ((i * 71.3) % 1) * 0 + ((i * 53) % 220) + 20;
      starField.push({ x, y, r: (i % 3 === 0 ? 1.6 : 1), tw: (i % 5) / 5 });
    }
  }

  // ---- Input -------------------------------------------------------------
  function onKeyDown(e) {
    switch (e.key) {
      case "ArrowLeft": case "a": case "A": keys.left = true; e.preventDefault(); break;
      case "ArrowRight": case "d": case "D": keys.right = true; e.preventDefault(); break;
      case "ArrowUp": case "w": case "W": case " ": case "Spacebar":
        keys.jump = true; e.preventDefault(); break;
      case "Enter": case "e": case "E": travel(); e.preventDefault(); break;
      case "Escape": close(); break;
    }
  }
  function onKeyUp(e) {
    switch (e.key) {
      case "ArrowLeft": case "a": case "A": keys.left = false; break;
      case "ArrowRight": case "d": case "D": keys.right = false; break;
      case "ArrowUp": case "w": case "W": case " ": case "Spacebar": keys.jump = false; break;
    }
  }

  function bindTouch() {
    const isTouch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    const tc = document.getElementById("touch-controls");
    if (isTouch && tc) tc.classList.add("on");
    document.querySelectorAll(".touch-btn").forEach((btn) => {
      const key = btn.getAttribute("data-key");
      const set = (v) => (e) => {
        e.preventDefault();
        if (key === "travel") { if (v) travel(); return; }
        if (key === "jump") keys.jump = v;
        if (key === "left") keys.left = v;
        if (key === "right") keys.right = v;
      };
      btn.addEventListener("touchstart", set(true), { passive: false });
      btn.addEventListener("touchend", set(false), { passive: false });
      btn.addEventListener("mousedown", set(true));
      btn.addEventListener("mouseup", set(false));
      btn.addEventListener("mouseleave", set(false));
    });
  }

  // ---- Core actions ------------------------------------------------------
  function travel() {
    if (!activeBanner) return;
    const id = activeBanner.id;
    close();
    const target = document.getElementById(id);
    if (target) {
      const behavior = reduceMotion ? "auto" : "smooth";
      target.scrollIntoView({ behavior, block: "start" });
      // Move focus for keyboard/screen-reader users without yanking scroll.
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    }
  }

  // ---- Update ------------------------------------------------------------
  function update(dt) {
    // Horizontal
    let dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    hero.vx = dir * MOVE_SPEED;
    if (dir !== 0) hero.face = dir;
    hero.x += hero.vx * dt;
    hero.x = Math.max(0, Math.min(WORLD_W - hero.w, hero.x));

    // Jump
    if (keys.jump && hero.onGround) {
      hero.vy = -JUMP_V;
      hero.onGround = false;
    }

    // Gravity
    hero.vy += GRAVITY * dt;
    const prevBottom = hero.y + hero.h;
    hero.y += hero.vy * dt;
    let bottom = hero.y + hero.h;

    hero.onGround = false;

    // Ground
    if (bottom >= groundY) {
      hero.y = groundY - hero.h;
      hero.vy = 0;
      hero.onGround = true;
      bottom = hero.y + hero.h;
    }

    // Platforms (land only when falling from above)
    for (const p of PLATFORMS) {
      const top = groundY - p.off;
      const withinX = hero.x + hero.w > p.x && hero.x < p.x + p.w;
      if (withinX && hero.vy >= 0 && prevBottom <= top + 2 && bottom >= top) {
        hero.y = top - hero.h;
        hero.vy = 0;
        hero.onGround = true;
      }
    }

    // Run animation phase
    if (hero.onGround && dir !== 0) hero.runPhase += dt * 12;
    else hero.runPhase = 0;

    // Camera
    const targetCam = Math.max(0, Math.min(WORLD_W - W, hero.x + hero.w / 2 - W * 0.42));
    cameraX += (targetCam - cameraX) * Math.min(1, dt * 8);

    // Nearest banner for the "travel" prompt
    activeBanner = null;
    let best = 90;
    const hc = hero.x + hero.w / 2;
    for (const b of BANNERS) {
      const d = Math.abs(b.x - hc);
      if (d < best) { best = d; activeBanner = b; }
    }
  }

  // ---- Render ------------------------------------------------------------
  function drawBackground() {
    // Sky gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0a0c16");
    g.addColorStop(0.55, "#0d1322");
    g.addColorStop(1, "#10182b");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Aurora glow
    const a = ctx.createRadialGradient(W * 0.7, H * 0.2, 0, W * 0.7, H * 0.2, H * 0.8);
    a.addColorStop(0, "rgba(167,139,250,0.12)");
    a.addColorStop(1, "rgba(167,139,250,0)");
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, W, H);

    // Stars (slow parallax)
    const sp = cameraX * 0.25;
    for (const s of starField) {
      const sx = s.x - sp;
      if (sx < -10 || sx > W + 10) continue;
      ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin((sx + s.tw * 40) * 0.01));
      ctx.fillStyle = "#cdd6ff";
      ctx.beginPath();
      ctx.arc(sx, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Mountains (mid parallax)
    drawMountains(cameraX * 0.5, groundY, "#161c30", 0);
    drawMountains(cameraX * 0.7, groundY, "#1d2540", 140);
  }

  function drawMountains(off, baseY, color, phase) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    const step = 160;
    for (let x = -((off + phase) % step) - step; x < W + step; x += step) {
      const h = 90 + 60 * Math.abs(Math.sin((x + off + phase) * 0.01));
      ctx.lineTo(x + step / 2, baseY - h);
      ctx.lineTo(x + step, baseY);
    }
    ctx.lineTo(W, baseY);
    ctx.closePath();
    ctx.fill();
  }

  function drawGround() {
    // Ground slab
    ctx.fillStyle = "#0c1020";
    ctx.fillRect(0, groundY, W, GROUND_H);
    // Top edge glow line
    ctx.fillStyle = "rgba(255,122,69,0.5)";
    ctx.fillRect(0, groundY, W, 2);
    // Cobble ticks
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    const start = -((cameraX) % 48);
    for (let x = start; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 8);
      ctx.lineTo(x, groundY + GROUND_H);
      ctx.stroke();
    }
  }

  function drawPlatforms() {
    for (const p of PLATFORMS) {
      const x = p.x - cameraX;
      if (x + p.w < -20 || x > W + 20) continue;
      const top = groundY - p.off;
      ctx.fillStyle = "#1a2138";
      roundRect(x, top, p.w, 16, 6);
      ctx.fill();
      ctx.fillStyle = "rgba(167,139,250,0.6)";
      ctx.fillRect(x, top, p.w, 2);
      // support beam
      ctx.fillStyle = "rgba(26,33,56,0.5)";
      ctx.fillRect(x + p.w / 2 - 3, top + 16, 6, p.off - 16);
    }
  }

  function drawBanners(t) {
    for (const b of BANNERS) {
      const x = b.x - cameraX;
      if (x < -120 || x > W + 120) continue;
      const isActive = activeBanner && activeBanner.id === b.id;
      const postTop = groundY - 168;

      // Glow pool on ground
      const glow = ctx.createRadialGradient(x, groundY, 0, x, groundY, 110);
      const c = isActive ? "255,122,69" : "167,139,250";
      glow.addColorStop(0, `rgba(${c},${isActive ? 0.4 : 0.22})`);
      glow.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x - 120, groundY - 120, 240, 240);

      // Posts
      ctx.fillStyle = "#2a3350";
      ctx.fillRect(x - 46, postTop, 6, 168);
      ctx.fillRect(x + 40, postTop, 6, 168);

      // Banner cloth
      const sway = reduceMotion ? 0 : Math.sin(t * 0.002 + b.x) * 4;
      ctx.fillStyle = isActive
        ? "rgba(255,122,69,0.92)"
        : "rgba(58,68,108,0.92)";
      ctx.beginPath();
      ctx.moveTo(x - 44, postTop + 6);
      ctx.lineTo(x + 44, postTop + 6);
      ctx.lineTo(x + 44, postTop + 78 + sway);
      ctx.lineTo(x, postTop + 64);
      ctx.lineTo(x - 44, postTop + 78 - sway);
      ctx.closePath();
      ctx.fill();

      // Icon + label on cloth
      ctx.fillStyle = isActive ? "#1a0d06" : "#cdd6ff";
      ctx.font = "20px serif";
      ctx.textAlign = "center";
      ctx.fillText(b.icon, x, postTop + 36);
      ctx.font = "600 13px Inter, sans-serif";
      ctx.fillText(b.label, x, postTop + 56);

      // Travel prompt
      if (isActive) {
        const py = postTop - 26 + (reduceMotion ? 0 : Math.sin(t * 0.005) * 4);
        ctx.fillStyle = "rgba(10,12,18,0.9)";
        roundRect(x - 86, py - 18, 172, 28, 8);
        ctx.fill();
        ctx.strokeStyle = "rgba(232,193,122,0.7)";
        ctx.lineWidth = 1;
        roundRect(x - 86, py - 18, 172, 28, 8);
        ctx.stroke();
        ctx.fillStyle = "#e8c17a";
        ctx.font = "600 12px Inter, sans-serif";
        ctx.fillText("Press Enter to travel ▸", x, py + 1);
      }
      ctx.textAlign = "left";
    }
  }

  function drawHero() {
    const x = hero.x - cameraX;
    const y = hero.y;
    const cx = x + hero.w / 2;

    // Ember glow under hero
    const gl = ctx.createRadialGradient(cx, y + hero.h, 0, cx, y + hero.h, 38);
    gl.addColorStop(0, "rgba(255,122,69,0.35)");
    gl.addColorStop(1, "rgba(255,122,69,0)");
    ctx.fillStyle = gl;
    ctx.fillRect(cx - 38, y + hero.h - 38, 76, 76);

    ctx.save();
    ctx.translate(cx, y);
    ctx.scale(hero.face, 1);

    const swing = Math.sin(hero.runPhase) * 7;

    // Legs
    ctx.strokeStyle = "#1b2236";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-4, hero.h - 16);
    ctx.lineTo(-4 + swing, hero.h);
    ctx.moveTo(4, hero.h - 16);
    ctx.lineTo(4 - swing, hero.h);
    ctx.stroke();

    // Cloak / body
    ctx.fillStyle = "#46406b";
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(11, hero.h - 12);
    ctx.lineTo(-11, hero.h - 12);
    ctx.closePath();
    ctx.fill();

    // Cloak trim (ember)
    ctx.fillStyle = "#ff7a45";
    ctx.fillRect(-11, hero.h - 15, 22, 3);

    // Hood / head
    ctx.fillStyle = "#5a5388";
    ctx.beginPath();
    ctx.arc(0, 2, 9, 0, Math.PI * 2);
    ctx.fill();
    // Face shadow
    ctx.fillStyle = "#11131f";
    ctx.beginPath();
    ctx.arc(2, 3, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye glow
    ctx.fillStyle = "#ffd27a";
    ctx.beginPath();
    ctx.arc(3.5, 3, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawStartHint() {
    if (cameraX > 60) return;
    const x = 150 - cameraX;
    ctx.fillStyle = "rgba(154,163,192,0.9)";
    ctx.font = "600 15px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Run right →  reach a banner to jump to that section", x, groundY - 40);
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

  function render(t) {
    drawBackground();
    drawGround();
    drawPlatforms();
    drawBanners(t);
    drawStartHint();
    drawHero();
  }

  // ---- Loop --------------------------------------------------------------
  function frame(t) {
    if (!running) return;
    const dt = Math.min(0.033, (t - lastT) / 1000 || 0);
    lastT = t;
    update(dt);
    render(t);
    rafId = requestAnimationFrame(frame);
  }

  // ---- Open / close ------------------------------------------------------
  function open() {
    if (running) return;
    const overlay = document.getElementById("game-overlay");
    canvas = document.getElementById("game-canvas");
    ctx = canvas.getContext("2d");

    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("game-open");

    resize();
    buildStars();

    // reset hero
    hero.x = 120; hero.y = groundY - hero.h; hero.vx = 0; hero.vy = 0;
    hero.onGround = true; hero.face = 1; hero.runPhase = 0;
    cameraX = 0; activeBanner = null;
    keys.left = keys.right = keys.jump = false;

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", resize);

    running = true;
    lastT = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function close() {
    if (!running) return;
    running = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", resize);

    const overlay = document.getElementById("game-overlay");
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("game-open");
  }

  // Wire exit button + touch once DOM is ready
  document.addEventListener("DOMContentLoaded", () => {
    const exit = document.getElementById("game-exit");
    if (exit) exit.addEventListener("click", close);
    bindTouch();
  });

  // Public API (used by main.js launch buttons)
  window.AdventureGame = { open, close };
})();
