import DeathOverlay from "./DeathOverlay";
import ErrorOverlay from "./ErrorOverlay";
import LoadingOverlay from "./LoadingOverlay";
import StartMenu from "./StartMenu";

export default function GameOverlay({
  error,
  dead,
  ready,
  active,
  progress,
  seed,
  mode,
  skin,
  hud,
  multiplayer,
  online,
  onWorld,
  onPlay,
  onNewWorld,
  onMode,
  onSkin,
  onRespawn,
}) {
  if (error) return <ErrorOverlay message={error} onRetry={onNewWorld} />;
  if (dead) return <DeathOverlay hud={hud} onRespawn={onRespawn} />;
  if (!ready) return <LoadingOverlay progress={progress} />;
  if (active) return null;

  return (
    <StartMenu
      mode={mode}
      skin={skin}
      seed={seed}
      multiplayer={multiplayer}
      online={online}
      onWorld={onWorld}
      onMode={onMode}
      onSkin={onSkin}
      onPlay={onPlay}
      onNewWorld={onNewWorld}
    />
  );
}