import { CANVAS_HEIGHT, CANVAS_WIDTH, affinityChart, expForNextLevel } from "./data.js";

export function getAffinityMultiplier(attackerAffinity, defenderAffinity) {
  return affinityChart[attackerAffinity]?.[defenderAffinity] ?? 1;
}

export function calculateDamage(attacker, defender, options = {}) {
  const isSkill = options.kind === "skill";
  const power = isSkill ? 8 : 4;
  const hitRate = isSkill ? 0.88 : 0.94;
  const hit = Math.random() <= hitRate;

  if (!hit) {
    return {
      amount: 0,
      hit: false,
      critical: false,
      multiplier: 1,
    };
  }

  const multiplier = isSkill ? getAffinityMultiplier(attacker.affinity, defender.affinity) : 1;
  const critical = Math.random() < 0.1;
  const criticalBoost = critical ? 1.6 : 1;
  const guardReduction = options.guarded ? 0.55 : 1;
  const variance = 0.88 + Math.random() * 0.24;
  const base = Math.max(2, attacker.attack + power + attacker.level - defender.defense * 0.55);
  const amount = Math.max(1, Math.round(base * multiplier * criticalBoost * guardReduction * variance));

  return {
    amount,
    hit: true,
    critical,
    multiplier,
  };
}

export function determineTurnOrder(playerCreature, wildCreature, playerCommand) {
  if (playerCommand === "Guard" || playerCommand === "Befriend" || playerCommand === "Flee") {
    return ["player", "wild"];
  }
  if (playerCreature.speed === wildCreature.speed) {
    return Math.random() < 0.5 ? ["player", "wild"] : ["wild", "player"];
  }
  return playerCreature.speed > wildCreature.speed ? ["player", "wild"] : ["wild", "player"];
}

export function calculateBefriendChance(playerCreature, wildCreature) {
  const hpRatio = Math.max(0, wildCreature.hp) / wildCreature.maxHp;
  const hpBonus = (1 - hpRatio) * 0.5;
  const levelGap = playerCreature.level - wildCreature.level;
  const levelBonus = Math.max(-0.18, Math.min(0.18, levelGap * 0.045));
  return Math.max(0.12, Math.min(0.82, 0.18 + hpBonus + levelBonus));
}

export function rollFleeChance(playerCreature, wildCreature) {
  const chance = Math.max(0.28, Math.min(0.82, 0.5 + (playerCreature.speed - wildCreature.speed) * 0.04));
  return {
    chance,
    success: Math.random() < chance,
  };
}

export function gainExperience(creature, gainedExp) {
  const updated = { ...creature, exp: creature.exp + gainedExp };
  const logs = [`${updated.name} gained ${gainedExp} exp.`];
  let next = expForNextLevel(updated.level);
  let leveled = false;

  while (updated.exp >= next) {
    updated.exp -= next;
    updated.level += 1;
    updated.maxHp += 5;
    updated.attack += 2;
    updated.defense += 1;
    updated.speed += updated.level % 2 === 0 ? 1 : 2;
    updated.hp = updated.maxHp;
    leveled = true;
    logs.push(`${updated.name} reached level ${updated.level}.`);
    next = expForNextLevel(updated.level);
  }

  return { creature: updated, logs, leveled };
}

function creaturePalette(affinity) {
  return {
    Ember: ["#f26d4f", "#ffc66d"],
    Tidal: ["#3d9bd6", "#b8ecff"],
    Verdant: ["#4fb36a", "#d3f09a"],
    Static: ["#f6dc4f", "#fff5aa"],
    Granite: ["#8b8174", "#d8d0c2"],
    Breeze: ["#88bde8", "#e0f4ff"],
  }[affinity] || ["#e2e2e2", "#ffffff"];
}

