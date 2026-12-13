import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Engine } from "./engine";
import { APPLE, HOTBAR } from "./blocks";
import { getBlockIcons } from "./textures";
import { Inventory } from "./inventory";
import { DEFAULT_SKIN } from "./skins";
import { NetClient, SERVER_SEED } from "./net";
import Hotbar from "./Hotbar";
import SurvivalHud from "./SurvivalHud";
import GameOverlay from "./GameOverlay";

const HOTKEY_MAP = {
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Digit4: 3,
  Digit5: 4,
  Digit6: 5,
  Digit7: 6,
  Digit8: 7,
  Digit9: 8,
  Digit0: 9,
};

const MODES = ["survival", "creative"];

function readStored(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
}

function store(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

function randomSeed() {
  return Math.floor(Math.random() * 900000) + 1000;
}

const HINTS = {
  survival:
    "Hold left click to mine · Right click to place or eat · Left click a zombie to fight · 1 – 0 to pick a slot",
  creative:
    "Move the mouse to look · Left click mine · Right click place · Scroll to pick a block",
};

export default function Game() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const netRef = useRef(null);
  const inventoryRef = useRef(null);
  if (!inventoryRef.current) inventoryRef.current = new Inventory();

  const [mode, setMode] = useState(() => {
    const stored = readStored("qc:mode", "survival");
    return MODES.includes(stored) ? stored : "survival";
  });
  const [skin, setSkin] = useState(() => readStored("qc:skin", DEFAULT_SKIN));
  const [multiplayer, setMultiplayer] = useState(false);
  const [online, setOnline] = useState(0);
  const [seed, setSeed] = useState(randomSeed);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [selected, setSelected] = useState(0);
  const [stats, setStats] = useState(null);
  const [hud, setHud] = useState(null);
  const [dead, setDead] = useState(false);
  const [error, setError] = useState(null);
  const [inv, setInv] = useState(() => inventoryRef.current.snapshot());
  const [feed, setFeed] = useState([]);
  const [pvpKills, setPvpKills] = useState(0);
  const feedId = useRef(0);

  const addFeed = useCallback((text) => {
    const id = feedId.current + 1;
    feedId.current = id;
    setFeed((current) => [...current.slice(-2), { id, text }]);
    setTimeout(() => setFeed((current) => current.filter((line) => line.id !== id)), 4500);
  }, []);

  const skinRef = useRef(skin);
  skinRef.current = skin;

  const icons = useMemo(() => getBlockIcons([...HOTBAR, APPLE]), []);
  const slots = useMemo(
    () => (mode === "survival" ? inv : HOTBAR.map((id) => ({ id, count: null }))),
    [mode, inv],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    inventoryRef.current.reset();
    setInv(inventoryRef.current.snapshot());
    setSelected(0);
    setHud(null);
    setDead(false);
    setReady(false);
    setProgress(0);
    setActive(false);
    setOnline(0);
    setPvpKills(0);
    setFeed([]);
    setError(null);

    let net = null;
    if (multiplayer) {
      net = new NetClient({
        onCount: setOnline,
        onHit: () => engineRef.current?.takePvpHit(4),
        onKill: (msg) => {
          if (msg.killer === null) return;
          const mine = netRef.current?.seat;
          if (msg.killer === mine) {
            setPvpKills(msg.kills);
            addFeed(`You slew Player ${msg.victim}`);
          } else if (msg.victim === mine) {
            addFeed(`Player ${msg.killer ?? "?"} slew you`);
          } else {
            addFeed(`Player ${msg.killer ?? "?"} slew Player ${msg.victim}`);
          }
        },
      });
      netRef.current = net;
    } else {
      netRef.current = null;
    }

    const engine = new Engine(canvas, {
      seed,
      mode,
      skin: skinRef.current,
      net,
      spawnOffset: multiplayer
        ? { dx: Math.floor(Math.random() * 9) - 4, dz: Math.floor(Math.random() * 9) - 4 }
        : null,
      onProgress: setProgress,
      onReady: () => {
        setReady(true);
        net?.attach(engine);
      },
      onLockChange: (isActive, isPointerLocked) => {
        setActive(isActive);
        setPointerLocked(isPointerLocked);
        if (isActive) setDead(false);
      },
      onStats: setStats,
      onSurvival: setHud,
      onInventory: () => setInv(inventoryRef.current.snapshot()),
      onDeath: () => {
        setDead(true);
        net?.notifyDeath();
      },
    });
    engineRef.current = engine;
    engine.start().catch((err) => {
      console.error("QuarterCraft engine failed", err);
      setError(err?.message || "WebGL could not start in this browser.");
    });
    net?.connect(skinRef.current);

    return () => {
      net?.close();
      engine.dispose();
      engineRef.current = null;
      netRef.current = null;
    };
  }, [seed, mode, multiplayer, addFeed]);

  useEffect(() => {
    engineRef.current?.setSkin(skin);
    netRef.current?.setSkin(skin);
    store("qc:skin", skin);
  }, [skin, ready]);

  useEffect(() => {
    store("qc:mode", mode);
  }, [mode]);

  useEffect(() => {
    engineRef.current?.setSlot(selected);
  }, [selected, ready]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.code in HOTKEY_MAP) setSelected(HOTKEY_MAP[event.code]);
    };
    const onWheel = (event) => {
      if (!engineRef.current?.active) return;
      setSelected((current) => {
        const dir = event.deltaY > 0 ? 1 : -1;
        return (current + dir + slots.length) % slots.length;
      });
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("wheel", onWheel);
    };
  }, [slots.length]);

  const handlePlay = useCallback(() => {
    engineRef.current?.requestLock();
  }, []);

  const handleNewWorld = useCallback(() => {
    setSeed(randomSeed());
  }, []);

  const handleMode = useCallback((next) => {
    if (next === mode) return;
    if (document.pointerLockElement) document.exitPointerLock?.();
    setMode(next);
  }, [mode]);

  const handleWorld = useCallback((next) => {
    if (next === multiplayer) return;
    if (document.pointerLockElement) document.exitPointerLock?.();
    setMultiplayer(next);
    setSeed(next ? SERVER_SEED : randomSeed());
  }, [multiplayer]);

  const handleRespawn = useCallback(() => {
    engineRef.current?.respawn();
    engineRef.current?.requestLock();
    netRef.current?.notifyRespawn();
  }, []);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0b0d09] select-none">
      <canvas
        key={`${seed}-${mode}-${multiplayer ? "net" : "solo"}`}
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full touch-none"
      />

      {mode === "survival" && ready && <SurvivalHud hud={hud} />}

      {ready && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {/* crosshair */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 mix-blend-difference">
            <div className="relative h-6 w-6">
              <div className="absolute left-1/2 top-0 h-6 w-[2px] -translate-x-1/2 bg-white/85" />
              <div className="absolute top-1/2 left-0 h-[2px] w-6 -translate-y-1/2 bg-white/85" />
            </div>
          </div>

          {feed.length > 0 && (
            <div className="absolute left-1/2 top-16 flex -translate-x-1/2 flex-col items-center gap-1">
              {feed.map((line) => (
                <span
                  key={line.id}
                  className="rounded bg-black/55 px-3 py-1 font-pixel text-[9px] tracking-wide text-[#f4f1e6] backdrop-blur-sm"
                >
                  {line.text}
                </span>
              ))}
            </div>
          )}

          {stats && (
            <div className="absolute left-4 top-4 flex flex-col gap-1 font-pixel text-[9px] leading-relaxed text-white/70">
              <span className="rounded bg-black/35 px-2 py-1 backdrop-blur-sm">
                X {stats.x} · Y {stats.y} · Z {stats.z}
              </span>
              <span className="flex gap-1">
                <span className="rounded bg-black/35 px-2 py-1 backdrop-blur-sm">{stats.fps} FPS</span>
                {multiplayer && (
                  <span className="rounded bg-[#8ec94a]/85 px-2 py-1 text-[#0b0d09]">
                    {online} ONLINE
                  </span>
                )}
                {multiplayer && pvpKills > 0 && (
                  <span className="rounded bg-[#c0392b]/90 px-2 py-1 text-white">
                    {pvpKills} KILLS
                  </span>
                )}
                {stats.flying && (
                  <span className="rounded bg-[#8ec94a]/85 px-2 py-1 text-[#0b0d09]">FLYING</span>
                )}
                {stats.inWater && (
                  <span className="rounded bg-[#3d78c9]/85 px-2 py-1 text-white">SWIMMING</span>
                )}
              </span>
            </div>
          )}

          <div className="absolute inset-x-0 bottom-4 flex flex-col items-center gap-2">
            <Hotbar slots={slots} icons={icons} selected={selected} onSelect={setSelected} />
            {!pointerLocked && (
              <p className="max-w-md px-4 text-center text-[10px] leading-relaxed tracking-wide text-white/35">
                Hold and drag to look · {HINTS[mode] || HINTS.creative}
              </p>
            )}
          </div>
        </div>
      )}

      <GameOverlay
        error={error}
        dead={dead}
        ready={ready}
        active={active}
        progress={progress}
        seed={seed}
        mode={mode}
        skin={skin}
        hud={hud}
        multiplayer={multiplayer}
        online={online}
        onPlay={handlePlay}
        onNewWorld={handleNewWorld}
        onMode={handleMode}
        onSkin={setSkin}
        onWorld={handleWorld}
        onRespawn={handleRespawn}
      />
    </div>
  );
}