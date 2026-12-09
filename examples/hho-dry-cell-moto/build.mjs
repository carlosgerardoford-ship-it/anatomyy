import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../kit/iso-kit.mjs";
import { kitScript } from "../../scripts/inline-kit.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

const WIDTH = 720;
const HEIGHT = 480;

// ---- bench plate ----
const PLATE = { x: -210, y: -78, w: 430, d: 158, r: 10 };
const PLATE_H = 12;
const FOOT_H = 6;

// ---- battery bank ----
const BATTERY = { x: -200, y: -44, w: 64, d: 38, r: 4 };
const BATTERY_H = 42;
const TERM = [[BATTERY.x + 14, BATTERY.y + 9], [BATTERY.x + 50, BATTERY.y + 9]];

// ---- PWM controller, mounted on the battery lid ----
const PWM_BASE = { x: BATTERY.x + 16, y: BATTERY.y + 7, w: 28, d: 22, r: 3 };
const PWM_Z0 = BATTERY_H;
const FUSE_AT = [(TERM[0][0] + PWM_BASE.x) / 2, (TERM[0][1] + PWM_BASE.y) / 2, PWM_Z0 + 5];
const PWM_H = 14;
const PWM_KNOB = [PWM_BASE.x + 14, PWM_BASE.y + 11];
const PWM_R = 7.2;
const PWM_MIN = 0, PWM_MAX = 30;

// ---- dry cell electrolyzer ----
const PLATE_T = 5;
const GASKET_T = 4;
const PLATE_N = 7;
const CELL_SIDE = 58; // "10x10cm" square plate, y = depth, z = height
const CELL_Y = -29;
const CELL_Z0 = 0;
const CELL_X0 = -78;
const SEGMENTS = [];
{
  let x = CELL_X0;
  for (let i = 0; i < PLATE_N; i++) {
    SEGMENTS.push({ kind: "plate", x, w: PLATE_T, pole: i === 0 ? "pos" : i === PLATE_N - 1 ? "neg" : "neutral" });
    x += PLATE_T;
    if (i < PLATE_N - 1) {
      SEGMENTS.push({ kind: "gasket", x, w: GASKET_T });
      x += GASKET_T;
    }
  }
}
const STACK_X1 = SEGMENTS[SEGMENTS.length - 1].x + SEGMENTS[SEGMENTS.length - 1].w;
const CONTAINER = { x: CELL_X0 - 7, y: CELL_Y - 7, w: STACK_X1 - CELL_X0 + 14, d: CELL_SIDE + 14, r: 4 };
const CONTAINER_H = CELL_SIDE + 14;
const WATERLINE_Z = CELL_SIDE + 2;
const ROD_R = 1.3;
const RODS = k.corners(k.insetPlan(CONTAINER, 3), 0);
const OUTLET_AT = [CONTAINER.x + CONTAINER.w - 10, CONTAINER.y + CONTAINER.d / 2, CONTAINER_H];

// ---- bubbler ----
const JAR_C = [44, 6];
const JAR_R = 16;
const JAR_H = 60;
const JAR_WATER_Z = 24;
const STRAW_AT = [JAR_C[0] - 7, JAR_C[1]];
const OUT_BARB_AT = [JAR_C[0] + 7, JAR_C[1]];
const LID_H = 3;

// ---- check valve ----
const VALVE_C = [72, 6];
const VALVE_R = 6.4;
const VALVE_H = 13;
const VALVE_Z = 0;

// ---- intake stub ----
const INTAKE = { x: 92, y: -14, w: 46, d: 28, r: 4 };
const INTAKE_H = 22;
const INTAKE_PORT = [INTAKE.x, INTAKE.y + INTAKE.d / 2, INTAKE_H - 7];

