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
  onPlay,
  onNewWorld,
  onMode,
  onSkin,
  onRespawn,
  onExportWorld,
  onImportWorld,
  worldName,
  worldRecords,
  onWorldName,
  onLoadWorld,
  onDeleteWorld,
  sfxEnabled,
  onSfxEnabled,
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
      onMode={onMode}
      onSkin={onSkin}
      onPlay={onPlay}
      onNewWorld={onNewWorld}
      onExportWorld={onExportWorld}
      onImportWorld={onImportWorld}
      worldName={worldName}
      worldRecords={worldRecords}
      onWorldName={onWorldName}
      onLoadWorld={onLoadWorld}
      onDeleteWorld={onDeleteWorld}
      sfxEnabled={sfxEnabled}
      onSfxEnabled={onSfxEnabled}
    />
  );
}