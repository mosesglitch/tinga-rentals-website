(() => {
  const stage = document.querySelector(".stage");
  const pictures = [...stage.querySelectorAll(".photos img")];
  const captions = [...stage.querySelectorAll(".caption")];
  const number = document.getElementById("scene-number");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0;
  function change(direction) {
    current = (current + direction + captions.length) % captions.length;
    captions.forEach((caption, i) => {
      caption.inert = current !== i;
      caption.classList.toggle("active", current === i);
      pictures[i].classList.toggle("active", current === i);
    });
    number.textContent = "0" + (current + 1);
    stage.style.setProperty("--step", current);
  }
  document.getElementById("prev").addEventListener("click", () => change(-1));
  document.getElementById("next").addEventListener("click", () => change(1));
  stage.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      change(e.key === "ArrowLeft" ? -1 : 1);
      document.getElementById(e.key === "ArrowLeft" ? "prev" : "next").focus({preventScroll:true});
    }
  });
  let start;
  stage.addEventListener("touchstart", e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  stage.addEventListener("touchend", e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 2)) change(dx > 0 ? -1 : 1);
    start = null;
  });

  // Sunlit dust above the field. Stop drawing when off screen.
  const life = document.getElementById("life");
  const ctx = life.getContext("2d");
  const motes = Array.from({length: 76}, () => ({
    x: Math.random(), y: Math.random(), speed: Math.random() * 0.04 + 0.012,
    radius: Math.random() * 1.6 + 0.6
  }));
  let visible = false, animation, last = 0;
  const rand = (a, b) => a + Math.random() * (b - a);
  let birds = [], nextFlock = 2;
  function flock(x, y, dir) {
    const small = life.width < life.height;       // phones: fewer, smaller birds in a tighter group
    const k = small ? 0.6 : 1, speed = rand(55, 85) * k * dir;
    for (let i = 0; i < (small ? 3 : 5); i++) {
      birds.push({ x: x - dir * (i * 24 + rand(-6, 6)) * k, y: y + (i % 2 ? 1 : -1) * i * 3 * k + rand(-2, 2),
                   v: speed, p: rand(0, 7), s: rand(3.5, 6) * k });
    }
  }

  function sky(t, dt) {
    const w = life.width;
    const y = pictures[0].parentElement.offsetTop;
    if (t > nextFlock) {
      flock(w + 12, y + pictures[0].clientHeight * rand(.16, .21), -1);
      nextFlock = t + rand(17, 25);
    }
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = "#25231a";
    ctx.lineWidth = 1.3;
    ctx.lineCap = "round";
    birds = birds.filter((b) => b.x > -260 && b.x < w + 260);
    for (const b of birds) {
      b.x += b.v * dt;
      b.y += Math.sin(t * 1.3 + b.p) * 6 * dt;
      const flap = Math.sin(t * 9 + b.p) * b.s * 0.7;
      ctx.beginPath();
      ctx.moveTo(b.x - b.s, b.y - flap);
      ctx.quadraticCurveTo(b.x - b.s * 0.4, b.y - flap * 0.4 - 2, b.x, b.y);
      ctx.quadraticCurveTo(b.x + b.s * 0.4, b.y - flap * 0.4 - 2, b.x + b.s, b.y - flap);
      ctx.stroke();
    }
  }

  stage.addEventListener("click", e => {
    if (current === 2 || motion.matches || e.target !== stage || birds.length > 15) return;
    const y = e.clientY - stage.getBoundingClientRect().top;
    const horizon = pictures[0].parentElement.offsetTop + pictures[0].clientHeight * .36;
    if (y < horizon) flock(e.clientX, y, e.clientX < life.width / 2 ? 1 : -1);
  });

  // Draw in field.webp coordinates so the exhaust and beacon track the tractor.
  const tractor = document.getElementById("tractor-fx").getContext("2d");
  const plume = Array.from({ length: 32 }, (_, i) => ({
    phase: i / 32, spread: rand(-1, 1), size: rand(.75, 1.35)
  }));

  function glow(x, y, radius, color, alpha) {
    const g = tractor.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, color + "00");
    tractor.fillStyle = g;
    tractor.globalAlpha = alpha;
    tractor.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function tractorEffects(t) {
    tractor.clearRect(680, 0, 710, 255);
    // Exhaust leaves the angled pipe, rises and disperses in the breeze.
    for (const puff of plume) {
      const age = (t / 2.6 + puff.phase) % 1;
      const drift = 22 * Math.sin(4 * age - 2 * t) + 28 * puff.spread;
      const x = 962 - 112 * age + age * drift;
      const y = 220 - 160 * age + 7 * age * Math.sin(8 * age + t * 3);
      const radius = (8 + 44 * age) * puff.size;
      const density = .21 * (1 - age) ** 1.65 * Math.min(1, age * 28);
      glow(x, y, radius, "#383c3e", density);
      glow(x + radius * .4, y - radius * .5, radius * .85, "#e1d9cb", density * .52);
    }

    // A bright core sweeps across the amber dome once per rotation.
    const angle = 4 * t;
    const pulse = Math.max(0, Math.cos(angle)) ** 4;
    tractor.save();
    tractor.globalCompositeOperation = "lighter";
    tractor.translate(1281, 155);
    glow(0, 0, 52, "#ff8500", .08 + .58 * pulse);
    glow(6 * Math.sin(angle), 0, 13, "#ffd650", .15 + .85 * pulse);
    tractor.scale(1, .09);
    glow(0, 0, 73, "#ffae37", .4 * pulse);
    tractor.restore();
  }

  function float(ms) {
    animation = requestAnimationFrame(float);
    if (ms - last < 30) return;
    const dt = Math.min(.06, (ms - last) / 1000);
    last = ms;
    const t = ms * .001;
    ctx.clearRect(0,0,life.width,life.height);
    if (current === 0) tractorEffects(t);
    if (current !== 2) sky(t, dt);
    ctx.fillStyle = "#ffe395";
    for (const m of motes) {
      const y = (m.y + t * m.speed) % 1;
      const x = (m.x + t * .015) % 1;
      ctx.globalAlpha = Math.sin(y * Math.PI) * (.28 + .19 * Math.sin(t * 2 + m.y * 32));
      ctx.beginPath();
      ctx.arc(life.width * (.28 + .74*x) + 12 * Math.sin(t + m.x*5), life.height * (1 - y*.72), m.radius, 0, Math.PI*2);
      ctx.fill();
    }
  }
  function update() {
    cancelAnimationFrame(animation);
    if (visible && !motion.matches) animation = requestAnimationFrame(float);
  }
  new ResizeObserver(() => {
    life.width = life.clientWidth;
    life.height = life.clientHeight;
  }).observe(life);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(stage);
  motion.addEventListener("change", update);

  // The original tractor sequence reveals the farm as About scrolls into view.
  const canvas = document.getElementById("frames");
  const farm = canvas.getContext("2d");
  const frames = [];
  let drawn = -1, ticking = false;
  function render() {
    ticking = false;
    const box = canvas.getBoundingClientRect();
    const progress = Math.min(1, Math.max(0, (innerHeight - box.top) / Math.min(innerHeight * .8, box.height * 1.2)));
    const index = motion.matches ? 40 : Math.round(progress * 40);
    if (drawn === index) return;
    const image = frames[index];
    if (!image?.naturalWidth) return;
    farm.drawImage(image, 0, image.naturalHeight - canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    drawn = index;
  }
  function requestRender() {
    if (!ticking) { ticking = true; requestAnimationFrame(render); }
  }
  const lazy = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    lazy.disconnect();
    for (let i = 40; i >= 0; i--) {
      const img = frames[i] = new Image();
      img.onload = requestRender;
      img.src = "frames/frame_" + String(i + 1).padStart(4, "0") + ".webp";
    }
    addEventListener("scroll", requestRender, {passive:true});
    addEventListener("resize", requestRender);
    motion.addEventListener("change", requestRender);
  }, {rootMargin:"500px"});
  lazy.observe(canvas);
})();