function drawCreature(ctx, creature, x, y, side, shake = 0) {
  const [body, accent] = creaturePalette(creature.affinity);
  const offset = shake ? Math.sin(Date.now() / 28) * shake : 0;
  const direction = side === "player" ? 1 : -1;

  ctx.save();
  ctx.translate(x + offset, y);
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 82, 82, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 20, 58, 50, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-25 * direction, -18, 20, 0, Math.PI * 2);
  ctx.arc(26 * direction, -12, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1b2430";
  ctx.beginPath();
  ctx.arc(-18 * direction, 10, 5, 0, Math.PI * 2);
  ctx.arc(18 * direction, 8, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#1b2430";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 18, 16, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "20px monospace";
  ctx.textAlign = "center";
  ctx.fillText(creature.name, 0, 126);
  ctx.restore();
}

function drawHpPanel(ctx, creature, x, y, align = "left") {
  const panelWidth = 330;
  const hpWidth = 230;
  const hpRatio = Math.max(0, creature.hp) / creature.maxHp;
  const left = align === "left" ? x : x - panelWidth;

  ctx.fillStyle = "rgba(12, 18, 24, 0.86)";
  ctx.fillRect(left, y, panelWidth, 86);
  ctx.strokeStyle = "#f7d878";
  ctx.lineWidth = 3;
  ctx.strokeRect(left + 4, y + 4, panelWidth - 8, 78);
  ctx.fillStyle = "#f8f0d2";
  ctx.font = "20px monospace";
  ctx.textAlign = "left";
  ctx.fillText(`${creature.name}  Lv ${creature.level}`, left + 18, y + 32);
  ctx.fillStyle = "#2a313a";
  ctx.fillRect(left + 80, y + 48, hpWidth, 14);
  ctx.fillStyle = hpRatio > 0.5 ? "#69d074" : hpRatio > 0.24 ? "#f0c34b" : "#e35b5b";
  ctx.fillRect(left + 80, y + 48, hpWidth * hpRatio, 14);
  ctx.fillStyle = "#f8f0d2";
  ctx.font = "15px monospace";
  ctx.fillText(`HP ${Math.max(0, creature.hp)} / ${creature.maxHp}`, left + 18, y + 62);
  ctx.fillText(`${creature.affinity}`, left + 230, y + 62);
}

export function drawBattle(ctx, state) {
  const {
    playerCreature,
    wildCreature,
    logs,
    flash = 0,
    playerShake = 0,
    wildShake = 0,
    glow = 0,
    levelGlow = 0,
  } = state;

  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, "#263340");
  gradient.addColorStop(0.52, "#365059");
  gradient.addColorStop(1, "#1b222a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.fillStyle = "#536f5a";
  ctx.beginPath();
  ctx.ellipse(250, 390, 190, 56, 0, 0, Math.PI * 2);
  ctx.ellipse(708, 230, 150, 45, 0, 0, Math.PI * 2);
  ctx.fill();

  drawCreature(ctx, playerCreature, 250, 300, "player", playerShake);
  drawCreature(ctx, wildCreature, 708, 142, "wild", wildShake);
  drawHpPanel(ctx, wildCreature, 40, 30, "left");
  drawHpPanel(ctx, playerCreature, 920, 368, "right");

  ctx.fillStyle = "rgba(8, 12, 16, 0.76)";
  ctx.fillRect(28, 426, 540, 92);
  ctx.strokeStyle = "#f7d878";
  ctx.strokeRect(34, 432, 528, 80);
  ctx.fillStyle = "#f8f0d2";
  ctx.font = "16px monospace";
  logs.slice(-5).forEach((line, index) => {
    ctx.fillText(line, 52, 456 + index * 14);
  });

  if (flash > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${flash})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  if (glow > 0) {
    ctx.strokeStyle = `rgba(255, 246, 142, ${glow})`;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(708, 174, 92 + glow * 24, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (levelGlow > 0) {
    ctx.fillStyle = `rgba(255, 232, 124, ${levelGlow * 0.18})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }
}
