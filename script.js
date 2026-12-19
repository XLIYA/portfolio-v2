const menu = document.querySelector("#mobileMenuButton");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.querySelector("span").textContent = open ? "Close" : "Menu";
}
menu.onclick = () => setMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tehran",
  hour: "2-digit",
  minute: "2-digit",
});
function tick() {
  document.querySelector("time").textContent = clock.format(new Date());
}
tick();
setInterval(tick, 15000);

const reveal = new IntersectionObserver((entries) => {
  for (const entry of entries)
    if (entry.isIntersecting) {
      entry.target.classList.add("enter");
      reveal.unobserve(entry.target);
    }
});
document
  .querySelectorAll(
    "#about .ridge,.row,#about dl,#contact,section:not(.hero) h2",
  )
  .forEach((el) => reveal.observe(el));

const canvas = document.querySelector(".art canvas");
const portrait = document.querySelector("figure");
const ctx = canvas.getContext("2d");
const shape = document.querySelector("#shape");
const motion = document.querySelector("#motion");
document.querySelector(".controls").hidden = false;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const { sin, cos, PI } = Math;
const tau = PI * 2;
// Sample each surface in the same order so each dot has a destination during morphs.
const modest =
  matchMedia("(max-width: 850px)").matches ||
  navigator.connection?.saveData ||
  navigator.hardwareConcurrency <= 4;
const rings = modest ? 156 : 246;
const segments = modest ? 24 : 36;
const surfaces = [[], [], []];
for (let i = 0; i < rings; i++) {
  const u = (tau * i) / rings;
  for (let j = 0; j < segments; j++) {
    const v = (tau * j) / segments;
    const r = 1.65 + 0.72 * cos(3 * u) + 0.49 * cos(v);
    surfaces[0].push([
      r * cos(2 * u),
      r * sin(2 * u),
      0.92 * sin(3 * u) + 0.49 * sin(v),
    ]);
    const lat = ((j + 0.5) * PI) / segments;
    const radius = 2 + 0.23 * sin(6 * u + lat * 8) * sin(lat);
    surfaces[1].push([
      radius * sin(lat) * cos(u),
      radius * sin(lat) * sin(u),
      radius * cos(lat),
    ]);
    surfaces[2].push([
      2.35 * cos(u),
      1.3 * sin(2 * u) + 0.56 * cos(v),
      1.12 * sin(u) + 0.56 * sin(v),
    ]);
  }
}
let morphFrames = 0;
const current = surfaces[0].map((point) => point.slice());
let mode = 0,
  angle = 0.35,
  tilt = 0.3,
  target = 0.3,
  yaw = 0,
  pointer = 0;
let visible = true,
  paused = reduced.matches,
  frame,
  last = 0;
