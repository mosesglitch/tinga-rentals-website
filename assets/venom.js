// "Symbiote" pull on the Book now button in the nav. As the mouse nears, black tendrils grow out of
// the button, latch on to the pointer and drag it in. Mouse only; off for touch and reduced motion.
(() => {
  const button = document.querySelector(".nav a.cta");
  if (!button || !matchMedia("(hover: hover) and (pointer: fine)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const REACH = 170;          // px from the button's edge at which the material wakes
  const PULL = 0.88;          // 0..1: how far the drawn pointer is dragged when right beside the button
  const W = 640, H = 380;     // drawing area around the button

  const layer = (name) => {
    const c = document.createElement("canvas");
    c.className = name;
    c.setAttribute("aria-hidden", "true");
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = W * dpr; c.height = H * dpr;
    c.getContext("2d").scale(dpr, dpr);
    document.body.append(c);
    return c;
  };
  const goo = layer("venom-goo");       // the black material, melted together by the #goo filter
  const top = layer("venom-top");       // wet highlights and the captured pointer, kept crisp
  const g = goo.getContext("2d"), s = top.getContext("2d");

  const strands = Array.from({ length: 6 }, (_, i) => ({
    spread: (i - 2.5) * 0.52 + (Math.random() - 0.5) * 0.2,   // where on the rim it starts
    phase: Math.random() * 7,
    speed: 2 + Math.random() * 3,
    bend: (i - 2.5) * -11 + (Math.random() - 0.5) * 8,     // bow outwards, away from each other
    grip: (i / 6) * Math.PI * 2,                              // where its tip holds the pointer
    delay: Math.random() * 0.25,
    thick: i === 2 || i === 3 ? 6 + Math.random() * 2 : 3.6 + Math.random() * 1.6,
  }));

  let real = null, drawn = null, vel = { x: 0, y: 0 };
  let grow = 0, near = 0, running = false, gripping = false, box, origin;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // nearest point on the button, and how far away (x, y) is from it
  function closest(x, y) {
    const px = clamp(x, box.left, box.right), py = clamp(y, box.top, box.bottom);
    return { x: px, y: py, d: Math.hypot(x - px, y - py) };
  }

  // a point on the pill-shaped rim in direction `angle` from the centre
  function rim(angle) {
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    const r = box.height / 2, half = box.width / 2 - r;
    const c = Math.cos(angle), n = Math.sin(angle);
    return { x: cx + Math.sign(c) * Math.min(1, Math.abs(c) * 1.6) * half + c * r, y: cy + n * r };
  }

  function dot(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, 7); ctx.fill(); }

  function strand(st, t, pointer) {
    const target = { x: pointer.x + 4 + Math.cos(st.grip) * 10, y: pointer.y + 7 + Math.sin(st.grip) * 10 };
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    const a = rim(Math.atan2(target.y - cy, target.x - cx) + st.spread);
    const reach = clamp((grow - st.delay) / (1 - st.delay), 0, 1);
    if (reach <= 0) return null;
    const dx = target.x - a.x, dy = target.y - a.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const bend = st.bend * (1 - near * 0.6) + Math.sin(t * st.speed + st.phase) * 9;
    const mx = a.x + dx * 0.5 + nx * bend, my = a.y + dy * 0.5 + ny * bend;
    const points = [];
    const steps = Math.max(8, Math.round((len * reach) / 3));
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * reach, v = 1 - u;
      const wave = Math.sin(u * 11 - t * 7 + st.phase) * 3.5 * Math.sin(u * Math.PI);
      const x = v * v * a.x + 2 * v * u * mx + u * u * target.x + nx * wave;
      const y = v * v * a.y + 2 * v * u * my + u * u * target.y + ny * wave;
      const waist = 1 - Math.sin((i / steps) * Math.PI) * 0.6;        // thick roots, thin stretched middle
      const r = Math.max(1.7, st.thick * waist * (0.45 + 0.55 * grow) * (1 - u * 0.3));
      points.push({ x, y, r });
    }
    return points;
  }

  function frame(ms) {
    const t = ms / 1000;
    box = button.getBoundingClientRect();
    origin = { x: box.left + box.width / 2 - W / 2, y: Math.max(0, box.top + box.height / 2 - H / 3) };

    const hit = real && closest(real.x, real.y);
    const wanted = hit && !real.busy ? clamp(1 - hit.d / REACH, 0, 1) : 0;
    near += (wanted - near) * 0.18;
    grow += ((wanted > 0 ? Math.min(1, 0.25 + wanted * 1.5) : 0) - grow) * (wanted > 0 ? 0.11 : 0.2);

    // the drawn pointer is on a spring between the real one and the button
    let goal = real;
    if (hit && !real.busy && hit.d > 0) {
      const k = PULL * Math.pow(wanted, 0.8);
      goal = { x: real.x + (hit.x - real.x) * k, y: real.y + (hit.y - real.y) * k };
    }
    if (goal) {
      drawn ??= { x: real.x, y: real.y };
      vel.x = (vel.x + (goal.x - drawn.x) * 0.22) * 0.62;
      vel.y = (vel.y + (goal.y - drawn.y) * 0.22) * 0.62;
      drawn.x += vel.x; drawn.y += vel.y;
    }

    gripping = wanted > 0.04;
    document.documentElement.classList.toggle("venom-grip", gripping);
    button.classList.toggle("possessed", grow > 0.35);

    for (const c of [goo, top]) { c.style.left = `${origin.x}px`; c.style.top = `${origin.y}px`; }
    g.clearRect(0, 0, W, H);
    s.clearRect(0, 0, W, H);
    g.save(); s.save();
    g.translate(-origin.x, -origin.y); s.translate(-origin.x, -origin.y);

    if (grow > 0.02 && drawn) {
      g.fillStyle = "#07080b";

      // material welling up around the rim of the button
      for (let i = 0; i < 26; i++) {
        const p = rim((i / 26) * Math.PI * 2);
        dot(g, p.x, p.y, (3 + 2.6 * Math.sin(t * 3 + i * 1.7) + 2 * near) * grow);
      }

      const lines = strands.map((st) => strand(st, t, drawn)).filter(Boolean);
      for (const pts of lines) {
        for (const p of pts) dot(g, p.x, p.y, p.r);
        const tip = pts[pts.length - 1];
        dot(g, tip.x, tip.y, 3.2 + near);
        const bead = pts[Math.floor(((t * 0.9 + pts.length * 0.13) % 1) * (pts.length - 1))];
        dot(g, bead.x, bead.y, bead.r + 1.8);                        // a lump travelling down the strand
      }
      // sticky webbing between neighbouring strands
      g.strokeStyle = "#07080b";
      g.lineWidth = 2.6 * grow;
      for (let i = 2; i < lines.length; i += 2) {
        const a = lines[i - 1][Math.floor(lines[i - 1].length * 0.3)], b = lines[i][Math.floor(lines[i].length * 0.45)];
        g.beginPath(); g.moveTo(a.x, a.y);
        g.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 9 + Math.sin(t * 4 + i) * 4, b.x, b.y);
        g.stroke();
      }
      // wrapped around the captured pointer
      if (gripping) for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + t * 1.6;
        dot(g, drawn.x + 4 + Math.cos(a) * 8, drawn.y + 7 + Math.sin(a) * 8, (2.6 + Math.sin(t * 5 + i)) * grow);
      }

      // keep the button's face (and its label) clear
      g.globalCompositeOperation = "destination-out";
      g.beginPath(); g.roundRect(box.left + 5, box.top + 5, box.width - 10, box.height - 10, box.height / 2); g.fill();
      g.globalCompositeOperation = "source-over";

      // wet highlights
      s.strokeStyle = "rgba(185,205,255,.55)";
      s.lineWidth = 1.1;
      s.lineCap = "round";
      for (const pts of lines) {
        s.beginPath();
        pts.slice(2, Math.floor(pts.length * 0.8)).forEach((p, i) => {
          const x = p.x - p.r * 0.35, y = p.y - p.r * 0.35;
          if (x > box.left - 4 && x < box.right + 4 && y > box.top - 4 && y < box.bottom + 4) return s.moveTo(x, y);
          i ? s.lineTo(x, y) : s.moveTo(x, y);
        });
        s.stroke();
      }
    }

    if (gripping && drawn) {          // stand-in pointer, since the real one is hidden
      s.translate(drawn.x, drawn.y);
      s.beginPath();
      [[0, 0], [0, 19], [4.6, 14.8], [7.8, 21.6], [11.2, 20], [8, 13.4], [14, 13.2]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
      s.closePath();
      s.fillStyle = "#fff"; s.strokeStyle = "#07080b"; s.lineWidth = 1.5; s.lineJoin = "round";
      s.fill(); s.stroke();
    }
    g.restore(); s.restore();

    if (wanted > 0 || grow > 0.02) requestAnimationFrame(frame);
    else { running = false; drawn = null; vel = { x: 0, y: 0 }; g.clearRect(0, 0, W, H); s.clearRect(0, 0, W, H); button.classList.remove("possessed"); }
  }

  const wake = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  function release() {
    if (real) real.busy = true;
    gripping = false;
    document.documentElement.classList.remove("venom-grip");
  }

  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    // never drag the pointer off another link or control
    const other = e.target.closest?.("a, button, input, label, summary, select, textarea");
    real = { x: e.clientX, y: e.clientY, busy: !!other && other !== button };
    box = button.getBoundingClientRect();
    if (closest(real.x, real.y).d < REACH) wake();
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", release);
  addEventListener("blur", release);

  // A click while the pointer is visibly stuck to the button counts as a click on the button.
  addEventListener("click", (e) => {
    if (!gripping || !drawn || e.button !== 0 || !e.isTrusted || button.contains(e.target) || real?.busy) return;
    if (closest(drawn.x, drawn.y).d > 6) return;
    e.preventDefault();
    e.stopPropagation();
    button.click();
  }, true);
})();