const P = k.fitProjection(
  [
    ...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0),
    ...k.boxCorners(BATTERY, 0, BATTERY_H + 10),
    ...k.boxCorners(CONTAINER, 0, CONTAINER_H + 10),
    [JAR_C[0] + JAR_R, JAR_C[1], JAR_H + LID_H + 4],
    [INTAKE.x + INTAKE.w, INTAKE.y + INTAKE.d, INTAKE_H],
  ],
  WIDTH,
  HEIGHT,
  { pad: 30, azimuth: 40 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const W = (from, to, style) => k.wireSvg(at(from), at(to), { ...style, via: (style.via || []).map(at) });
const piece = (id, html) => `<g data-piece="${id}">${html}</g>`;
const depth = (x, y, z = 0) => k.depthOf([x, y, z], P);

// ---------------------------------------------------------------- bench

function bench() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of k.corners(PLATE, 20).sort((a, b) => depth(...a) - depth(...b))) {
    out.push(S(k.cylinder(x, y, 8, -PLATE_H - FOOT_H, 1.8, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6, -PLATE_H - FOOT_H + 1.8, FOOT_H - 1.8, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 10, 1.8), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 6), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 12);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.3, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map((pt) => at([...pt, 0])), { size: 0.5 }));
  const strip = { x: -150, y: PLATE.y + PLATE.d - 16, w: 300, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.6], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  const label = { x: -70, y: PLATE.y + PLATE.d - 18, w: 84, d: 10, r: 1.4 };
  out.push(S(k.slabOf(label, 0, 0.9, P, 3), { tone: "mid", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 4, label.y + 6.5], 0.9, P, "x"), "HHO DEMO · 12V", { size: 3.4, tone: "lo" }));
  return out.join("");
}

// ---------------------------------------------------------------- battery

function battery() {
  const out = [];
  out.push(S(k.slabOf(BATTERY, 0, BATTERY_H, P, 4, 1), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(BATTERY, 3), BATTERY_H, P, 4), { tone: "faint" }));
  out.push(L(k.ring((TERM[0][0] + TERM[1][0]) / 2, BATTERY.y + 3, 0.1, BATTERY_H, P, 4), { tone: "faint" }));
  for (const [i, [x, y]] of TERM.entries()) {
    out.push(S(k.cylinder(x, y, 2.6, BATTERY_H, 4, P, 20), { tone: i === 0 ? "hi" : "mid", lit: i === 0 }));
  }
  const label = { x: BATTERY.x + 4, y: BATTERY.y + 20, w: BATTERY.w - 8, d: 9, r: 1 };
  out.push(S(k.slabOf(label, 0.6, 0.6, P, 3), { tone: "lo", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 2, label.y + 6], 1.2, P, "x"), "2x 12V 35Ah AGM", { size: 2.6, tone: "mid" }));
  return out.join("");
}

function fuse() {
  const [x, y, z] = FUSE_AT;
  const out = [S(k.cylinder(x, y, 2.6, z, 7, P, 20, 0.5), { tone: "hi" })];
  out.push(L(k.sideArc(x, y, 2.6, z + 3.5, P, 16), { tone: "lo" }));
  return out.join("");
}

// ---------------------------------------------------------------- PWM

