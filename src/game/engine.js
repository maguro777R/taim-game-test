import { CANVAS_HEIGHT, CANVAS_WIDTH, TILE_SIZE, mapRows, tileLegend } from "./data.js";

const tileColors = {
  grass: "#3fa45f",
  road: "#c2a46a",
  water: "#3d86b8",
  tree: "#1f633d",
  rock: "#77716a",
};

export function getMapSize() {
  return {
    cols: mapRows[0].length,
    rows: mapRows.length,
  };
}

export function getTileAt(tileX, tileY) {
  const row = mapRows[tileY];
  if (!row) return "tree";
  const token = row[tileX];
  return tileLegend[token] || "grass";
}

export function canMoveTo(tileX, tileY) {
  const tile = getTileAt(tileX, tileY);
  return tile !== "water" && tile !== "tree" && tile !== "rock";
}

export function movePlayer(position, direction) {
  const delta = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  }[direction];

  if (!delta) return position;
  const next = { x: position.x + delta.x, y: position.y + delta.y };
  return canMoveTo(next.x, next.y) ? next : position;
}

export function shouldStartEncounter(position) {
  return getTileAt(position.x, position.y) === "grass" && Math.random() < 0.18;
}

export function locationLabel(position) {
  const tile = getTileAt(position.x, position.y);
  const names = {
    grass: "Glyph Meadow",
    road: "Ochre Trail",
    water: "Mirror Brook",
    tree: "Pinewall Edge",
    rock: "Stone Rest",
  };
  return `${names[tile]} (${position.x + 1}, ${position.y + 1})`;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}

function drawTile(ctx, tile, x, y) {
  ctx.fillStyle = tileColors[tile];
  ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
  ctx.strokeStyle = "rgba(20, 28, 26, 0.22)";
  ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

  if (tile === "grass") {
    ctx.strokeStyle = "rgba(216, 244, 178, 0.5)";
    for (let i = 0; i < 5; i += 1) {
      const gx = x + 10 + i * 10;
      ctx.beginPath();
      ctx.moveTo(gx, y + 42);
      ctx.lineTo(gx + 5, y + 27);
      ctx.stroke();
    }
  }

  if (tile === "water") {
    ctx.strokeStyle = "rgba(205, 238, 255, 0.8)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 18 + i * 13);
      ctx.quadraticCurveTo(x + 22, y + 10 + i * 13, x + 36, y + 18 + i * 13);
      ctx.quadraticCurveTo(x + 48, y + 25 + i * 13, x + 56, y + 18 + i * 13);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  if (tile === "tree") {
    ctx.fillStyle = "#6a442a";
    ctx.fillRect(x + 26, y + 30, 8, 20);
    ctx.fillStyle = "#14512f";
    ctx.beginPath();
    ctx.arc(x + 30, y + 25, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#257448";
    ctx.beginPath();
    ctx.arc(x + 22, y + 24, 13, 0, Math.PI * 2);
    ctx.arc(x + 40, y + 22, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  if (tile === "road") {
    ctx.fillStyle = "rgba(255, 238, 174, 0.25)";
    ctx.fillRect(x + 4, y + 22, TILE_SIZE - 8, 8);
    ctx.fillRect(x + 22, y + 4, 8, TILE_SIZE - 8);
  }
}

function drawPlayer(ctx, player) {
  const x = player.x * TILE_SIZE + TILE_SIZE / 2;
  const y = player.y * TILE_SIZE + TILE_SIZE / 2;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 10;
  ctx.fillStyle = "#f7e9b0";
  ctx.beginPath();
  ctx.arc(x, y - 10, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d94f45";
  drawRoundedRect(ctx, x - 14, y + 2, 28, 25, 7);
  ctx.fillStyle = "#292d3a";
  ctx.fillRect(x - 7, y + 25, 5, 11);
  ctx.fillRect(x + 2, y + 25, 5, 11);
  ctx.fillStyle = "#253043";
  ctx.fillRect(x - 11, y - 17, 22, 7);
  ctx.restore();
}

export function drawField(ctx, { player, partySize, flash = 0 }) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = "#16242c";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (let y = 0; y < mapRows.length; y += 1) {
    for (let x = 0; x < mapRows[y].length; x += 1) {
      drawTile(ctx, getTileAt(x, y), x * TILE_SIZE, y * TILE_SIZE);
    }
  }

  drawPlayer(ctx, player);

  ctx.fillStyle = "rgba(8, 12, 16, 0.74)";
  ctx.fillRect(0, CANVAS_HEIGHT - 78, CANVAS_WIDTH, 78);
  ctx.strokeStyle = "#f7d878";
  ctx.lineWidth = 3;
  ctx.strokeRect(8, CANVAS_HEIGHT - 70, CANVAS_WIDTH - 16, 60);
  ctx.fillStyle = "#f8f0d2";
  ctx.font = "18px monospace";
  ctx.fillText(`Area: ${locationLabel(player)}`, 28, CANVAS_HEIGHT - 43);
  ctx.fillText("Move: Arrow Keys / WASD", 370, CANVAS_HEIGHT - 43);
  ctx.fillText(`Companions: ${partySize}`, 720, CANVAS_HEIGHT - 43);

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${flash})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}
