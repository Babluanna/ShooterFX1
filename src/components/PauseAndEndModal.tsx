import React from 'react';
import { Home } from 'lucide-react';
import { GameSettings, GraphicsQuality, HudSnapshot } from '../types/game';

interface PauseAndEndModalProps {
  hud: HudSnapshot;
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
}

const GRAPHICS_LEVELS: { id: GraphicsQuality; label: string }[] = [
  { id: 'low', label: 'LOW' },
  { id: 'medium', label: 'MED' },
  { id: 'high', label: 'HIGH' },
  { id: 'ultra', label: 'ULTRA' },
];

function formatTotalTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const PauseAndEndModal: React.FC<PauseAndEndModalProps> = ({
  hud,
  settings,
  onUpdateSettings,
  onResume,
  onRestart,
  onHome,
}) => {
  if (hud.phase === 'loading' || hud.phase === 'home' || hud.phase === 'playing') return null;

  const isPaused = hud.phase === 'paused';
  const isVictory = hud.phase === 'victory';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/82 px-4">
      <div className="w-full max-w-sm rounded-xl border border-white/15 bg-slate-900/96 p-5 text-slate-100 shadow-2xl">
        <h2 className="font-display text-center text-2xl font-bold tracking-wider text-white">
          {isPaused ? 'PAUSED' : isVictory ? 'SECTOR CLEARED' : 'OPERATIVE DOWN'}
        </h2>

        <p className="mt-1 text-center text-xs text-slate-400">
          Wave {String(hud.wave).padStart(2, '0')} / {hud.totalWaves} · Time{' '}
          {formatTotalTime(hud.totalElapsedSec)}
        </p>

        {/* Combat Summary */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-white/10 bg-slate-950/75 p-3 text-center">
          <div>
            <div className="text-[11px] text-slate-400">Kills</div>
            <div className="font-mono-hud mt-0.5 text-base font-bold text-cyan-300">
              {hud.kills}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Headshots</div>
            <div className="font-mono-hud mt-0.5 text-base font-bold text-amber-300">
              {hud.headshots}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Earned</div>
            <div className="font-mono-hud mt-0.5 text-base font-bold text-emerald-400">
              +${hud.creditsEarnedRun}
            </div>
          </div>
        </div>

        {/* Settings Controls inside Pause */}
        {isPaused && (
          <div className="mt-3.5 space-y-3 rounded-lg border border-white/10 bg-slate-950/75 p-3">
            <div>
              <div className="mb-1.5 text-xs text-slate-300">Graphics Quality</div>
              <div className="grid grid-cols-4 gap-1.5">
                {GRAPHICS_LEVELS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onUpdateSettings({ ...settings, graphics: g.id })}
                    className={`h-8 rounded font-display text-[11px] font-bold tracking-wider ${
                      settings.graphics === g.id
                        ? 'bg-cyan-400 text-slate-950'
                        : 'border border-white/15 bg-slate-800 text-slate-200'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
                <span>Sensitivity</span>
                <span className="font-mono-hud text-cyan-300">
                  {settings.sensitivity.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={2.5}
                step={0.1}
                value={settings.sensitivity}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, sensitivity: parseFloat(e.target.value) })
                }
                className="tactical-slider w-full"
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Audio</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                className="rounded-md border border-white/15 bg-slate-800 px-3 py-1 font-medium text-slate-100 hover:border-cyan-400/50"
              >
                {settings.muted ? 'Muted' : 'Active'}
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Touch Controls</span>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    showTouchControls: !settings.showTouchControls,
                  })
                }
                className="rounded-md border border-white/15 bg-slate-800 px-3 py-1 font-medium text-slate-100 hover:border-cyan-400/50"
              >
                {settings.showTouchControls ? 'Visible' : 'Hidden'}
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2">
          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="w-full rounded-lg bg-cyan-400 py-3 font-display text-sm font-bold tracking-widest text-slate-950 transition-colors hover:bg-cyan-300"
            >
              RESUME
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className={`w-full rounded-lg py-3 font-display text-sm font-bold tracking-widest transition-colors ${
              isPaused
                ? 'border border-white/15 bg-slate-800 text-slate-200 hover:bg-slate-700'
                : 'bg-cyan-400 text-slate-950 hover:bg-cyan-300'
            }`}
          >
            {isPaused ? 'RESTART' : 'PLAY AGAIN'}
          </button>
          <button
            type="button"
            onClick={onHome}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-400/35 bg-slate-800/85 py-3 font-display text-sm font-bold tracking-widest text-amber-300 transition-colors hover:bg-slate-800"
          >
            <Home className="h-4 w-4" />
            HOME (MAPS &amp; STORE)
          </button>
        </div>
      </div>
    </div>
  );
};
