// The bug field on the home page. Red squares are bugs. The bright square is the agent,
// which walks to the nearest bug and fixes it. Click to add a bug yourself.
const canvas = document.getElementById("field");
const draw = canvas.getContext("2d");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STEP = 21; // a square of 17 pixels and a gap of 4
const MAX_BUGS = 7;

let columns, rows, bugs, colours;
let agent = { x: 0, y: 0 };
let glows = []; // squares that were just fixed, or that the agent just left
let lastMove = 0;
let nextBug = 0;

function setUp() {
  const { width, height } = canvas.getBoundingClientRect();
  const scale = devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  draw.setTransform(scale, 0, 0, scale, 0, 0);
  columns = Math.floor((width + 4) / STEP);
  rows = Math.floor((height + 4) / STEP);
  const style = getComputedStyle(document.documentElement);
  const read = (name) => style.getPropertyValue(name).trim();
  colours = { empty: read("--raised"), bad: read("--bad-cell"), good: read("--good-cell"), agent: read("--ink") };
  bugs = [];
  for (let count = 0; count < 4; count++) addBug();
  agent = { x: Math.min(agent.x, columns - 1), y: Math.min(agent.y, rows - 1) };
  paint(performance.now());
}

function addBug(x = Math.floor(Math.random() * columns), y = Math.floor(Math.random() * rows)) {
  if (!bugs.some((bug) => bug.x === x && bug.y === y)) bugs.push({ x, y });
}

function square(x, y, colour, opacity = 1) {
  draw.globalAlpha = opacity;
  draw.fillStyle = colour;
  draw.fillRect(x * STEP, y * STEP, STEP - 4, STEP - 4);
}

function moveAgent(now) {
  const distance = (bug) => Math.abs(bug.x - agent.x) + Math.abs(bug.y - agent.y);
  const target = bugs.toSorted((a, b) => distance(a) - distance(b))[0];
  if (!target) return;
  if (distance(target) === 0) {
    bugs = bugs.filter((bug) => bug !== target);
    // The fix spreads outwards as a ring of green squares.
    for (let y = target.y - 3; y <= target.y + 3; y++) {
      for (let x = target.x - 3; x <= target.x + 3; x++) {
        const far = Math.hypot(x - target.x, y - target.y);
        if (far <= 3.2) glows.push({ x, y, start: now + far * 90, length: 900, strength: 1 - far / 4 });
      }
    }
    return;
  }
  glows.push({ ...agent, start: now, length: 420, strength: 0.35, trail: true });
  const across = Math.abs(target.x - agent.x) >= Math.abs(target.y - agent.y);
  if (across) agent.x += Math.sign(target.x - agent.x);
  else agent.y += Math.sign(target.y - agent.y);
}

function paint(now) {
  draw.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) square(x, y, colours.empty);
  glows = glows.filter((glow) => now < glow.start + glow.length);
  for (const glow of glows) {
    if (now < glow.start || glow.x < 0 || glow.y < 0 || glow.x >= columns || glow.y >= rows) continue;
    const left = 1 - (now - glow.start) / glow.length;
    square(glow.x, glow.y, glow.trail ? colours.agent : colours.good, left * glow.strength);
  }
  for (const bug of bugs) square(bug.x, bug.y, colours.bad);
  square(agent.x, agent.y, colours.agent);
}

function frame(now) {
  if (now - lastMove > 85) {
    lastMove = now;
    moveAgent(now);
  }
  if (now > nextBug) {
    nextBug = now + 1200 + Math.random() * 1600;
    if (bugs.length < MAX_BUGS) addBug();
  }
  paint(now);
  requestAnimationFrame(frame);
}

canvas.addEventListener("pointerdown", (event) => {
  const box = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - box.left) / STEP);
  const y = Math.floor((event.clientY - box.top) / STEP);
  if (x < columns && y < rows) addBug(x, y);
  if (still) paint(performance.now());
});
addEventListener("resize", setUp);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", setUp);
setUp();
if (!still) requestAnimationFrame(frame);
