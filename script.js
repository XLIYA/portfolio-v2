const menu = document.querySelector("#mobileMenuButton");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}
menu.onclick = () => setMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("click", (event) => {
  if (event.target !== menu) setMenu(false);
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
  .querySelectorAll("article,.row,#about dl,#contact,section:not(.hero) h2")
  .forEach((el) => reveal.observe(el));

const canvas = document.querySelector("canvas");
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
      depth > 0.61 ? "#87ffcf" : depth > 0.44 ? "#3ce9da" : "#637bff";
    ctx.fillRect(
      w / 2 + scale * X,
      h * 0.47 + scale * (Y * cb - z * sb),
      size,
      size,
    );
  }
  if (morphFrames) morphFrames--;
  if (visible && !paused) frame = requestAnimationFrame(draw);
}
function refresh() {
  cancelAnimationFrame(frame);
  document.body.classList.toggle("paused", paused);
  motion.textContent = paused ? "▶" : "Ⅱ";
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
  shape.textContent = [
    "01 / 03　 Orbital knot　→",
    "02 / 03　 Ripple sphere　→",
    "03 / 03　 Infinity　→",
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
