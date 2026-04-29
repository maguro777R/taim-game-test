import { useEffect, useMemo, useRef, useState } from "react";
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  cloneCreature,
  createWildCreature,
  expForNextLevel,
  expRewardFor,
  starterCreature,
} from "./game/data.js";
import { drawField, locationLabel, movePlayer, shouldStartEncounter } from "./game/engine.js";
import {
  calculateBefriendChance,
  calculateDamage,
  determineTurnOrder,
  drawBattle,
  gainExperience,
  rollFleeChance,
} from "./game/battle.js";
import { submitGameEvent } from "./game/api.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const initialPlayer = { x: 7, y: 7 };

function makeStarterParty() {
  return [cloneCreature(starterCreature)];
}

function trimLogs(logs) {
  return logs.slice(-8);
}

function App() {
  const canvasRef = useRef(null);
  const lastMoveAt = useRef(0);
  const [gameState, setGameState] = useState("title");
  const [player, setPlayer] = useState(initialPlayer);
  const [party, setParty] = useState(makeStarterParty);
  const [lastResult, setLastResult] = useState("");
  const [fieldFlash, setFieldFlash] = useState(0);
  const [battleState, setBattleState] = useState(null);
  const [collectionBackTarget, setCollectionBackTarget] = useState("title");

  const activeCreature = party[0];
  const activeNextExp = useMemo(() => expForNextLevel(activeCreature.level), [activeCreature.level]);

  function appendBattleLog(line) {
    setBattleState((current) => {
      if (!current) return current;
      return { ...current, logs: trimLogs([...current.logs, line]) };
    });
  }

  function startGame() {
    setParty(makeStarterParty());
    setPlayer(initialPlayer);
    setLastResult("");
    setBattleState(null);
    setGameState("field");
  }

  function startBattle() {
    const wild = createWildCreature();
    setFieldFlash(0.8);
    setTimeout(() => setFieldFlash(0), 180);
    setBattleState({
      playerCreature: { ...party[0] },
      wildCreature: wild,
      logs: [`A wild ${wild.name} appeared.`, `${party[0].name} stepped forward.`],
      status: "active",
      commandLock: false,
      playerGuard: false,
      wildGuard: false,
      flash: 0.9,
      playerShake: 0,
      wildShake: 0,
      glow: 0,
      levelGlow: 0,
    });
    setGameState("battle");
    setTimeout(() => {
      setBattleState((current) => (current ? { ...current, flash: 0 } : current));
    }, 260);
  }

  function handleMove(direction) {
    const now = Date.now();
    if (gameState !== "field" || now - lastMoveAt.current < 95) return;
    lastMoveAt.current = now;

    setPlayer((current) => {
      const next = movePlayer(current, direction);
      if (next.x !== current.x || next.y !== current.y) {
        window.setTimeout(() => {
          if (shouldStartEncounter(next)) startBattle();
        }, 70);
      }
      return next;
    });
  }

  useEffect(() => {
    function onKeyDown(event) {
      const keyMap = {
        ArrowUp: "up",
        w: "up",
        W: "up",
        ArrowDown: "down",
        s: "down",
        S: "down",
        ArrowLeft: "left",
        a: "left",
        A: "left",
        ArrowRight: "right",
        d: "right",
        D: "right",
      };
      const direction = keyMap[event.key];
      if (direction) {
        event.preventDefault();
        handleMove(direction);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [gameState, party]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    let frameId;

    function render() {
      if (gameState === "battle" && battleState) {
        drawBattle(ctx, battleState);
      } else {
        drawField(ctx, {
          player,
          partySize: party.length,
          flash: fieldFlash,
        });
      }
      frameId = requestAnimationFrame(render);
    }

    render();
    return () => cancelAnimationFrame(frameId);
  }, [gameState, player, party.length, battleState, fieldFlash]);

  async function animateHp(target, nextHp) {
    const key = target === "player" ? "playerCreature" : "wildCreature";
    const shakeKey = target === "player" ? "playerShake" : "wildShake";
    setBattleState((current) => (current ? { ...current, [shakeKey]: 10 } : current));
    await sleep(120);

    let done = false;
    while (!done) {
      setBattleState((current) => {
        if (!current) return current;
        const creature = current[key];
        const difference = creature.hp - nextHp;
        if (Math.abs(difference) <= 2) {
          done = true;
          return {
            ...current,
            [key]: { ...creature, hp: Math.max(0, nextHp) },
            [shakeKey]: 0,
          };
        }
        return {
          ...current,
          [key]: { ...creature, hp: Math.max(0, creature.hp - Math.sign(difference) * 2) },
        };
      });
      await sleep(28);
    }
  }

  async function submitEventAndLog(event) {
    const result = await submitGameEvent(event);
    appendBattleLog(result.message);
  }

  async function finishBattle(message, nextParty = party) {
    setLastResult(message);
    setBattleState((current) =>
      current ? { ...current, status: "ended", commandLock: true, logs: trimLogs([...current.logs, message]) } : current,
    );
    await sleep(900);
    setParty(nextParty);
    setBattleState(null);
    setGameState("result");
  }

  async function handleVictory(playerCreature, wildCreature, logs) {
    const reward = expRewardFor(wildCreature);
    const growth = gainExperience(playerCreature, reward);
    const updatedParty = [{ ...growth.creature }, ...party.slice(1)];
    setBattleState((current) =>
      current
        ? {
            ...current,
            playerCreature: growth.creature,
            logs: trimLogs([...logs, ...growth.logs]),
            levelGlow: growth.leveled ? 1 : 0,
            status: "ended",
          }
        : current,
    );
    if (growth.leveled) {
      setTimeout(() => {
        setBattleState((current) => (current ? { ...current, levelGlow: 0 } : current));
      }, 650);
    }

    submitEventAndLog({
      eventType: "battle_victory",
      creatureName: wildCreature.name,
      level: wildCreature.level,
      partySize: updatedParty.length,
    });
    await sleep(1200);
    await finishBattle("Victory at the meadow edge.", updatedParty);
  }

  async function wildAttack(playerCreature, wildCreature, logs, playerGuarded) {
    const skill = wildCreature.skills[0] || "wild pulse";
    const result = calculateDamage(wildCreature, playerCreature, {
      kind: Math.random() < 0.55 ? "skill" : "strike",
      guarded: playerGuarded,
    });

    if (!result.hit) {
      logs.push(`${wildCreature.name}'s move missed.`);
      setBattleState((current) => (current ? { ...current, logs: trimLogs(logs) } : current));
      await sleep(420);
      return { playerCreature, logs };
    }

    const nextHp = Math.max(0, playerCreature.hp - result.amount);
    logs.push(`${wildCreature.name} used ${skill} for ${result.amount}.`);
    if (result.critical) logs.push("A sharp hit landed.");
    if (result.multiplier > 1) logs.push("The affinity rang bright.");
    if (result.multiplier < 1) logs.push("The affinity dulled the blow.");
    setBattleState((current) => (current ? { ...current, logs: trimLogs(logs) } : current));
    await animateHp("player", nextHp);
    return { playerCreature: { ...playerCreature, hp: nextHp }, logs };
  }

  async function playerAttack(playerCreature, wildCreature, logs, command) {
    const result = calculateDamage(playerCreature, wildCreature, {
      kind: command === "Skill" ? "skill" : "strike",
      guarded: false,
    });

    if (!result.hit) {
      logs.push(`${playerCreature.name}'s move missed.`);
      setBattleState((current) => (current ? { ...current, logs: trimLogs(logs) } : current));
      await sleep(420);
      return { wildCreature, logs };
    }

    const label = command === "Skill" ? playerCreature.skills[0] : "Strike";
    const nextHp = Math.max(0, wildCreature.hp - result.amount);
    logs.push(`${playerCreature.name} used ${label} for ${result.amount}.`);
    if (result.critical) logs.push("A sharp hit landed.");
    if (result.multiplier > 1) logs.push("The affinity rang bright.");
    if (result.multiplier < 1) logs.push("The affinity dulled the blow.");
    setBattleState((current) => (current ? { ...current, logs: trimLogs(logs) } : current));
    await animateHp("wild", nextHp);
    return { wildCreature: { ...wildCreature, hp: nextHp }, logs };
  }

  async function handleBattleCommand(command) {
    if (!battleState || battleState.commandLock || battleState.status !== "active") return;

    let playerCreature = { ...battleState.playerCreature };
    let wildCreature = { ...battleState.wildCreature };
    let logs = [...battleState.logs, `Command: ${command}`];

    setBattleState((current) =>
      current ? { ...current, commandLock: true, logs: trimLogs(logs), playerGuard: false } : current,
    );

    if (command === "Flee") {
      const flee = rollFleeChance(playerCreature, wildCreature);
      logs.push(flee.success ? "You slipped away safely." : "No clear path to flee.");
      setBattleState((current) => (current ? { ...current, logs: trimLogs(logs) } : current));
      await sleep(550);
      if (flee.success) {
        await finishBattle("Back to the field.", party);
        return;
      }
      const response = await wildAttack(playerCreature, wildCreature, logs, false);
      playerCreature = response.playerCreature;
      logs = response.logs;
    } else if (command === "Befriend") {
      const chance = calculateBefriendChance(playerCreature, wildCreature);
      const success = Math.random() < chance;
      logs.push(`Befriend chance ${Math.round(chance * 100)}%.`);
      if (success) {
        const companion = { ...wildCreature, hp: wildCreature.maxHp, exp: 0 };
        const updatedParty = [...party, companion];
        logs.push(`${wildCreature.name} joined the circle.`);
        setBattleState((current) =>
          current
            ? {
                ...current,
                logs: trimLogs(logs),
                glow: 1,
                status: "ended",
              }
            : current,
        );
        submitEventAndLog({
          eventType: "befriend_success",
          creatureName: companion.name,
          level: companion.level,
          partySize: updatedParty.length,
        });
        setTimeout(() => {
          setBattleState((current) => (current ? { ...current, glow: 0 } : current));
        }, 700);
        await sleep(1200);
        await finishBattle("A new companion joined.", updatedParty);
        return;
      }
      logs.push(`${wildCreature.name} stayed wary.`);
      setBattleState((current) => (current ? { ...current, logs: trimLogs(logs) } : current));
      await sleep(550);
      const response = await wildAttack(playerCreature, wildCreature, logs, false);
      playerCreature = response.playerCreature;
      logs = response.logs;
    } else if (command === "Guard") {
      logs.push(`${playerCreature.name} braced for impact.`);
      setBattleState((current) => (current ? { ...current, logs: trimLogs(logs), playerGuard: true } : current));
      await sleep(420);
      const response = await wildAttack(playerCreature, wildCreature, logs, true);
      playerCreature = response.playerCreature;
      logs = response.logs;
    } else {
      const order = determineTurnOrder(playerCreature, wildCreature, command);
      for (const actor of order) {
        if (actor === "player") {
          const response = await playerAttack(playerCreature, wildCreature, logs, command);
          wildCreature = response.wildCreature;
          logs = response.logs;
          if (wildCreature.hp <= 0) {
            logs.push(`${wildCreature.name} yielded.`);
            await handleVictory(playerCreature, wildCreature, logs);
            return;
          }
        } else {
          const response = await wildAttack(playerCreature, wildCreature, logs, false);
          playerCreature = response.playerCreature;
          logs = response.logs;
          if (playerCreature.hp <= 0) break;
        }
        await sleep(250);
      }
    }

    if (playerCreature.hp <= 0) {
      const healedParty = [{ ...party[0], hp: Math.max(1, Math.floor(party[0].maxHp * 0.55)) }, ...party.slice(1)];
      logs.push(`${playerCreature.name} retreated to recover.`);
      setBattleState((current) =>
        current
          ? {
              ...current,
              playerCreature,
              wildCreature,
              status: "ended",
              logs: trimLogs(logs),
            }
          : current,
      );
      await sleep(1000);
      await finishBattle("Retreated and recovered.", healedParty);
      return;
    }

    setBattleState((current) =>
      current
        ? {
            ...current,
            playerCreature,
            wildCreature,
            commandLock: false,
            playerGuard: false,
            logs: trimLogs(logs),
          }
        : current,
    );
  }

  const battleCommands = ["Strike", "Skill", "Guard", "Befriend", "Flee"];

  return (
    <main className="appShell">
      <section className="gamePanel">
        <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="gameCanvas" />

        {gameState === "title" && (
          <div className="screenOverlay titleScreen">
            <p className="eyebrow">ORIGINAL FIELDBOUND MICRO RPG</p>
            <h1>WILD GLYPH QUEST</h1>
            <div className="titleActions">
              <button type="button" onClick={startGame}>
                START
              </button>
              <button
                type="button"
                onClick={() => {
                  setCollectionBackTarget("title");
                  setGameState("collection");
                }}
              >
                COLLECTION
              </button>
            </div>
          </div>
        )}

        {gameState === "field" && (
          <>
            <div className="topHud">
              <span>{locationLabel(player)}</span>
              <button type="button" onClick={() => setGameState("menu")}>
                MENU
              </button>
            </div>
            <DPad onMove={handleMove} />
          </>
        )}

        {gameState === "battle" && battleState && (
          <div className="battleControls">
            {battleCommands.map((command) => (
              <button
                type="button"
                key={command}
                disabled={battleState.commandLock || battleState.status !== "active"}
                onClick={() => handleBattleCommand(command)}
              >
                {command}
              </button>
            ))}
          </div>
        )}

        {gameState === "collection" && (
          <CollectionScreen party={party} onBack={() => setGameState(collectionBackTarget)} />
        )}

        {gameState === "menu" && (
          <MenuScreen
            activeCreature={activeCreature}
            activeNextExp={activeNextExp}
            onCollection={() => {
              setCollectionBackTarget("field");
              setGameState("collection");
            }}
            onBack={() => setGameState("field")}
          />
        )}

        {gameState === "result" && (
          <div className="screenOverlay compactOverlay">
            <h2>{lastResult}</h2>
            <p>{activeCreature.name} Lv {activeCreature.level}</p>
            <p>
              EXP {activeCreature.exp} / {expForNextLevel(activeCreature.level)}
            </p>
            <button type="button" onClick={() => setGameState("field")}>
              RETURN
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

function DPad({ onMove }) {
  return (
    <div className="dpad" aria-label="Movement controls">
      <button type="button" className="dpadUp" onPointerDown={() => onMove("up")}>
        ▲
      </button>
      <button type="button" className="dpadLeft" onPointerDown={() => onMove("left")}>
        ◀
      </button>
      <button type="button" className="dpadRight" onPointerDown={() => onMove("right")}>
        ▶
      </button>
      <button type="button" className="dpadDown" onPointerDown={() => onMove("down")}>
        ▼
      </button>
    </div>
  );
}

function CollectionScreen({ party, onBack }) {
  return (
    <div className="screenOverlay collectionScreen">
      <div className="overlayHeader">
        <h2>COLLECTION</h2>
        <button type="button" onClick={onBack}>
          BACK
        </button>
      </div>
      <div className="collectionGrid">
        {party.map((creature, index) => (
          <article className="creatureCard" key={`${creature.name}-${index}`}>
            <div className={`sigil sigil${creature.affinity}`} />
            <div>
              <h3>{creature.name}</h3>
              <p>Level {creature.level}</p>
              <p>
                HP {creature.hp} / {creature.maxHp}
              </p>
              <p>{creature.affinity}</p>
              <p>{creature.skills[0]}</p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function MenuScreen({ activeCreature, activeNextExp, onCollection, onBack }) {
  return (
    <div className="screenOverlay compactOverlay">
      <h2>MENU</h2>
      <div className="statusBox">
        <strong>{activeCreature.name}</strong>
        <span>Level {activeCreature.level}</span>
        <span>
          HP {activeCreature.hp} / {activeCreature.maxHp}
        </span>
        <span>
          EXP {activeCreature.exp} / {activeNextExp}
        </span>
      </div>
      <button type="button" onClick={onCollection}>
        COLLECTION
      </button>
      <button type="button" onClick={onBack}>
        FIELD
      </button>
    </div>
  );
}

export default App;
