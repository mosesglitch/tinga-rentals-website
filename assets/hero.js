(() => {
  // 41 WebP frames picked from the video's 73: every 2nd frame where the scene barely
  // changes, every frame while the farmland appears (crossfading fills the gaps).
  const FRAME_COUNT = 41;
  const IMG_W = 852, IMG_H = 1064;  // video frame size (portrait, ~4:5)
  const BG = "#fdfdfd";              // page background, matches the video's white
  const framePath = (i) => `frames/frame_${String(i).padStart(4, "0")}.webp`;

  // Intro: frames 1-24 (index 0-23) autoplay on load: the tractor on white, then the
  // farmland and sky appear around it (frames 13-18). Scrolling then continues from there.
  const INTRO_END = 23;
  const INTRO_DURATION = 2600;  // ms

  // Scroll progress -> frame position, after the intro.
  const KEYS = [
    [0.00, INTRO_END],  // where the intro stops
    [1.00, 40],         // farm scene settles
  ];

  const canvas = document.getElementById("frames");
  const ctx = canvas.getContext("2d");
  const scrolly = document.getElementById("scrolly");
  const loader = document.getElementById("loader");
  const hint = document.getElementById("scroll-hint");
  const nav = document.querySelector(".nav");
  const life = document.getElementById("life");
  const lctx = life.getContext("2d");

  // Sky: the video's sky is pale and fades to white near the top of the frame. The white
  // part is cropped off and a sky gradient is painted from the top of the page down to the
  // horizon instead. It fades in with the farmland (frames 12-16).
  const SKY_TOP = "#a9cbeb";     // top of the page
  const SKY_LOW = "#e6eff9";     // matches the video's sky just above the hills
  const SKY_FROM = 12, SKY_TO = 16;
  const CROP_TOP = 0.35;         // white sky trimmed off the top of every frame
  const HORIZON = 0.43;          // hills start at ~43% of the frame height
  const captions = [...document.querySelectorAll(".caption")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const images = new Array(FRAME_COUNT);
  let loaded = 0, introLoaded = 0, introStarted = false;
  let introPos = 0;         // frame position during the intro; null once it is over
  let drawnPos = -1, drawnComplete = false;
  let ticking = false;
  let dpr = 1;

  for (let i = 0; i < FRAME_COUNT; i++) {
    const img = new Image();
    img.decoding = "async";
    img.onload = img.onerror = () => {
      loaded++;
      loader.textContent = `Loading ${Math.round((loaded / FRAME_COUNT) * 100)}%`;
      if (loaded === FRAME_COUNT) loader.classList.add("done");
      if (i <= INTRO_END && ++introLoaded === INTRO_END + 1) startIntro();
      drawnPos = -1; requestRender();
    };
    img.src = framePath(i + 1);
    images[i] = img;
  }

  const ready = (img) => img && img.complete && img.naturalWidth > 0;

  function progress() {
    const rect = scrolly.getBoundingClientRect();
    const total = scrolly.offsetHeight - window.innerHeight;
    return Math.min(1, Math.max(0, -rect.top / total));
  }

  function scrollPos(p) {
    for (let k = 1; k < KEYS.length; k++) {
      const [p0, f0] = KEYS[k - 1], [p1, f1] = KEYS[k];
      if (p <= p1) return f0 + (f1 - f0) * ((p - p0) / (p1 - p0));
    }
    return KEYS[KEYS.length - 1][1];
  }

  const targetPos = () => (introPos !== null ? introPos : scrollPos(progress()));

  function nearestLoaded(idx) {
    for (let d = 0; d < FRAME_COUNT; d++) {
      for (const j of [idx - d, idx + d]) if (ready(images[j])) return images[j];
    }
    return null;
  }

  // Portrait (phones): trim the empty white sky at the top and a little at the bottom,
  // zoom in slightly, and keep the image and caption together as one centred group.
  const PORTRAIT = { cropTop: CROP_TOP, cropBottom: 0.12, zoom: 1.08, gap: 12 };
  const NAV_H = 64;
  const stage = document.querySelector(".stage");
  let portraitRect = null;

  function layoutPortrait(cw, ch) {
    const sy = IMG_H * PORTRAIT.cropTop;
    const sh = IMG_H * (1 - PORTRAIT.cropTop - PORTRAIT.cropBottom);
    const gap = PORTRAIT.gap * dpr, top = NAV_H * dpr, avail = ch - top;
    const capH = Math.max(...captions.map((c) => c.offsetHeight)) * dpr;  // tallest caption
    let w = cw * PORTRAIT.zoom, h = w * sh / IMG_W;
    if (h + gap + capH > avail) { h = Math.max(avail - gap - capH, ch * 0.25); w = h * IMG_W / sh; }
    const y = top + Math.max(0, (avail - (h + gap + capH)) / 2);
    stage.style.setProperty("--cap-top", `${(y + h + gap) / dpr}px`);
    portraitRect = { x: (cw - w) / 2, y, w, h, sy, sh, fadeTop: 0.1 };
  }

  // Where the frame goes on screen, and which part of the source frame is shown.
  function frameRect(cw, ch) {
    if (cw / ch >= 1) {
      // Landscape: image on the right, near the bottom, sky above it; text on the left.
      const sy = IMG_H * CROP_TOP, sh = IMG_H - sy;
      const ar = IMG_W / sh;
      let w = Math.min(cw * 0.54, ch * 0.85 * ar), h = w / ar;
      return { x: cw - w, y: ch - h, w, h, sy, sh, fadeTop: 0.06 };   // runs to the right and bottom edges
    }
    if (!portraitRect) layoutPortrait(cw, ch);
    return portraitRect;
  }

  // Sky gradient from the top of the page to the horizon, then fading to the page colour.
  function drawSky(r, pos, cw, ch) {
    const alpha = Math.min(1, Math.max(0, (pos - SKY_FROM) / (SKY_TO - SKY_FROM)));
    if (alpha <= 0) return;
    const imgTop = r.y + r.h * r.fadeTop;
    const horizon = r.y + ((IMG_H * HORIZON - r.sy) / r.sh) * r.h;
    const end = Math.min(ch, horizon + ch * 0.15);
    const at = (y) => Math.min(1, Math.max(0, y / end));
    const g = ctx.createLinearGradient(0, 0, 0, end);
    g.addColorStop(0, SKY_TOP);
    g.addColorStop(at(imgTop), SKY_LOW);
    g.addColorStop(Math.max(at(imgTop), at(horizon)), SKY_LOW);
    g.addColorStop(1, BG);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cw, end);
    ctx.globalAlpha = 1;
  }

  const sharp = document.createElement("canvas");
  const sctx = sharp.getContext("2d");

  function draw(pos) {
    const cw = canvas.width, ch = canvas.height;
    const i = Math.floor(pos), frac = pos - i;
    let a = images[i], b = images[i + 1];
    if (!ready(a)) a = nearestLoaded(i);
    if (!a) return false;
    const blend = frac > 0.01 && ready(b) && a === images[i];

    const r = frameRect(cw, ch);
    sharp.width = Math.round(r.w);
    sharp.height = Math.round(r.h);
    sctx.globalCompositeOperation = "source-over";
    sctx.globalAlpha = 1;
    const sh = r.sh;
    sctx.drawImage(a, 0, r.sy, IMG_W, sh, 0, 0, sharp.width, sharp.height);
    if (blend) {             // crossfade to the next frame for smooth motion
      sctx.globalAlpha = frac;
      sctx.drawImage(b, 0, r.sy, IMG_W, sh, 0, 0, sharp.width, sharp.height);
      sctx.globalAlpha = 1;
    }

    // Fade the top and bottom edges into the page (no side fade).
    sctx.globalCompositeOperation = "destination-in";
    const v = sctx.createLinearGradient(0, 0, 0, sharp.height);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(r.fadeTop, "rgba(0,0,0,1)");
    v.addColorStop(0.86, "rgba(0,0,0,1)");
    v.addColorStop(1, "rgba(0,0,0,0)");
    sctx.fillStyle = v;
    sctx.fillRect(0, 0, sharp.width, sharp.height);
    sctx.globalCompositeOperation = "source-over";

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, cw, ch);
    drawSky(r, pos, cw, ch);
    scene.r = r; scene.pos = pos;
    ctx.drawImage(sharp, r.x, r.y);
    return a === images[i] && (frac <= 0.01 || blend);
  }

  function render() {
    ticking = false;
    const p = progress();
    const pos = targetPos();
    if (Math.abs(pos - drawnPos) > 0.005 || !drawnComplete) {
      drawnComplete = draw(pos);
      drawnPos = pos;
    }
    nav.classList.toggle("solid", scrolly.getBoundingClientRect().bottom <= nav.offsetHeight);
    hint.style.opacity = p > 0.02 ? 0 : 1;
    for (const c of captions) c.classList.toggle("active", p >= +c.dataset.from && p < +c.dataset.to);
  }

  function requestRender() {
    if (!ticking) { ticking = true; requestAnimationFrame(render); }
  }

  function startIntro() {
    if (introStarted || introPos === null) return;
    introStarted = true;
    if (reduceMotion) { introPos = null; return requestRender(); }
    let t0 = null;
    const step = (now) => {
      if (introPos === null) return;              // cancelled by scrolling
      if (t0 === null) t0 = now;
      const t = Math.min(1, (now - t0) / INTRO_DURATION);
      introPos = (0.5 - Math.cos(Math.PI * t) / 2) * INTRO_END;  // ease in and out
      render();
      if (t < 1) requestAnimationFrame(step); else { introPos = null; render(); }
    };
    requestAnimationFrame(step);
  }

  // ---------- Ambient life: clouds, birds, pollen, exhaust, beacon and grass ----------
  const scene = { r: null, pos: 0 };
  const rand = (a, b) => a + Math.random() * (b - a);
  const mouse = { x: -1e4, y: -1e4 };

  const cloud = document.createElement("canvas");
  cloud.width = 360; cloud.height = 140;
  {
    const c = cloud.getContext("2d");
    for (const [x, y, rad] of [[90, 90, 48], [145, 72, 62], [210, 80, 54], [265, 94, 40], [180, 96, 52]]) {
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, "rgba(255,255,255,.85)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
    }
  }
  const clouds = [[0.05, 0.11, 1.0, 9], [0.42, 0.06, 0.7, 6], [0.70, 0.16, 1.25, 12], [0.88, 0.09, 0.55, 5]]
    .map(([x, y, s, v]) => ({ x, y, s, v }));
  const motes = Array.from({ length: 34 }, () => ({ x: Math.random(), y: rand(0.3, 1), s: rand(0.8, 2.4), v: rand(0.006, 0.022), p: rand(0, 7) }));
  let puffs = [], birds = [], grass = [], nextPuff = 0, nextFlock = 2.5, last = 0, stageVisible = true;

  function seedGrass() {
    const w = life.width / dpr, portrait = life.width < life.height;
    const colours = ["#2f7d27", "#4c9a2c", "#6fb535", "#93c947"];
    grass = [];
    for (let x = -10; x < w + 10; x += portrait ? 5 : 4) {
      grass.push({ x: x + rand(-3, 3), h: rand(10, portrait ? 26 : 52) * (Math.random() < 0.08 ? 1.35 : 1), w: rand(2.5, 5),
                   lean: rand(-5, 5), c: colours[Math.floor(rand(0, 4))] });
    }
  }

  // The open sky: below the nav and above the tractor's cab, wherever the frame sits on screen.
  function skyBand() {
    const r = scene.r, cabTop = (r.y + ((IMG_H * 0.395 - r.sy) / r.sh) * r.h) / dpr;
    return [76, Math.max(84, cabTop)];
  }

  function flock(x, y, dir) {
    const small = life.width < life.height;       // phones: fewer, smaller birds in a tighter group
    const k = small ? 0.6 : 1, speed = rand(55, 85) * k * dir;
    for (let i = 0; i < (small ? 3 : 5); i++) {
      birds.push({ x: x - dir * (i * 24 + rand(-6, 6)) * k, y: y + (i % 2 ? 1 : -1) * i * 3 * k + rand(-2, 2),
                   v: speed, p: rand(0, 7), s: rand(5, 8) * k });
    }
  }

  function animate(ms) {
    requestAnimationFrame(animate);
    if (!stageVisible || !scene.r) return;
    const t = ms / 1000, dt = Math.min(0.05, t - last || 0.016);
    last = t;
    const w = life.width / dpr, h = life.height / dpr, r = scene.r;
    const farm = Math.min(1, Math.max(0, (scene.pos - SKY_FROM) / (SKY_TO - SKY_FROM)));
    // source-frame pixel -> CSS pixel on screen
    const at = (sx, sy) => [(r.x + (sx / IMG_W) * r.w) / dpr, (r.y + ((sy - r.sy) / r.sh) * r.h) / dpr];
    const k = r.w / dpr / IMG_W;   // on-screen scale of the tractor

    lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lctx.clearRect(0, 0, w, h);

    // drifting clouds
    lctx.globalAlpha = farm * 0.8;
    for (const c of clouds) {
      c.x += (c.v * dt) / w;
      const cw = 360 * c.s;
      if (c.x * w > w) c.x = -cw / w;
      lctx.drawImage(cloud, c.x * w, c.y * h, cw, 140 * c.s);
    }

    // birds: a flock crosses now and then; clicking or tapping the sky sends up another
    if (farm > 0.9 && t > nextFlock) {
      const dir = Math.random() < 0.7 ? 1 : -1;
      flock(dir > 0 ? -20 : w + 20, rand(...skyBand()), dir);
      nextFlock = t + rand(9, 15);
    }
    lctx.globalAlpha = farm * 0.75;
    lctx.strokeStyle = "#263a4d";
    lctx.lineWidth = 1.6;
    lctx.lineCap = "round";
    birds = birds.filter((b) => b.x > -260 && b.x < w + 260);
    for (const b of birds) {
      b.x += b.v * dt;
      b.y += Math.sin(t * 1.3 + b.p) * 6 * dt;
      const flap = Math.sin(t * 9 + b.p) * b.s * 0.7;
      lctx.beginPath();
      lctx.moveTo(b.x - b.s, b.y - flap);
      lctx.quadraticCurveTo(b.x - b.s * 0.4, b.y - flap * 0.4 - 2, b.x, b.y);
      lctx.quadraticCurveTo(b.x + b.s * 0.4, b.y - flap * 0.4 - 2, b.x + b.s, b.y - flap);
      lctx.stroke();
    }

    // exhaust puffs from the idling tractor
    if (t > nextPuff) {
      const [x, y] = at(254, 454);
      puffs.push({ x, y, age: 0, life: rand(1.8, 2.6), drift: rand(8, 26) });
      nextPuff = t + rand(0.2, 0.45);
    }
    puffs = puffs.filter((p) => (p.age += dt) < p.life);
    for (const p of puffs) {
      const u = p.age / p.life;
      p.x += p.drift * u * dt;
      p.y -= (34 - 18 * u) * k * dt;
      lctx.globalAlpha = 0.22 * (1 - u) * Math.min(1, u * 6);
      lctx.fillStyle = "#6d7275";
      lctx.beginPath(); lctx.arc(p.x, p.y, (5 + 22 * u) * k, 0, 7); lctx.fill();
    }

    // amber beacon on the cab
    {
      const [x, y] = at(435, 440), pulse = Math.pow(Math.max(0, Math.sin(t * 4)), 3);
      const g = lctx.createRadialGradient(x, y, 0, x, y, 30 * k);
      g.addColorStop(0, "rgba(255,190,30,.95)");
      g.addColorStop(1, "rgba(255,170,0,0)");
      lctx.globalAlpha = pulse;
      lctx.fillStyle = g;
      lctx.beginPath(); lctx.arc(x, y, 30 * k, 0, 7); lctx.fill();
    }

    // golden pollen, gently pushed away by the cursor
    lctx.fillStyle = "#e9b422";
    for (const m of motes) {
      m.y -= m.v * dt;
      if (m.y < 0.25) { m.y = 1; m.x = Math.random(); }
      let x = m.x * w + Math.sin(t * 0.8 + m.p) * 14, y = m.y * h;
      const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
      if (d < 110 && d > 0) { x += (dx / d) * (110 - d) * 0.45; y += (dy / d) * (110 - d) * 0.45; }
      lctx.globalAlpha = farm * (0.35 + 0.35 * Math.sin(t * 2 + m.p));
      lctx.beginPath(); lctx.arc(x, y, m.s, 0, 7); lctx.fill();
    }

    // grass along the bottom edge, swaying in the wind
    lctx.globalAlpha = 1;
    for (const b of grass) {
      const d = b.x - mouse.x;
      const push = Math.abs(d) < 90 && mouse.y > h - 120 ? Math.sign(d) * (90 - Math.abs(d)) * 0.28 : 0;
      const sway = Math.sin(t * 1.6 - b.x * 0.012) * 6 + Math.sin(t * 3.1 + b.x * 0.05) * 1.5;
      const height = b.h * farm;
      if (height < 1) continue;
      lctx.fillStyle = b.c;
      lctx.beginPath();
      lctx.moveTo(b.x - b.w / 2, h);
      lctx.quadraticCurveTo(b.x, h - height * 0.6, b.x + b.lean + sway + push, h - height);
      lctx.quadraticCurveTo(b.x + b.w * 0.4, h - height * 0.5, b.x + b.w / 2, h);
      lctx.fill();
    }
  }

  if (!reduceMotion) {
    stage.addEventListener("pointermove", (e) => {
      const b = stage.getBoundingClientRect();
      mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top;
    });
    stage.addEventListener("pointerleave", () => { mouse.x = mouse.y = -1e4; });
    stage.addEventListener("click", (e) => {
      if (e.target.closest("a") || scene.pos < SKY_TO) return;
      const b = stage.getBoundingClientRect(), y = e.clientY - b.top, [top, bottom] = skyBand();
      if (y > bottom + 30) return;                // only the sky sends up birds
      flock(e.clientX - b.left, Math.min(bottom, Math.max(top, y)), e.clientX < b.width / 2 ? 1 : -1);
    });
    new IntersectionObserver(([entry]) => { stageVisible = entry.isIntersecting; }).observe(stage);
    requestAnimationFrame(animate);
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    life.width = canvas.width;
    life.height = canvas.height;
    seedGrass();
    portraitRect = null;
    if (canvas.width / canvas.height < 1) layoutPortrait(canvas.width, canvas.height);
    else stage.style.removeProperty("--cap-top");
    drawnPos = -1;
    render();
  }

  window.addEventListener("scroll", () => {
    if (introPos !== null && progress() > 0) introPos = null;  // scrolling takes over
    requestRender();
  }, { passive: true });
  window.addEventListener("resize", resize);
    if (progress() > 0) introPos = null;   // opened part-way down: skip the intro
  resize();
})();