function pwm() {
  const out = [];
  out.push(S(k.slabOf(PWM_BASE, PWM_Z0, PWM_H, P, 3, 0.6), { tone: "mid" }));
  const [x, y] = PWM_KNOB;
  out.push(S(k.cylinder(x, y, PWM_R, PWM_Z0 + PWM_H, 6, P, 36, 0.6), { tone: "hi" }));
  out.push(L(k.knurl(x, y, PWM_R, PWM_Z0 + PWM_H + 0.6, PWM_Z0 + PWM_H + 5, 44, P, 0.3), { tone: "lo" }));
  out.push(L(k.ring(x, y, PWM_R - 1.6, PWM_Z0 + PWM_H + 6, P, 36), { tone: "faint" }));
  const face = { x: PWM_BASE.x + 2, y: PWM_BASE.y + PWM_BASE.d - 8, w: PWM_BASE.w - 4, d: 6.5, r: 0.8 };
  out.push(S(k.slabOf(face, PWM_Z0 + 0.4, 0.5, P, 2), { tone: "lo", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([face.x + 1.5, face.y + 4.6], PWM_Z0 + 0.9, P, "x"), "PWM 10-30A", { size: 2.2, tone: "mid" }));
  return out.join("");
}

const pwmNeedle = (frac) => {
  const angle = (-100 + 200 * frac) * (Math.PI / 180);
  const [x, y] = PWM_KNOB;
  const inner = [x + Math.sin(angle) * 1.6, y - Math.cos(angle) * 1.6];
  const outer = [x + Math.sin(angle) * (PWM_R - 1.8), y - Math.cos(angle) * (PWM_R - 1.8)];
  return k.lineOnTop(inner, outer, PWM_Z0 + PWM_H + 6.05, P);
};

// ---------------------------------------------------------------- dry cell

function cellStack() {
  const out = [];
  const plates = SEGMENTS.filter((s) => s.kind === "plate");
  const gaskets = SEGMENTS.filter((s) => s.kind === "gasket");
  for (const g of gaskets) {
    out.push(S(k.slabOf({ x: g.x, y: CELL_Y, w: g.w, d: CELL_SIDE, r: 0.3 }, CELL_Z0, CELL_SIDE, P, 2, 0.2), { tone: "faint", crease: "none" }));
  }
  for (const p of plates) {
    const tone = p.pole === "neutral" ? "mid" : "hi";
    out.push(S(k.slabOf({ x: p.x, y: CELL_Y, w: p.w, d: CELL_SIDE, r: 0.2 }, CELL_Z0, CELL_SIDE, P, 2, 0.3), { tone, lit: p.pole !== "neutral" }));
  }
  // threaded rods clamping the stack, through the container corners
  for (const [x, y] of RODS) {
    out.push(S(k.cylinder(x, y, ROD_R, CELL_Z0 - 3, CONTAINER_H + 6, P, 14), { tone: "mid" }));
    out.push(S(k.cylinder(x, y, ROD_R + 1, CELL_Z0 - 3, 1.6, P, 14), { tone: "hi" }));
    out.push(S(k.cylinder(x, y, ROD_R + 1, CELL_Z0 + CONTAINER_H + 1.4, 1.6, P, 14), { tone: "hi" }));
  }
  return out.join("");
}

function cellTerminals() {
  const plates = SEGMENTS.filter((s) => s.kind === "plate");
  const pos = plates[0];
  const neg = plates[plates.length - 1];
  const out = [];
  for (const [p, tone] of [[pos, "red"], [neg, "faint"]]) {
    const x = p.x + p.w / 2;
    out.push(S(k.cylinder(x, CELL_Y - 2, 1.6, CELL_SIDE, 3, P, 14), { tone: tone === "red" ? "hi" : "mid" }));
  }
  return out.join("");
}

function cellContainer() {
  const out = [];
  const inner = k.insetPlan(CONTAINER, 0);
  out.push(L(k.planOutline(inner, 0, P, 4), { tone: "faint" }));
  out.push(L(k.planOutline(inner, WATERLINE_Z, P, 4), { tone: "blue" }));
  out.push(L(k.planOutline(inner, CONTAINER_H, P, 4), { tone: "faint" }));
  for (const [x, y] of k.corners(inner, 0)) {
    out.push(L(k.rise([x, y], 0, CONTAINER_H, P), { tone: "faint" }));
  }
  const label = { x: CONTAINER.x + 4, y: CONTAINER.y + CONTAINER.d - 13, w: CONTAINER.w - 46, d: 10, r: 1 };
  out.push(S(k.slabOf(label, CONTAINER_H + 1, 0.7, P, 3), { tone: "lo", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 2, label.y + 6.6], CONTAINER_H + 1.7, P, "x"), "7x 316L · +NNNNN- · KOH 20%", { size: 2.4, tone: "mid" }));
  out.push(S(k.cylinder(OUTLET_AT[0], OUTLET_AT[1], 2, CONTAINER_H, 5, P, 18), { tone: "hi", lit: true }));
  return out.join("");
}

// ---------------------------------------------------------------- bubbler

