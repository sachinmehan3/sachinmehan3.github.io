// Draws the "learning curve": a noisy, decaying training-loss style line
// with a marker for each project on the page. Redrawn to fit on resize.

const EVENTS = [
  { t: 0.06, label: "PINNs @ IIT-R", href: "#research" },
  { t: 0.25, label: "system design", href: "#system-design" },
  { t: 0.45, label: "RAG engine", href: "#rag" },
  { t: 0.65, label: "coder-agent", href: "#coder-agent" },
  { t: 0.80, label: "kokoro-chat", href: "#kokoro" },
  { t: 0.93, label: "two-brains", href: "#two-brains" },
];

// Small seeded random generator so the curve looks the same on every visit.
function seeded(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function lossAt(t, rand) {
  let y = 0.1 + 0.8 * Math.exp(-3.1 * t);
  y += (rand() - 0.5) * 0.075 * (1 - 0.6 * t); // noise that settles over time
  y += 0.09 * Math.exp(-Math.pow((t - 0.285) / 0.012, 2)); // a loss spike, as real runs have
  y += 0.05 * Math.exp(-Math.pow((t - 0.6) / 0.01, 2));
  return Math.min(0.98, Math.max(0.03, y));
}

const NS = "http://www.w3.org/2000/svg";
function el(name, attrs, parent) {
  const node = document.createElementNS(NS, name);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  parent.appendChild(node);
  return node;
}

function draw(animate) {
  const svg = document.getElementById("curve");
  const fig = svg.parentElement;
  const w = Math.round(fig.clientWidth);
  const narrow = w < 560;
  const h = narrow ? 230 : 300;
  const pad = { l: 34, r: 6, t: 12, b: narrow ? 64 : 46 };
  const pw = w - pad.l - pad.r;
  const ph = h - pad.t - pad.b;
  const bottom = pad.t + ph;

  svg.innerHTML = "";
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("height", h);

  // Graph-paper grid
  const grid = el("g", {}, svg);
  for (let x = pad.l; x <= w - pad.r + 0.5; x += 32) {
    el("line", { class: "grid", x1: x, y1: pad.t, x2: x, y2: bottom }, grid);
  }
  for (let y = bottom; y >= pad.t - 0.5; y -= 32) {
    el("line", { class: "grid", x1: pad.l, y1: y, x2: w - pad.r, y2: y }, grid);
  }

  // Axes
  el("line", { class: "axis", x1: pad.l, y1: pad.t, x2: pad.l, y2: bottom }, svg);
  el("line", { class: "axis", x1: pad.l, y1: bottom, x2: w - pad.r, y2: bottom }, svg);
  el("text", { x: 0, y: pad.t + 10 }, svg).textContent = "loss";
  el("text", { x: w - pad.r, y: bottom - 8, "text-anchor": "end" }, svg).textContent = "time";

  // The curve
  const rand = seeded(7);
  const n = 180;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    pts.push([pad.l + t * pw, pad.t + (1 - lossAt(t, rand)) * ph]);
  }
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  const line = el("path", { class: "line", d }, svg);

  // Project markers
  const events = el("g", { class: "events" }, svg);
  EVENTS.forEach((e, i) => {
    const p = pts[Math.round(e.t * (n - 1))];
    const link = el("a", { href: e.href }, events);
    el("line", { class: "marker", x1: p[0], y1: p[1] + 5, x2: p[0], y2: bottom }, link);
    el("circle", { class: "dot", cx: p[0], cy: p[1], r: 4.5 }, link);
    const row = narrow ? i % 2 : 0;
    const x = Math.min(Math.max(p[0], pad.l + 30), w - pad.r - 38);
    el("text", { class: "event", x, y: bottom + 20 + row * 18, "text-anchor": "middle" }, link).textContent = e.label;
  });

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animate && !reduce) {
    const len = line.getTotalLength();
    line.style.strokeDasharray = len;
    line.style.strokeDashoffset = len;
    fig.classList.add("animate");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        line.style.strokeDashoffset = 0;
        fig.classList.add("drawn");
      })
    );
  } else {
    fig.classList.remove("animate");
    fig.classList.add("drawn");
  }
}

draw(true);

let lastWidth = document.getElementById("curve").parentElement.clientWidth;
let timer;
window.addEventListener("resize", () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    const w = document.getElementById("curve").parentElement.clientWidth;
    if (w !== lastWidth) {
      lastWidth = w;
      draw(false);
    }
  }, 120);
});
