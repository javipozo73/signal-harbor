"use strict";
const width = 6;
const steps = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const arrows = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];
const symbols = ["·", "╵", "╶", "└", "╷", "│", "┌", "├", "╴", "┘", "─", "┴", "┐", "┤", "┬", "┼"];
const harbors = [
  { name: "Lantern Bay", routes: [[14, 13, 7, 1, 0], [14, 15, 9, 3, 4, 5], [14, 20, 26, 32, 33, 34, 35]] },
  { name: "Breakwater", routes: [[30, 24, 25, 19, 13, 12, 6, 0], [30, 31, 32, 26, 27, 21, 22, 16, 17], [30, 31, 32, 33, 34, 35]] },
  { name: "Far Sound", routes: [[5, 4, 10, 9, 8, 2, 1, 0], [5, 11, 17, 16, 22, 28, 34, 35], [5, 4, 10, 9, 15, 14, 20, 19, 25, 24, 30]] },
  { name: "Tern Point", routes: [[21, 27, 33, 32, 31, 25, 24], [21, 20, 19, 18, 12, 13, 7, 6, 0], [21, 15, 16, 17, 11, 5], [21, 22, 28, 29, 35]] },
];
const board = document.querySelector("#board");
const status = document.querySelector("#status");
const next = document.querySelector("#next");
const restart = document.querySelector("#restart");
let level = 0;
let source;
let buoys = [];
let tiles = [];
let turns = 0;
let currentTile = 0;

function rotate(mask) {
  return ((mask << 1) | (mask >> 3)) & 15;
}

function build() {
  const { routes } = harbors[level];
  source = routes[0][0];
  buoys = routes.map(route => route.at(-1));
  turns = 0;
  tiles = Array(width * width).fill(0);
  for (const route of routes) {
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1];
      const b = route[i];
      const direction = [ -width, 1, width, -1 ].indexOf(b - a);
      tiles[a] |= 1 << direction;
      tiles[b] |= 1 << ((direction + 2) % 4);
    }
  }

  if (level > 0) {
    tiles = tiles.map((mask, index) => {
      if (mask || (index + level) % (4 - level) !== 0) return mask;
      return [3, 5, 10, 12][(index + level) % 4];
    });
  }
  tiles = tiles.map((mask, index) => {
    let rotations = (index * 7 + level + 1) % 4;
    while (rotations--) mask = rotate(mask);
    return mask;
  });
  render();
  selectTile(source);
}

function selectTile(index, focus = false) {
  board.children[currentTile].tabIndex = -1;
  board.children[index].tabIndex = 0;
  currentTile = index;
  if (focus) board.children[index].focus();
}

function connectedTiles() {
  const connected = new Set([source]);
  for (const tile of connected) {
    const x = tile % width;
    const y = Math.floor(tile / width);
    steps.forEach(([dx, dy], direction) => {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || nx >= width || ny < 0 || ny >= width) return;
      const neighbor = ny * width + nx;
      if ((tiles[tile] & (1 << direction)) &&
          (tiles[neighbor] & (1 << ((direction + 2) % 4)))) {
        connected.add(neighbor);
      }
    });
  }
  return connected;
}

function render() {
  const connected = connectedTiles();
  const count = buoys.filter(tile => connected.has(tile)).length;
  const complete = count === buoys.length;
  const last = level === harbors.length - 1;
  const name = harbors[level].name;
  status.textContent = complete
    ? `${name} restored in ${turns} moves.${last ? " All harbors are online." : ""}`
    : `${name} · ${count} of ${buoys.length} buoys online · ${turns} moves`;
  next.disabled = !complete;
  next.textContent = last ? "Play again" : "Next harbor";
  [...board.children].forEach((button, index) => {
    const role = index === source ? "Lighthouse" : buoys.includes(index) ? "Buoy" : "Cable";
    const directions = ["north", "east", "south", "west"].filter((_, n) => tiles[index] & (1 << n));
    button.textContent = symbols[tiles[index]];
    button.setAttribute("aria-label", `${role}, row ${Math.floor(index / width) + 1}, column ${index % width + 1}, ${directions.join(" and ") || "empty"}`);
    button.title = role;
    button.classList.toggle("lit", connected.has(index));
    button.dataset.marker = index === source ? "LIGHT" : buoys.includes(index) ? "BUOY" : "";
    button.setAttribute("aria-disabled", String(complete || !tiles[index]));
  });
}
for (let i = 0; i < width * width; i++) {
  const button = document.createElement("button");
  button.type = "button";
  button.tabIndex = -1;
  button.addEventListener("click", () => {
    selectTile(i);
    if (button.getAttribute("aria-disabled") === "true") return;
    tiles[i] = rotate(tiles[i]);
    turns++;
    render();
  });
  button.addEventListener("keydown", event => {
    const direction = arrows.indexOf(event.key);
    if (direction === -1) return;
    event.preventDefault();
    const [dx, dy] = steps[direction];
    const x = i % width + dx;
    const y = Math.floor(i / width) + dy;
    if (x >= 0 && x < width && y >= 0 && y < width) {
      selectTile(y * width + x, true);
    }
  });
  board.append(button);
}
next.addEventListener("click", () => {
  if (next.disabled) return;
  level = (level + 1) % harbors.length;
  build();
  board.children[source].focus();
});
restart.addEventListener("click", () => {
  build();
  board.children[source].focus();
});
build();