function bubbler() {
  const out = [];
  const [x, y] = JAR_C;
  out.push(S(k.cylinder(x, y, JAR_R, 0, JAR_H, P, 48, 1), { tone: "hi", className: "hho-glass" }));
  out.push(L(k.planOutline({ x: x - JAR_R, y: y - JAR_R, w: JAR_R * 2, d: JAR_R * 2, r: JAR_R }, JAR_WATER_Z, P, 48), { tone: "blue" }));
  out.push(S(k.cylinder(x, y, JAR_R + 1.4, JAR_H, LID_H, P, 48, 0.6), { tone: "mid" }));
  out.push(S(k.cylinder(STRAW_AT[0], STRAW_AT[1], 1.3, 5, JAR_H + LID_H - 5 + 3, P, 14), { tone: "mid" }));
  out.push(S(k.cylinder(OUT_BARB_AT[0], OUT_BARB_AT[1], 1.3, JAR_H + LID_H, 4, P, 14), { tone: "hi", lit: true }));
  const bubbles = [4, 10, 16, 22, 28].map((dz) => at([STRAW_AT[0] + 1.6, STRAW_AT[1] + 0.6, JAR_WATER_Z * 0.2 + dz]));
  out.push(piece("bubbles", D(bubbles, { size: 0.9, tone: "hi", pulse: true })));
  return out.join("");
}

// ---------------------------------------------------------------- valve

function valve() {
  const out = [];
  const [x, y] = VALVE_C;
  out.push(S(k.cylinder(x, y, VALVE_R, VALVE_Z, VALVE_H, P, 32, 0.8), { tone: "mid" }));
  out.push(L(k.sideArc(x, y, VALVE_R, VALVE_Z + VALVE_H * 0.5, P, 24), { tone: "faint" }));
  out.push(k.faceTextSvg(k.topMatrix([x - 3, y + 6.5], VALVE_Z + VALVE_H, P, "x"), "1-WAY", { size: 2.2, tone: "lo" }));
  out.push(S(k.cylinder(x - VALVE_R, y, 1.1, VALVE_Z + VALVE_H / 2 - 1, 2, P, 12), { tone: "hi" }));
  out.push(S(k.cylinder(x + VALVE_R, y, 1.1, VALVE_Z + VALVE_H / 2 - 1, 2, P, 12), { tone: "hi" }));
  return out.join("");
}

// ---------------------------------------------------------------- intake

function intake() {
  const out = [];
  out.push(S(k.slabOf(INTAKE, 0, INTAKE_H, P, 4, 1), { tone: "mid" }));
  out.push(L(k.planOutline(k.insetPlan(INTAKE, 3), INTAKE_H, P, 4), { tone: "faint" }));
  out.push(S(k.cylinder(INTAKE_PORT[0], INTAKE_PORT[1], 1.4, INTAKE_PORT[2] - 2, 4, P, 16), { tone: "hi" }));
  for (const [dx, dy] of [[6, 6], [INTAKE.w - 6, 6], [6, INTAKE.d - 6], [INTAKE.w - 6, INTAKE.d - 6]]) {
    out.push(D([at([INTAKE.x + dx, INTAKE.y + dy, INTAKE_H])], { size: 0.5 }));
  }
  const label = { x: INTAKE.x + 4, y: INTAKE.y + INTAKE.d - 10, w: INTAKE.w - 8, d: 8, r: 1 };
  out.push(S(k.slabOf(label, INTAKE_H + 0.1, 0.5, P, 2), { tone: "lo", crease: "none" }));
  out.push(k.faceTextSvg(k.topMatrix([label.x + 2, label.y + 5.6], INTAKE_H + 0.6, P, "x"), "ADMISION MOTOR", { size: 2.2, tone: "mid" }));
  return out.join("");
}

// ---------------------------------------------------------------- cables & hoses