function draw(now) {
  if (!visible) return;
  if (visible && !paused && now - last < (modest ? 32 : 20)) {
    frame = requestAnimationFrame(draw);
    return;
  }
  const dt = Math.min(50, now - last);
  last = now;
  const w = canvas.width,
    h = canvas.height;
  const scale = Math.min(w, h) * 0.17;
  if (!paused) angle += dt * 0.00028;
  tilt += (target - tilt) * 0.07;
  yaw += (pointer - yaw) * 0.07;
  const a = angle + yaw,
    b = tilt + 0.24 * sin(angle * 2);
  const ca = cos(a),
    sa = sin(a),
    cb = cos(b),
    sb = sin(b);
  if (!paused)
    portrait.style.setProperty("--tilt", (yaw * 5).toFixed(2) + "deg");
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < current.length; i++) {
    const p = current[i],
      end = surfaces[mode][i];
    if (morphFrames)
      for (let k = 0; k < 3; k++) p[k] += (end[k] - p[k]) * (paused ? 1 : 0.08);
    const [x, y, z] = p;
    const X = x * ca - y * sa,
      Y = x * sa + y * ca;
    const depth = (Y * sb + z * cb + 3) / 6;
    const size = scale * (0.007 + 0.013 * depth) * (modest ? 1.4 : 1);
    ctx.globalAlpha = 0.3 + 0.69 * depth ** 2;
    ctx.fillStyle =
      depth > 0.61 ? "#ffaf92" : depth > 0.44 ? "#ff3949" : "#cf143f";
    ctx.fillRect(
      w / 2 + scale * X,
      h * 0.47 + scale * (Y * cb - z * sb),
      size,
      size,
    );
  }
  if (morphFrames) morphFrames--;
  if (!paused) frame = requestAnimationFrame(draw);
}
function refresh() {
  cancelAnimationFrame(frame);
  document.body.classList.toggle("paused", paused);
  motion.dataset.paused = String(paused);
  motion.setAttribute(
    "aria-label",
    paused ? "Play animation" : "Pause animation",
  );
  last = 0;
  draw(performance.now());
}
new ResizeObserver(() => {
  const dpr = Math.min(devicePixelRatio, modest ? 1.25 : 1.75);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  refresh();
}).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  refresh();
}).observe(canvas);
canvas.onpointermove = (e) => {
  pointer = e.offsetX / canvas.clientWidth - 0.5;
  target = e.offsetY / canvas.clientHeight - 0.2;
};
canvas.onpointerleave = () => {
  pointer = 0;
  target = 0.3;
};
shape.onclick = () => {
  morphFrames = paused ? 1 : 65;
  mode = (mode + 1) % 3;
  shape.querySelector("span").textContent = [
    "01 / 03　 Orbital knot",
    "02 / 03　 Ripple sphere",
    "03 / 03　 Infinity",
  ][mode];
  refresh();
};
motion.onclick = () => {
  paused = !paused;
  refresh();
};
reduced.onchange = () => {
  paused = reduced.matches;
  refresh();
};
refresh();

// Keep one copy of each illustration. A wide viewport uses a shared stage;
// smaller screens and reduced motion keep the original reading order.
const collection = document.querySelector(".collection");
const stage = collection.querySelector(".stage");
const cards = [...collection.querySelectorAll("article")];
const covers = cards.map((card) => card.querySelector(".cover"));
const wide = matchMedia("(min-width:851px) and (min-height:580px)");
const fine = matchMedia("(hover:hover) and (pointer:fine)");
const halo = document.querySelector(".halo");
const progress = document.querySelector(".progress");
const links = [
  ...document.querySelectorAll("#primaryNavLinks a,nav a[href='#contact']"),
];
const sections = links.map((link) => document.querySelector(link.hash));
let cinema = false,
  active = -1,
  scrollFrame = 0;

function layoutWork() {
  cinema = wide.matches && !reduced.matches;
  collection.classList.toggle("cinema", cinema);
  covers.forEach((cover, i) => {
    if (cinema) stage.append(cover);
    else cards[i].prepend(cover);
    cover.removeAttribute("tabindex");
    cover.inert = false;
    cover.classList.remove("active");
    cover.style.removeProperty("--travel");
    cards[i].classList.remove("current");
  });
  active = -1;
  queueScroll();
}
function selectWork(index) {
  if (active === index) return;
  stage.classList.toggle("reverse", index < active);
  active = index;
  covers.forEach((cover, i) => {
    cover.classList.toggle("active", i === index);
    cards[i].classList.toggle("current", i === index);
    cover.inert = i !== index;
  });
  stage.dataset.caption =
    String(index + 1).padStart(2, "0") +
    " / " +
    cards[index].querySelector("h3").textContent;
}
function updateScroll() {
  scrollFrame = 0;
  const center = innerHeight * 0.54;
  const max = document.documentElement.scrollHeight - innerHeight;
  const currentSection =
    sections.filter(
      (section) => section.getBoundingClientRect().top <= innerHeight * 0.36,
    ).length - 1;
  const bounds = cards.map((card) => card.getBoundingClientRect());
  progress.style.transform =
    "scaleX(" + Math.max(0, Math.min(1, scrollY / Math.max(1, max))) + ")";
  links.forEach((link, i) => {
    if (i !== (max - scrollY < 12 ? links.length - 1 : currentSection))
      link.removeAttribute("aria-current");
    else if (!link.hasAttribute("aria-current"))
      link.setAttribute("aria-current", "location");
  });
  if (cinema)
    selectWork(
      Math.max(0, bounds.filter((box) => box.top < center).length - 1),
    );
  if (reduced.matches || paused) return;
  bounds.forEach(({ top, height, bottom }, i) => {
    if (bottom < 0 || top > innerHeight) return;
    const phase = Math.min(0.8, Math.max(-0.8, (center - top) / height - 0.5));
    covers[i].style.setProperty("--travel", phase.toFixed(3));
  });
}
function queueScroll() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}
// Scroll events are already aligned to rendering. Don't defer scene selection
// another frame when a keyboard jump skips several projects.
window.addEventListener("scroll", updateScroll, { passive: true });
window.addEventListener("resize", queueScroll);
new ResizeObserver(queueScroll).observe(collection);
wide.addEventListener("change", layoutWork);
reduced.addEventListener("change", layoutWork);
layoutWork();

