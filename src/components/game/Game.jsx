import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Engine } from "./engine";
import {
  APPLE,
  COAL,
  ECHO_SHARD,
  HOTBAR,
  IRON_PICKAXE,
  RAW_IRON,
  RESONANCE_LANTERN,
  STICK,
  STONE_PICKAXE,
  WOODEN_PICKAXE,
} from "./blocks";
import { getBlockIcons } from "./textures";
import { Inventory } from "./inventory";
import { DEFAULT_SKIN } from "./skins";
import Hotbar from "./Hotbar";
import SurvivalHud from "./SurvivalHud";
import GameOverlay from "./GameOverlay";
import CraftingPanel from "./CraftingPanel";
import InventoryPanel from "./InventoryPanel";
import StoryHud from "./StoryHud";
import { StoryChoice, StoryDialogue } from "./StoryOverlays";
import {
  createWorldRecord,
  readWorldRecords,
  writeWorldRecords,
} from "./worldManager";
import { setSfxEnabled as setGlobalSfxEnabled } from "./sfx";
import {
  createStorySave,
  sanitizeStorySave,
  STORY_SAVE_KEY,
  STORY_WORLD_SEED,
} from "./story";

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
  KeyV: 10,
};

const MODES = ["survival", "creative", "story"];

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

function readStorySave() {
  const stored = readStored(STORY_SAVE_KEY, "");
  if (!stored) return createStorySave();
  try {
    return sanitizeStorySave(JSON.parse(stored));
  } catch {
    return createStorySave();
  }
}

function getWorldSaveKey(mode, seed) {
  return `qc:world:v1:${mode}:${seed}`;
}

function readWorldSave(mode, seed) {
  const stored = readStored(getWorldSaveKey(mode, seed), "");
  if (!stored) return null;
  try {
    const save = JSON.parse(stored);
    if (!save || save.version !== 1 || save.seed !== seed) return null;
    return save;
  } catch {
    return null;
  }
}

const HINTS = {
  survival:
    "Hold left click to mine · Right click to place or eat · C to craft · 1 – 0 + V to choose a slot",
  creative:
    "Move the mouse to look · Left click mine · Right click place · Scroll to pick a block",
  story:
    "E to talk or interact · Left click mine · Right click use · C to craft · 1 – 0 + V to choose a slot",
};