function cables() {
  const out = [];
  const pwmTop = PWM_Z0 + PWM_H - 2;
  out.push(W([TERM[0][0], TERM[0][1], BATTERY_H + 2], [FUSE_AT[0], FUSE_AT[1], FUSE_AT[2] + 3.5], { tone: "red", flow: true, size: 1.1 }));
  out.push(W([FUSE_AT[0], FUSE_AT[1], FUSE_AT[2] + 3.5], [PWM_BASE.x + 2, PWM_BASE.y + 4, pwmTop], { tone: "red", flow: true, size: 1.1 }));
  out.push(W([PWM_BASE.x + PWM_BASE.w, PWM_BASE.y + 4, pwmTop], [CELL_X0 + 1.5, CELL_Y - 2, CELL_SIDE + 3], { tone: "red", flow: true, size: 1.1, via: [[CELL_X0 - 14, PWM_BASE.y + 10, pwmTop + 4]] }));
  out.push(W([TERM[1][0], TERM[1][1], BATTERY_H + 2], [STACK_X1 - 1.5, CELL_Y - 2, CELL_SIDE + 3], { tone: "faint", size: 1.1, via: [[BATTERY.x + BATTERY.w + 8, BATTERY.y - 12, BATTERY_H + 12], [STACK_X1 + 6, BATTERY.y - 12, BATTERY_H + 12]] }));
  return out.join("");
}

function hoses() {
  const out = [];
  out.push(W(OUTLET_AT, [STRAW_AT[0], STRAW_AT[1], JAR_H + LID_H + 3], { tone: "blue", flow: true, size: 1.2, via: [[OUTLET_AT[0] + 2, OUTLET_AT[1] + 10, OUTLET_AT[2] + 8]] }));
  out.push(W([OUT_BARB_AT[0], OUT_BARB_AT[1], JAR_H + LID_H + 4], [VALVE_C[0] - VALVE_R, VALVE_C[1], VALVE_Z + VALVE_H / 2], { tone: "blue", flow: true, size: 1.2 }));
  out.push(W([VALVE_C[0] + VALVE_R, VALVE_C[1], VALVE_Z + VALVE_H / 2], [INTAKE_PORT[0], INTAKE_PORT[1], INTAKE_PORT[2]], { tone: "blue", flow: true, size: 1.2, via: [[VALVE_C[0] + VALVE_R + 8, VALVE_C[1] - 4, VALVE_Z + VALVE_H / 2 + 4]] }));
  return out.join("");
}

// ---------------------------------------------------------------- assemble

const svg = k.figureSvg({
  width: WIDTH,
  height: HEIGHT,
  label:
    "Two 12 volt AGM batteries feed a PWM current controller through a fuse. The PWM powers a dry cell electrolyzer of seven stainless plates, +NNNNN-, clamped by four threaded rods in a container of distilled water and potassium hydroxide. Current splits the water into hydrogen and oxygen, which rise through a glass bubbler jar, pass a one-way check valve, and feed through a 6 millimetre hose into the motorcycle's intake manifold.",
  body: [
    bench(),
    piece("battery", battery() + fuse()),
    piece("pwm", pwm()),
    `<path data-part="pwm-needle" class="iso-line" data-tone="lit" data-free="start" d="${pwmNeedle(20 / PWM_MAX)}" style="stroke-width:1.1"/>`,
    piece("cables", cables()),
    piece("cell", cellStack() + cellTerminals()),
    piece("hoses", hoses()),
    piece("valve", valve()),
    piece("intake", intake()),
    piece("bubbler", bubbler()),
    piece("container", cellContainer()),
  ],
});

const CSS = `
.hho-glass .iso-fill,.hho-glass .iso-shade,.hho-glass .iso-top{fill-opacity:.4}
.hho-glass .iso-edge{stroke-opacity:.85}
.iso-stage{cursor:ns-resize;touch-action:none}
.iso-stage[data-flowing] .iso-line[data-flow]{animation-duration:var(--hho-speed,1600ms)}
`;

