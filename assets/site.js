// Page behaviour outside the hero animation: WhatsApp links, booking planner, menu and scroll effects.
(() => {
  const WA_NUMBER = "254712700283";   // 0712 700 283
  const link = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  const booking = ({ item = "", name = "", place = "", acres = "", date = "" } = {}) => [
    item ? `Hello TingA, I would like to book: ${item}.` : "Hello TingA, I would like to book farm equipment.",
    "",
    ...(item ? [] : ["Equipment needed: "]),
    `Name: ${name}`,
    `Location (county / town): ${place}`,
    `Farm size (acres): ${acres}`,
    `Preferred date: ${date}`,
  ].join("\n");

  // "Book now" links open WhatsApp with a message ready to fill in.
  document.querySelectorAll("[data-wa], [data-wa-text]").forEach((a) => {
    a.href = "waText" in a.dataset ? link(a.dataset.waText) : link(booking({ item: a.dataset.wa }));
    if (a.dataset.wa) a.setAttribute("aria-label", "Book " + a.dataset.wa + " on WhatsApp");
    a.target = "_blank";
    a.rel = "noopener";
  });

  // Booking planner: the message is written as the form is filled in.
  const form = document.getElementById("planner");
  const preview = document.getElementById("preview");
  const send = document.getElementById("send");
  const today = new Date();
  form.date.min = new Date(today - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  function compose() {
    const date = form.date.value
      ? new Date(`${form.date.value}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
      : "";
    const message = booking({
      item: [...form.querySelectorAll("[name=item]:checked")].map((i) => i.value).join(", "),
      name: form.who.value.trim(),
      place: form.place.value.trim(),
      acres: form.acres.value,
      date,
    });
    preview.textContent = message;
    send.href = link(message);
  }
  form.addEventListener("input", compose);
  form.addEventListener("change", () => {
    compose();
    preview.classList.remove("pop");
    void preview.offsetWidth;          // restart the animation
    preview.classList.add("pop");
  });
  compose();

  document.getElementById("year").textContent = today.getFullYear();

  // Sales are separate from requests to hire equipment.
  const dialog = document.getElementById("enquiry");
  const trade = document.getElementById("trade");
  const filters = [...document.querySelectorAll(".filters button")];
  const cards = document.getElementById("machines");
  const note = document.getElementById("sales-note");
  const inventory = window.TINGA_MACHINES || [];
  const categories = [
    { model: "Tractor", photo: "assets/images/tractors.webp", hint: "Tell us the horsepower, drive type and attachments you need." },
    { model: "Combine harvester", photo: "assets/images/harvest.webp", hint: "Ask about headers and capacity for your crop and acreage." },
    { model: "Planter", photo: "assets/images/planting.webp", hint: "Compare row counts and spacing for your crop and tractor." },
  ];
  let filter = "", selling = false, selected = null;

  function enquire(sell, machine) {
    trade.reset();
    selling = sell;
    selected = machine;
    const listing = !!machine?.condition;
    document.getElementById("request-title").textContent = sell ? "Sell a machine" : "Buy a machine";
    document.getElementById("more-label").textContent = sell ? "Machine details" : "What do you need?";
    trade.model.value = machine?.model || "";
    trade.model.readOnly = listing;
    trade.condition.lastElementChild.disabled = sell;
    trade.condition.value = sell ? "Used" : machine?.condition || filter || "New or used";
    trade.condition.disabled = listing;
    trade.details.placeholder = sell ? "Year, hours, condition and asking price" : "Size, features or budget";
    dialog.showModal();
  }
  for (const id of ["offer", "hero-offer"]) {
    document.getElementById(id).addEventListener("click", () => enquire(true));
  }
  document.getElementById("request").addEventListener("click", () => enquire(false));
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  trade.addEventListener("submit", event => {
    event.preventDefault();
    const lines = [
      selling ? "Hello TingA, I would like to sell a machine." : "Hello TingA, I am interested in buying a machine.",
      "Machine: " + trade.model.value.trim(),
      "Condition: " + trade.condition.value,
      selected?.condition && selected.location && "Listed in: " + selected.location,
      selected?.price && "Listed price: " + selected.price,
      selected?.details && "Listing details: " + selected.details,
      trade.place.value.trim() && "My location: " + trade.place.value.trim(),
      trade.details.value.trim(),
      selling ? "Can we discuss resale?" : "Please confirm price and availability.",
    ];
    window.open(link(lines.filter(Boolean).join("\n")), "_blank", "noopener");
  });

  function renderMachines() {
    const matches = inventory.filter(m => !filter || m.condition === filter);
    cards.replaceChildren();
    note.textContent = matches.length
      ? matches.length + (matches.length === 1 ? " listing" : " listings")
      : (filter ? "No " + filter.toLowerCase() + " listings yet. " : "") +
        "Request current options by category. Photos are illustrative.";
    for (const m of matches.length ? matches : categories) {
      const card = document.getElementById("machine").content.cloneNode(true);
      const tag = m.condition || filter || "New or used";
      card.querySelector("img").src = m.photo;
      card.querySelector(".shot span").textContent = tag;
      card.querySelector("h3").textContent = m.condition ? m.model : m.model + "s";
      card.querySelector("p").textContent = m.condition
        ? [m.location, m.details].filter(Boolean).join("\n")
        : m.hint;
      card.querySelector(".price").textContent = m.condition ? m.price || "Price on request" : "";
      const button = card.querySelector("button");
      button.setAttribute("aria-label", "Enquire about " + tag.toLowerCase() + " " + m.model);
      button.addEventListener("click", () => enquire(false, m));
      cards.append(card);
    }
  }
  filters.forEach((button, index) => button.addEventListener("click", () => {
    filter = index ? button.textContent : "";
    filters.forEach(el => el.setAttribute("aria-pressed", el === button));
    renderMachines();
  }));
  renderMachines();

  // Little tractors
  const tractor = document.getElementById("tractor");
  document.querySelectorAll("[data-tractor]").forEach((el) => el.append(tractor.content.cloneNode(true)));

  // Mobile menu
  const nav = document.querySelector(".nav");
  const menuButton = nav.querySelector(".menu-btn");
  const setMenu = (open) => {
    nav.classList.toggle("menu-open", open);
    menuButton.setAttribute("aria-expanded", open);
  };
  menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("menu-open")));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  document.addEventListener("click", e => {
    if (!nav.contains(e.target)) setMenu(false);
  });
  nav.addEventListener("focusout", e => {
    if (e.relatedTarget && !nav.contains(e.relatedTarget)) setMenu(false);
  });

  // Scroll: progress bar, current section, and the tractor driving through the booking steps
  const bar = nav.querySelector(".progress");
  const links = [...nav.querySelectorAll('.nav-links a[href^="#"]')];
  const track = document.querySelector(".track");
  const steps = [...document.querySelectorAll(".steps .card")];
  const floating = document.querySelector(".wa-float");
  const scrolly = document.getElementById("scrolly");
  const contact = document.getElementById("contact");
  function onScroll() {
    // keep the floating button out of the way where the page already offers WhatsApp
    const c = contact.getBoundingClientRect();
    const overHero = scrolly.getBoundingClientRect().bottom > innerHeight * 0.75;
    nav.classList.toggle("solid", scrollY > 20);
    floating.classList.toggle("away", overHero || c.top < innerHeight * 0.9);
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    for (const a of links) {
      const r = document.querySelector(a.hash).getBoundingClientRect();
      a.classList.toggle("current", r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.4);
    }
    const drive = Math.min(1, Math.max(0, (innerHeight * 0.85 - track.getBoundingClientRect().top) / (innerHeight * 0.6)));
    track.parentElement.style.setProperty("--drive", drive);
    track.style.setProperty("--turn", `${drive * (track.clientWidth / 108) * 300}deg`);
    steps.forEach((s, i) => s.classList.toggle("lit", drive > 0.02 + i * 0.4));
  }
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  if (!("IntersectionObserver" in window)) {
    document.documentElement.classList.remove("js");
    return;
  }

  // Reveal blocks as they come into view, staggered within a row
  const revealer = new IntersectionObserver((entries) => {
    let n = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.style.setProperty("--delay", `${Math.min(n++, 4) * 0.06}s`);
      e.target.classList.add("in");
      revealer.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll("section.content:not(#sales) > :not(.grid, .split, .track), .grid:not(#machines) > *, .split > div:first-child, .stat")
    .forEach((el) => { el.classList.add("reveal"); revealer.observe(el); });

  // Numbers count up the first time they are seen
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const counter = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      counter.unobserve(target);
      const final = target.textContent;
      const value = Number(final.replace(/\D/g, ""));
      let start = null;
      const tick = (now) => {
        start ??= now;
        const t = Math.min(1, (now - start) / 1600);
        target.textContent = t < 1 ? Math.round(value * (1 - (1 - t) ** 3)).toLocaleString("en-US") : final;
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll("[data-count]").forEach((el) => counter.observe(el));
})();