const orbit = document.querySelector(".orbit");
function hidePointer() {
  document.body.classList.remove("tracking");
}
function trackPointer(event) {
  if (
    !fine.matches ||
    paused ||
    reduced.matches ||
    event.pointerType !== "mouse"
  ) {
    hidePointer();
    return;
  }
  const position = `translate3d(${event.clientX}px,${event.clientY}px,0)`;
  halo.style.transform = position;
  orbit.style.transform = position;
  document.body.classList.add("tracking");
}
document.addEventListener("pointermove", trackPointer, { passive: true });
document.documentElement.addEventListener("pointerleave", hidePointer);
document.addEventListener("pointercancel", hidePointer);
document.addEventListener("keydown", hidePointer);
window.addEventListener("blur", hidePointer);
fine.addEventListener("change", hidePointer);
covers.forEach((cover) => {
  cover.onpointermove = (e) => {
    if (!fine.matches || reduced.matches || paused || e.pointerType !== "mouse")
      return;
    const box = cover.getBoundingClientRect();
    cover.style.setProperty(
      "--x",
      ((e.clientX - box.left) / box.width - 0.5) * 2,
    );
    cover.style.setProperty(
      "--y",
      ((e.clientY - box.top) / box.height - 0.5) * 2,
    );
  };
  cover.onpointerleave = () => {
    cover.style.removeProperty("--x");
    cover.style.removeProperty("--y");
  };
});

// A fixed SVG coordinate space keeps the ribbon inside its own row at every width.
const ribbon = document.querySelector(".signal");
const strands = [...ribbon.querySelectorAll("path")];
let ribbonFrame,
  inView = false,
  lastWave = 0,
  wavePointer = 0,
  waveOffset = 0;
ribbon.addEventListener("pointermove", (e) => {
  const bounds = ribbon.getBoundingClientRect();
  wavePointer = ((e.clientX - bounds.left) / bounds.width - 0.5) * 5;
});
ribbon.addEventListener("pointerleave", () => {
  wavePointer = 0;
});
function wave(now) {
  if (!inView || paused || reduced.matches) return;
  if (now - lastWave >= 40) {
    lastWave = now;
    waveOffset += (wavePointer - waveOffset) * 0.14;
    const t = now * 0.0013 + waveOffset;
    strands.forEach((line, i) => {
      const u = i / (strands.length - 1);
      const a = 110 + 96 * sin(t + u * 3.4);
      const b = 110 + 97 * cos(t * 0.81 + u * 4);
      const c = 110 + 95 * sin(t * 0.9 - u * 3);
      line.setAttribute(
        "d",
        `M0 110 C130 110 175 ${a} 285 ${a} S410 ${b} 540 ${b} S700 ${c} 795 ${c} S905 110 1000 110`,
      );
    });
  }
  ribbonFrame = requestAnimationFrame(wave);
}
function syncMotion() {
  cancelAnimationFrame(ribbonFrame);
  if (paused || reduced.matches) hidePointer();
  wave(performance.now());
  queueScroll();
}
new IntersectionObserver(([entry]) => {
  inView = entry.isIntersecting;
  syncMotion();
}).observe(ribbon);
motion.addEventListener("click", syncMotion);
reduced.addEventListener("change", syncMotion);