export default function Game() {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const inventoryRef = useRef(null);
  const noticeTimerRef = useRef(null);
  const worldImportRef = useRef(null);
  if (!inventoryRef.current) inventoryRef.current = new Inventory();

  const [storySave, setStorySave] = useState(readStorySave);
  const storySaveRef = useRef(storySave);
  storySaveRef.current = storySave;
  const [mode, setMode] = useState(() => {
    const stored = readStored("qc:mode", "survival");
    return MODES.includes(stored) ? stored : "survival";
  });
  const [skin, setSkin] = useState(() => readStored("qc:skin", DEFAULT_SKIN));
  const [seed, setSeed] = useState(() => {
    if (mode === "story") return STORY_WORLD_SEED;
    const stored = Number.parseInt(readStored(`qc:seed:${mode}`, ""), 10);
    return Number.isInteger(stored) ? stored : randomSeed();
  });
  const [worldRevision, setWorldRevision] = useState(0);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [selected, setSelected] = useState(0);
  const [stats, setStats] = useState(null);
  const [hud, setHud] = useState(null);
  const [dead, setDead] = useState(false);
  const [error, setError] = useState(null);
  const [craftingStation, setCraftingStation] = useState(null);
  const [storyStatus, setStoryStatus] = useState(null);
  const [storyNotice, setStoryNotice] = useState("");
  const [storyDialogue, setStoryDialogue] = useState(null);
  const [storyChoiceOpen, setStoryChoiceOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inv, setInv] = useState(() => inventoryRef.current.snapshot());
  const [worldRecords, setWorldRecords] = useState(() => readWorldRecords());
  const [worldName, setWorldName] = useState(() =>
    readStored(`qc:world-name:${mode}:${seed}`, "My world"),
  );
  const [sfxEnabled, setSfxEnabled] = useState(() =>
    readStored("qc:sfx-enabled", "true") !== "false",
  );

  const skinRef = useRef(skin);
  skinRef.current = skin;

  const updateStorySave = useCallback((patch) => {
    setStorySave((current) => {
      const next = sanitizeStorySave({ ...current, ...patch });
      store(STORY_SAVE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const showStoryNotice = useCallback((message) => {
    setStoryNotice(message);
    clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setStoryNotice(""), 5000);
  }, []);

  const icons = useMemo(
    () =>
      getBlockIcons([
        ...HOTBAR,
        APPLE,
        STICK,
        WOODEN_PICKAXE,
        STONE_PICKAXE,
        IRON_PICKAXE,
        ECHO_SHARD,
        RESONANCE_LANTERN,
        COAL,
        RAW_IRON,
      ]),
    [],
  );
  const slots = useMemo(
    () =>
      mode === "survival" || mode === "story"
        ? inv.slice(0, 11)
        : HOTBAR.map((id) => ({ id, count: null })),
    [mode, inv],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const worldSave = mode === "story" ? null : readWorldSave(mode, seed);
    inventoryRef.current.restore(
      mode === "story"
        ? storySaveRef.current.inventory
        : worldSave?.inventory ?? [],
    );
    setInv(inventoryRef.current.snapshot());
    setSelected(0);
    setHud(null);
    setDead(false);
    setReady(false);
    setProgress(0);
    setActive(false);
    setError(null);
    setCraftingStation(null);
    setStoryStatus(null);
    setStoryNotice("");
    setStoryDialogue(null);
    setStoryChoiceOpen(false);
    setInventoryOpen(false);

    const engine = new Engine(canvas, {
      seed,
      mode,
      storyMode: mode === "story",
      storySave: storySaveRef.current,
      worldSave,
      sfxEnabled,
      skin: skinRef.current,
      inventory: inventoryRef.current,
      onProgress: setProgress,
      onReady: () => setReady(true),
      onLockChange: (isActive, isPointerLocked) => {
        setActive(isActive);
        setPointerLocked(isPointerLocked);
        if (isActive) setDead(false);
      },
      onStats: setStats,
      onSurvival: setHud,
      onInventory: () => {
        const snapshot = inventoryRef.current.snapshot();
        setInv(snapshot);
        if (mode === "story") updateStorySave({ inventory: snapshot });
        else engineRef.current?.scheduleWorldSave();
      },
      onWorldSave: (save) => {
        if (!save || mode === "story") return;
        store(getWorldSaveKey(mode, seed), JSON.stringify(save));
        setWorldRecords((current) => {
          const id = `${mode}:${seed}`;
          const record = createWorldRecord({
            id,
            name: readStored(`qc:world-name:${mode}:${seed}`, "My world"),
            mode,
            seed,
          });
          const next = [record, ...current.filter((entry) => entry.id !== id)].slice(0, 100);
          writeWorldRecords(next);
          return next;
        });
      },
      onCrafting: setCraftingStation,
      onStorySave: updateStorySave,
      onStoryStatus: setStoryStatus,
      onStoryDialogue: setStoryDialogue,
      onStoryChoice: setStoryChoiceOpen,
      onStoryNotice: showStoryNotice,
      onDeath: () => setDead(true),
    });
    engineRef.current = engine;
    engine.start().catch((err) => {
      console.error("QuarterCraft engine failed", err);
      setError(err?.message || "WebGL could not start in this browser.");
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [seed, mode, worldRevision, showStoryNotice, updateStorySave]);

  useEffect(
    () => () => {
      clearTimeout(noticeTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    engineRef.current?.setSkin(skin);
    store("qc:skin", skin);
  }, [skin, ready]);

  useEffect(() => {
    store("qc:mode", mode);
  }, [mode]);

  useEffect(() => {
    store("qc:sfx-enabled", String(sfxEnabled));
    setGlobalSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    engineRef.current?.setSlot(selected);
  }, [selected, ready]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.code === "KeyI" && ready && !storyDialogue && !storyChoiceOpen && !craftingStation) {
        event.preventDefault();
        setInventoryOpen((open) => {
          const next = !open;
          engineRef.current?.setActive(!next);
          if (next) {
            if (document.pointerLockElement) document.exitPointerLock?.();
          } else {
            engineRef.current?.requestLock();
          }
          return next;
        });
        return;
      }
      if (event.code === "Escape" && inventoryOpen) {
        setInventoryOpen(false);
        engineRef.current?.requestLock();
        return;
      }
      if (event.code === "Escape" && storyDialogue) {
        engineRef.current?.dismissStoryDialogue(false, false);
        return;
      }
      if (event.code === "Escape" && storyChoiceOpen) {
        engineRef.current?.closeStoryChoice(false);
        return;
      }
      if (event.code === "Escape" && craftingStation) {
        engineRef.current?.closeCrafting(false);
        return;
      }
      if (event.code in HOTKEY_MAP && HOTKEY_MAP[event.code] < slots.length) {
        setSelected(HOTKEY_MAP[event.code]);
      }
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
  }, [slots.length, craftingStation, storyChoiceOpen, storyDialogue, inventoryOpen, ready]);

  const handlePlay = useCallback(() => {
    engineRef.current?.requestLock();
  }, []);

  const handleNewWorld = useCallback(() => {
    if (mode === "story") {
      const next = createStorySave();
      store(STORY_SAVE_KEY, JSON.stringify(next));
      setStorySave(next);
      setSeed(STORY_WORLD_SEED);
      setWorldRevision((revision) => revision + 1);
      return;
    }
    const next = randomSeed();
    const nextName = `World ${worldRecords.filter((record) => record.mode === mode).length + 1}`;
    store(`qc:world-name:${mode}:${next}`, nextName);
    setWorldName(nextName);
    store(`qc:seed:${mode}`, String(next));
    setWorldRecords((current) => {
      const record = createWorldRecord({ id: `${mode}:${next}`, name: nextName, mode, seed: next });
      const nextRecords = [record, ...current.filter((entry) => entry.id !== record.id)].slice(0, 100);
      writeWorldRecords(nextRecords);
      return nextRecords;
    });
    setSeed(next);
  }, [mode, worldRecords]);

  const handleMode = useCallback((next) => {
    if (next === mode) return;
    if (document.pointerLockElement) document.exitPointerLock?.();
    setStoryDialogue(null);
    setStoryChoiceOpen(false);
    setStoryNotice("");
    if (next === "story") {
      setSeed(storySaveRef.current.seed);
      setWorldName("The Hollow Current");
    } else {
      const stored = Number.parseInt(readStored(`qc:seed:${next}`, ""), 10);
      const nextSeed = Number.isInteger(stored) ? stored : randomSeed();
      if (!Number.isInteger(stored)) store(`qc:seed:${next}`, String(nextSeed));
      setWorldName(readStored(`qc:world-name:${next}:${nextSeed}`, "My world"));
      setSeed(nextSeed);
    }
    setMode(next);
  }, [mode]);

  const handleRespawn = useCallback(() => {
    engineRef.current?.respawn();
    engineRef.current?.requestLock();
  }, []);

  const handleWorldName = useCallback((name) => {
    const nextName = name.slice(0, 32);
    setWorldName(nextName);
    if (mode !== "story") store(`qc:world-name:${mode}:${seed}`, nextName);
  }, [mode, seed]);

  const handleLoadWorld = useCallback((record) => {
    if (record.mode !== mode) setMode(record.mode);
    store(`qc:seed:${record.mode}`, String(record.seed));
    setWorldName(record.name);
    store(`qc:world-name:${record.mode}:${record.seed}`, record.name);
    setSeed(record.seed);
    setWorldRevision((revision) => revision + 1);
  }, [mode]);

  const handleDeleteWorld = useCallback((record) => {
    const next = worldRecords.filter((entry) => entry.id !== record.id);
    setWorldRecords(next);
    writeWorldRecords(next);
    if (record.mode === "story") return;
    window.localStorage.removeItem(getWorldSaveKey(record.mode, record.seed));
    window.localStorage.removeItem(`qc:world-name:${record.mode}:${record.seed}`);
  }, [worldRecords]);

  const handleMoveInventory = useCallback((fromIndex, toIndex) => {
    if (!inventoryRef.current?.move(fromIndex, toIndex)) return;
    const snapshot = inventoryRef.current.snapshot();
    setInv(snapshot);
    if (mode === "story") updateStorySave({ inventory: snapshot });
    else engineRef.current?.scheduleWorldSave();
  }, [mode, updateStorySave]);

  const handleCloseInventory = useCallback(() => {
    setInventoryOpen(false);
    engineRef.current?.requestLock();
  }, []);

  const handleExportWorld = useCallback(() => {
    if (mode === "story") {
      const blob = new Blob([JSON.stringify(storySave, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "quartercraft-story-save.json";
      anchor.click();
      URL.revokeObjectURL(url);
      return;
    }
    const state = engineRef.current?.exportWorldState();
    if (!state) return;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `quartercraft-${mode}-${seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }, [mode, seed, storySave]);

  const handleImportWorld = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      try {
        const save = JSON.parse(text);
        if (save?.version !== 1) throw new Error("Unsupported save format");
        if (mode === "story") {
          if (!save.seed || typeof save.stage !== "string") throw new Error("Not a Story save");
          const next = sanitizeStorySave(save);
          store(STORY_SAVE_KEY, JSON.stringify(next));
          setStorySave(next);
          setSeed(STORY_WORLD_SEED);
          setWorldRevision((revision) => revision + 1);
        } else {
          if (!Number.isInteger(save.seed) || save.mode !== mode) throw new Error("Not a save for this mode");
          store(`qc:seed:${mode}`, String(save.seed));
          store(getWorldSaveKey(mode, save.seed), JSON.stringify(save));
          setSeed(save.seed);
          setWorldRevision((revision) => revision + 1);
        }
      } catch (error) {
        window.alert(error?.message || "Could not read world save.");
      } finally {
        event.target.value = "";
      }
    });
  }, [mode]);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#0b0d09] select-none">
      <input
        ref={worldImportRef}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={handleImportWorld}
      />
      <canvas
        key={`${seed}-${mode}-${worldRevision}`}
        ref={canvasRef}
        className="absolute inset-0 block h-full w-full touch-none"
      />

      {(mode === "survival" || mode === "story") && ready && <SurvivalHud hud={hud} />}
      {mode === "story" && ready && (
        <StoryHud status={storyStatus} notice={storyNotice} />
      )}

      {ready && (
        <div className="pointer-events-none absolute inset-0 z-10">
          {/* crosshair */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 mix-blend-difference">
            <div className="relative h-6 w-6">
              <div className="absolute left-1/2 top-0 h-6 w-[2px] -translate-x-1/2 bg-white/85" />
              <div className="absolute top-1/2 left-0 h-[2px] w-6 -translate-y-1/2 bg-white/85" />
            </div>
          </div>

          {stats && (
            <div className="absolute left-2 top-2 flex flex-col gap-1 font-pixel text-[8px] leading-relaxed text-white/75 sm:left-4 sm:top-4 sm:text-[9px]">
              <span className="rounded-md border border-white/10 bg-[#07100d]/75 px-2 py-1.5 shadow-lg backdrop-blur-md">
                X {stats.x} · Y {stats.y} · Z {stats.z}
              </span>
              <span className="flex gap-1">
                <span className="rounded-md border border-white/10 bg-[#07100d]/75 px-2 py-1 shadow-lg backdrop-blur-md">{stats.fps} FPS</span>
                {stats.flying && (
                  <span className="rounded-md border border-white/15 bg-[#8ec94a]/90 px-2 py-1 text-[#0b0d09] shadow-lg">FLYING</span>
                )}
                {stats.inWater && (
                  <span className="rounded-md border border-white/15 bg-[#3d78c9]/90 px-2 py-1 text-white shadow-lg">SWIMMING</span>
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

      {!craftingStation && (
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
          onPlay={handlePlay}
          onNewWorld={handleNewWorld}
          onMode={handleMode}
          onSkin={setSkin}
          onRespawn={handleRespawn}
          onExportWorld={handleExportWorld}
          onImportWorld={() => worldImportRef.current?.click()}
          worldName={worldName}
          worldRecords={worldRecords}
          onWorldName={handleWorldName}
          onLoadWorld={handleLoadWorld}
          onDeleteWorld={handleDeleteWorld}
          sfxEnabled={sfxEnabled}
          onSfxEnabled={setSfxEnabled}
        />
      )}
      {inventoryOpen && (
        <InventoryPanel
          inventory={inv}
          icons={icons}
          onMove={handleMoveInventory}
          onClose={handleCloseInventory}
        />
      )}
      {craftingStation && (
        <CraftingPanel
          station={craftingStation}
          inventory={inv}
          icons={icons}
          canCraft={(id) => engineRef.current?.canCraft(id) ?? false}
          onCraft={(id) => engineRef.current?.craft(id)}
          onClose={() => engineRef.current?.closeCrafting()}
          storyMode={mode === "story"}
        />
      )}
      {storyDialogue && (
        <StoryDialogue
          dialogue={storyDialogue}
          onContinue={() => engineRef.current?.dismissStoryDialogue(true)}
          onClose={() => engineRef.current?.dismissStoryDialogue(false, false)}
        />
      )}
      {storyChoiceOpen && (
        <StoryChoice
          onChoose={(choice) => engineRef.current?.resolveStoryChoice(choice)}
          onClose={() => engineRef.current?.closeStoryChoice()}
        />
      )}
    </div>
  );
}