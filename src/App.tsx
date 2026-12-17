import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine } from './audio/soundEngine';
import { GameHud } from './components/GameHud';
import { PauseAndEndModal } from './components/PauseAndEndModal';
import { StartOverlay } from './components/StartOverlay';
import { ArenaEngine } from './game/ArenaEngine';
import { GameSettings, HudSnapshot, TouchInputState } from './types/game';

const SETTINGS_STORAGE_KEY = 'ar7x_arena_settings_v1';

const INITIAL_HUD: HudSnapshot = {
  phase: 'start',
  hp: 100,
  maxHp: 100,
  shield: 85,
  maxShield: 100,
  wave: 1,
  totalWaves: 10,
  waveElapsedSec: 0,
  waveEnemiesAlive: 0,
  wavePhase: 'combat',
  intermissionSec: 0,
  ammoInMag: 30,
  ammoReserve: 90,
  magSize: 30,
  weaponName: 'AR-7X',
  isReloading: false,
  reloadProgress: 0,
  isAds: false,
  isCrouching: false,
  crosshairSpread: 0,
  hitMarkerTimer: 0,
  hitMarkerCrit: false,
  damageFlashTimer: 0,
  kills: 0,
  headshots: 0,
  totalElapsedSec: 0,
  pointerLocked: false,
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return {
        sensitivity: typeof parsed.sensitivity === 'number' ? parsed.sensitivity : 1.0,
        muted: Boolean(parsed.muted),
        showTouchControls:
          typeof parsed.showTouchControls === 'boolean' ? parsed.showTouchControls : true,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    sensitivity: 1.0,
    muted: false,
    showTouchControls: true,
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadInitialSettings());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Detect portrait orientation on small touch screens for gentle landscape nudge
  useEffect(() => {
    const checkOrientation = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setIsPortraitMobile(coarse && window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  // Initialize Three.js WebGL Arena Engine & Procedural Web Audio once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const sound = new SoundEngine();
    sound.setMuted(settings.muted);
    soundRef.current = sound;

    let engine: ArenaEngine | null = null;
    try {
      engine = new ArenaEngine(container, sound, settings, (snapshot) => {
        setHud(snapshot);
      });
      engineRef.current = engine;
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL initialization failed.');
    }

    return () => {
      engine?.dispose();
      sound.dispose();
      engineRef.current = null;
      soundRef.current = null;
    };
    // Mount once so React state updates never tear down WebGL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    setSettings(next);
    engineRef.current?.updateSettings(next);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleTapToPlay = useCallback(async () => {
    soundRef.current?.unlock();
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (o: 'landscape') => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
      }
    } catch {
      // Fullscreen / orientation lock may be restricted in desktop iframes
    }
    engineRef.current?.startNewGame();
  }, []);

  const handleTouchInput = useCallback((partial: Partial<TouchInputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleLookDelta = useCallback((dx: number, dy: number) => {
    engineRef.current?.applyLookDelta(dx, dy);
  }, []);

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#0b0f14]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 px-6 text-center">
          <div className="max-w-sm rounded-xl border border-white/15 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-bold text-white">Graphics Unavailable</h2>
            <p className="mt-2 text-xs text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* Start Screen Overlay */}
      {!webglError && hud.phase === 'start' && (
        <StartOverlay
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onStart={handleTapToPlay}
        />
      )}

      {/* Ultra-Clean In-Game Mobile & Desktop HUD */}
      {hud.phase === 'playing' && (
        <GameHud
          hud={hud}
          showTouchControls={settings.showTouchControls}
          onPause={() => engineRef.current?.pauseGame()}
          onTouchInput={handleTouchInput}
          onLookDelta={handleLookDelta}
          onJump={() => engineRef.current?.triggerJump()}
          onReload={() => engineRef.current?.triggerReload()}
          onToggleAds={() => engineRef.current?.toggleAds()}
          onToggleCrouch={() => engineRef.current?.toggleCrouch()}
        />
      )}

      {/* Pause / Victory / Game Over Modal */}
      <PauseAndEndModal
        hud={hud}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onResume={() => engineRef.current?.resumeGame()}
        onRestart={() => engineRef.current?.startNewGame()}
      />

      {/* Non-blocking subtle landscape nudge for portrait phones */}
      {isPortraitMobile && (
        <div className="pointer-events-none fixed bottom-2 left-1/2 z-40 -translate-x-1/2 rounded-md border border-white/15 bg-slate-950/85 px-3 py-1 text-[11px] font-medium text-cyan-200">
          Rotate device to landscape for full tactical view
        </div>
      )}
    </div>
  );
}
