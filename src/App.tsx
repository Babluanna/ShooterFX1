import { useCallback, useEffect, useRef, useState } from 'react';
import { SoundEngine } from './audio/soundEngine';
import { GameHud } from './components/GameHud';
import { HomeLobby } from './components/HomeLobby';
import { LoadingScreen } from './components/LoadingScreen';
import { PauseAndEndModal } from './components/PauseAndEndModal';
import { ArenaEngine } from './game/ArenaEngine';
import { WEAPON_CATALOG } from './game/weapons';
import {
  GameSettings,
  HudSnapshot,
  MapId,
  PlayerProgress,
  TouchInputState,
  WeaponId,
} from './types/game';

const SETTINGS_STORAGE_KEY = 'ar7x_arena_settings_v2';
const PROGRESS_STORAGE_KEY = 'ar7x_arena_progress_v1';

const INITIAL_HUD: HudSnapshot = {
  phase: 'loading',
  mapId: 'vault',
  weaponId: 'ar7x',
  hp: 100,
  maxHp: 100,
  shield: 100,
  maxShield: 100,
  wave: 1,
  totalWaves: 10,
  waveElapsedSec: 0,
  waveEnemiesAlive: 0,
  wavePhase: 'combat',
  intermissionSec: 0,
  ammoInMag: 30,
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
  healFlashTimer: 0,
  nearbyDoorPrompt: null,
  kills: 0,
  headshots: 0,
  creditsEarnedRun: 0,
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
        graphics:
          parsed.graphics === 'low' ||
          parsed.graphics === 'medium' ||
          parsed.graphics === 'high' ||
          parsed.graphics === 'ultra'
            ? parsed.graphics
            : 'high',
        selectedMap:
          parsed.selectedMap === 'vault' ||
          parsed.selectedMap === 'docks' ||
          parsed.selectedMap === 'atrium'
            ? parsed.selectedMap
            : 'vault',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    sensitivity: 1.0,
    muted: false,
    showTouchControls: true,
    graphics: 'high',
    selectedMap: 'vault',
  };
}

function loadInitialProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
      const unlocked = Array.isArray(parsed.unlockedWeapons)
        ? (parsed.unlockedWeapons.filter((id) => id in WEAPON_CATALOG) as WeaponId[])
        : (['ar7x'] as WeaponId[]);
      if (!unlocked.includes('ar7x')) unlocked.unshift('ar7x');
      const equipped =
        parsed.equippedWeapon && unlocked.includes(parsed.equippedWeapon)
          ? parsed.equippedWeapon
          : 'ar7x';
      return {
        credits: typeof parsed.credits === 'number' ? Math.max(0, parsed.credits) : 600,
        unlockedWeapons: unlocked,
        equippedWeapon: equipped,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    credits: 600,
    unlockedWeapons: ['ar7x'],
    equippedWeapon: 'ar7x',
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(() => loadInitialSettings());
  const [progress, setProgress] = useState<PlayerProgress>(() => loadInitialProgress());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const checkOrientation = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setIsPortraitMobile(coarse && window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const persistProgress = useCallback((next: PlayerProgress) => {
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const sound = new SoundEngine();
    sound.setMuted(settings.muted);
    soundRef.current = sound;

    let engine: ArenaEngine | null = null;
    try {
      engine = new ArenaEngine(
        container,
        sound,
        settings,
        progress.equippedWeapon,
        (snapshot) => {
          setHud(snapshot);
        },
        (earned) => {
          setProgress((prev) => {
            const next = { ...prev, credits: prev.credits + earned };
            persistProgress(next);
            return next;
          });
        },
      );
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

  const handleSelectMap = useCallback(
    (mapId: MapId) => {
      handleUpdateSettings({ ...settings, selectedMap: mapId });
    },
    [handleUpdateSettings, settings],
  );

  const handleBuyOrEquipWeapon = useCallback(
    (weaponId: WeaponId) => {
      soundRef.current?.unlock();
      const spec = WEAPON_CATALOG[weaponId];
      setProgress((prev) => {
        const owned = prev.unlockedWeapons.includes(weaponId);
        if (owned) {
          const next: PlayerProgress = { ...prev, equippedWeapon: weaponId };
          persistProgress(next);
          engineRef.current?.setWeapon(weaponId);
          return next;
        }
        if (prev.credits < spec.price) return prev;
        soundRef.current?.playStorePurchase();
        const next: PlayerProgress = {
          credits: prev.credits - spec.price,
          unlockedWeapons: [...prev.unlockedWeapons, weaponId],
          equippedWeapon: weaponId,
        };
        persistProgress(next);
        engineRef.current?.setWeapon(weaponId);
        return next;
      });
    },
    [persistProgress],
  );

  const handleDeploy = useCallback(async () => {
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
      // Fullscreen / orientation lock may be restricted
    }
    engineRef.current?.startNewGame();
  }, []);

  const handleReturnHome = useCallback(() => {
    engineRef.current?.returnHome();
  }, []);

  const handleTouchInput = useCallback((partial: Partial<TouchInputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  const handleLookDelta = useCallback((dx: number, dy: number) => {
    engineRef.current?.applyLookDelta(dx, dy);
  }, []);

  const handleLoadingComplete = useCallback(() => {
    engineRef.current?.finishLoading();
  }, []);

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#0b0f14]">
      {/* Isolated WebGL Canvas */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 px-6 text-center">
          <div className="max-w-sm rounded-xl border border-white/15 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-bold text-white">Graphics Unavailable</h2>
            <p className="mt-2 text-xs text-slate-300">{webglError}</p>
          </div>
        </div>
      )}

      {/* Badass Tactical Pre-Launch Loading Screen */}
      {!webglError && hud.phase === 'loading' && (
        <LoadingScreen onComplete={handleLoadingComplete} />
      )}

      {/* Main Home Lobby (Map Select, Graphics Quality & Weapon Store) */}
      {!webglError && hud.phase === 'home' && (
        <HomeLobby
          settings={settings}
          progress={progress}
          onUpdateSettings={handleUpdateSettings}
          onSelectMap={handleSelectMap}
          onBuyOrEquipWeapon={handleBuyOrEquipWeapon}
          onDeploy={handleDeploy}
        />
      )}

      {/* In-Game HUD */}
      {hud.phase === 'playing' && (
        <GameHud
          hud={hud}
          credits={progress.credits}
          showTouchControls={settings.showTouchControls}
          onPause={() => engineRef.current?.pauseGame()}
          onHome={handleReturnHome}
          onTouchInput={handleTouchInput}
          onLookDelta={handleLookDelta}
          onJump={() => engineRef.current?.triggerJump()}
          onReload={() => engineRef.current?.triggerReload()}
          onToggleAds={() => engineRef.current?.toggleAds()}
          onToggleCrouch={() => engineRef.current?.toggleCrouch()}
          onDoorInteract={() => engineRef.current?.triggerDoorInteract()}
        />
      )}

      {/* Pause / Victory / Game Over Modal */}
      <PauseAndEndModal
        hud={hud}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onResume={() => engineRef.current?.resumeGame()}
        onRestart={() => engineRef.current?.startNewGame()}
        onHome={handleReturnHome}
      />

      {isPortraitMobile && (
        <div className="pointer-events-none fixed bottom-2 left-1/2 z-40 -translate-x-1/2 rounded-md border border-white/15 bg-slate-950/85 px-3 py-1 text-[11px] font-medium text-cyan-200">
          Rotate device to landscape for full tactical view
        </div>
      )}
    </div>
  );
}
