// Keeps the steps you opened open when HTMX replaces the page during a run.
let openSteps = [];
document.addEventListener("htmx:beforeSwap", () => {
  openSteps = [...document.querySelectorAll("details[open]")].map((step) => step.id);
});
document.addEventListener("htmx:afterSwap", () => {
  for (const id of openSteps) document.getElementById(id)?.setAttribute("open", "");
});

// Shows that a click worked, and stops a second one.
document.addEventListener("submit", (event) => {
  const button = event.target.querySelector("button");
  button.disabled = true;
  button.textContent = event.target.dataset.busy ?? "Starting...";
});
// The Back button can bring the old page back with the button still disabled.
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});

// Counts the seconds of a run between two updates from the server.
function updateClocks() {
  for (const clock of document.querySelectorAll("[data-since]")) {
    const seconds = Math.max(0, Math.round((Date.now() - Date.parse(clock.dataset.since)) / 1000));
    clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }
}
setInterval(updateClocks, 1000);

// Colours Python code. It only uses textContent, so code from a repo can't become HTML.
const PYTHON = /(#.*)|(""".*?"""|""".*|'''.*?'''|'''.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(\d[\d_.]*)\b|\b(and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|if|import|in|is|lambda|not|or|pass|raise|return|try|while|with|yield|None|True|False|self)\b/g;
function colourCode() {
  for (const cell of document.querySelectorAll(".diff .code:not([data-done])")) {
    cell.dataset.done = "";
    const text = cell.textContent;
    const parts = [];
    let end = 0;
    for (const match of text.matchAll(PYTHON)) {
      parts.push(text.slice(end, match.index));
      const span = document.createElement("span");
      span.className = match[1] ? "c" : match[2] ? "s" : match[3] ? "n" : "k";
      span.textContent = match[0];
      parts.push(span);
      end = match.index + match[0].length;
    }
    cell.replaceChildren(...parts, text.slice(end));
  }
}

function refresh() {
  updateClocks();
  colourCode();
}
refresh();
document.addEventListener("htmx:afterSwap", refresh);