const live = `
const P = ${JSON.stringify(P)};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const needle = svg.querySelector('[data-part="pwm-needle"]');
const readout = document.querySelector("[data-readout]");
const PWM_KNOB = ${JSON.stringify(PWM_KNOB)};
const PWM_R = ${PWM_R}, PWM_Z0 = ${PWM_Z0}, PWM_H = ${PWM_H}, PWM_MAX = ${PWM_MAX};
const still = matchMedia("(prefers-reduced-motion: reduce)");
const pwmNeedle = (frac) => {
  const angle = (-100 + 200 * frac) * (Math.PI / 180);
  const [x, y] = PWM_KNOB;
  const inner = [x + Math.sin(angle) * 1.6, y - Math.cos(angle) * 1.6];
  const outer = [x + Math.sin(angle) * (PWM_R - 1.8), y - Math.cos(angle) * (PWM_R - 1.8)];
  return lineOnTop(inner, outer, PWM_Z0 + PWM_H + 6.05, P);
};
let target = 20, value = 20, dragging = false, startY = 0, startValue = 20;
let touring = !still.matches, clock = 0, frame = 0, visible = false;
function draw() {
  needle.setAttribute("d", pwmNeedle(value / PWM_MAX));
  const on = value > 0.5;
  if (on) stage.setAttribute("data-flowing", ""); else stage.removeAttribute("data-flowing");
  stage.style.setProperty("--hho-speed", on ? (2200 - value * 50) + "ms" : "1600ms");
  const flow = (value * 0.071).toFixed(2);
  const text = on ? value.toFixed(0) + " A · ~" + flow + " L/min H2+O2" : "0 A · sin produccion";
  if (readout.textContent !== text) readout.textContent = text;
  stage.setAttribute("aria-valuenow", value.toFixed(0));
}
function tick(now) {
  const dt = 1 / 60;
  if (touring && !dragging) { clock += dt; target = 10 + (Math.sin(clock * 0.35) * 0.5 + 0.5) * 20; }
  value += (target - value) * Math.min(1, dt * 4);
  if (Math.abs(target - value) < 0.02) value = target;
  draw();
  frame = visible ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) frame = requestAnimationFrame(tick); };
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
function setFromClientY(clientY) {
  const dy = startY - clientY;
  target = Math.max(0, Math.min(PWM_MAX, startValue + dy * 0.3));
  touring = false;
}
stage.addEventListener("pointerdown", (event) => { dragging = true; startY = event.clientY; startValue = target; stage.setPointerCapture?.(event.pointerId); });
window.addEventListener("pointermove", (event) => { if (dragging) setFromClientY(event.clientY); });
window.addEventListener("pointerup", () => { dragging = false; });
stage.addEventListener("keydown", (event) => {
  if (event.key === "ArrowUp" || event.key === "ArrowRight") { event.preventDefault(); touring = false; target = Math.min(PWM_MAX, target + 2); }
  if (event.key === "ArrowDown" || event.key === "ArrowLeft") { event.preventDefault(); touring = false; target = Math.max(0, target - 2); }
});
draw();
run();
`;

const body = k.plateHtml({
  fig: "Fig 1",
  title: "Sistema HHO para moto",
  hint: "Arrastra o usa las flechas para ajustar el PWM",
  readout: "20 A · ~1.42 L/min H2+O2",
  keys: [
    { mark: "lit", label: "Placas +/- y salida de gas: lo que produce el electrolizador" },
    { mark: "raised", label: "Burbujero y valvula: seguridad antes de la admision" },
  ],
  caption:
    "Dos baterias AGM 12V 35Ah en paralelo alimentan, a traves de un fusible, un controlador PWM (10-30A) que energiza un electrolizador de celda seca: 7 placas de acero 316L en configuracion +NNNNN-, separadas por juntas de neopreno y sumergidas en agua destilada con 20% de KOH. La corriente separa el agua en hidrogeno y oxigeno, que suben por un burbujero de vidrio (entra por abajo del agua, sale por arriba) para evitar el retroceso de llama, pasan una valvula anti-retorno y llegan por una manguera de 6mm a la admision del motor. Demo con baterias: no es autosuficiente, funciona hasta que se agotan.",
  body: `<div class="iso-stage" tabindex="0" role="slider" aria-valuemin="0" aria-valuemax="${PWM_MAX}" aria-valuenow="20" aria-label="Control PWM: arrastra verticalmente o usa las flechas para cambiar el amperaje">${svg}</div>`,
});

const name = theme === "light" ? "hho-dry-cell-moto-light.html" : "hho-dry-cell-moto.html";
writeFileSync(join(HERE, name), k.pageHtml({ title: "Sistema HHO para moto", theme, body: `<style>${CSS}</style>${body}`, script: kitScript() + live }));
console.log("wrote", name);
