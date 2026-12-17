import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameSettings } from '../types/game';

interface StartOverlayProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onStart: () => void;
}

export const StartOverlay: React.FC<StartOverlayProps> = ({
  settings,
  onUpdateSettings,
  onStart,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-center bg-gradient-to-b from-slate-950/70 via-slate-950/45 to-slate-950/80 px-6">
      {/* Top-right clean audio mute toggle */}
      <button
        type="button"
        onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
        aria-label={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
        className="fixed top-4 right-4 flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-950/70 text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-300"
      >
        {settings.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
      </button>

      {/* Center Minimal Start Lockup */}
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <svg
          viewBox="0 0 360 72"
          className="mb-2 h-14 w-auto sm:h-16"
          aria-label="AR-7X Tactical Arena"
        >
          <path
            d="M12 14 L28 14 L28 18 L16 18 L16 54 L28 54 L28 58 L12 58 Z"
            fill="#22d3ee"
          />
          <path
            d="M348 14 L332 14 L332 18 L344 18 L344 54 L332 54 L332 58 L348 58 Z"
            fill="#22d3ee"
          />
          <text
            x="180"
            y="43"
            textAnchor="middle"
            fill="#f8fafc"
            fontFamily="Chakra Petch, sans-serif"
            fontWeight="700"
            fontSize="36"
            letterSpacing="6"
          >
            AR-7X
          </text>
          <text
            x="180"
            y="62"
            textAnchor="middle"
            fill="#94a3b8"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="600"
            fontSize="11"
            letterSpacing="4"
          >
            10-WAVE TACTICAL ARENA
          </text>
        </svg>

        <button
          type="button"
          onClick={onStart}
          className="mt-5 w-full max-w-xs rounded-lg border border-cyan-300/60 bg-cyan-400 px-8 py-4 font-display text-lg font-bold tracking-widest text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.35)] transition-transform duration-150 hover:bg-cyan-300 active:scale-[0.98]"
        >
          TAP TO PLAY
        </button>

        {/* Touch Sensitivity Slider */}
        <div className="mt-6 w-full max-w-xs rounded-lg border border-white/10 bg-slate-950/75 px-4 py-3">
          <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-300">
            <span>Touch Sensitivity</span>
            <span className="font-mono-hud text-cyan-300">{settings.sensitivity.toFixed(1)}x</span>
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
            aria-label="Touch Sensitivity"
            className="tactical-slider w-full"
          />
        </div>

        <p className="mt-5 text-xs text-slate-300/80">
          WASD / Stick Move · Mouse / Drag Aim · Click / Tap Fire · R Reload · Esc Pause
        </p>
      </div>
    </div>
  );
};
