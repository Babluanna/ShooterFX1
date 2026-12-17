import React, { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const STAGES = [
  'COMPILING PBR MATERIALS & REFLECTIONS',
  'INITIALIZING BALLISTICS & SPATIAL AUDIO',
  'ARMING HOSTILE MERCENARY SQUADS',
  'TACTICAL ARENA READY',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 1450;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth ease-out curve
      const eased = 1 - Math.pow(1 - t, 2.2);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        window.setTimeout(onComplete, 160);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onComplete]);

  const stageIdx = Math.min(
    STAGES.length - 1,
    Math.floor((progress / 100) * STAGES.length),
  );

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#070b10] px-6 text-slate-100">
      {/* Subtle tactical grid lines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(34,211,238,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.12) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        {/* Tactical Reticle Crest */}
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-cyan-400/40 bg-slate-900/90 shadow-[0_0_40px_rgba(34,211,238,0.22)]">
          <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none">
            <circle cx="32" cy="32" r="22" stroke="#22d3ee" strokeWidth="2" strokeDasharray="10 6" />
            <circle cx="32" cy="32" r="9" stroke="#f59e0b" strokeWidth="2" />
            <path
              d="M32 4V14M32 50V60M4 32H14M50 32H60"
              stroke="#e2e8f0"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="32" cy="32" r="2.5" fill="#22d3ee" />
          </svg>
        </div>

        <h1 className="font-display text-4xl font-bold tracking-[0.22em] text-white sm:text-5xl">
          SHOOTER<span className="text-cyan-400">FX</span>
        </h1>
        <p className="mt-1.5 font-display text-xs font-semibold tracking-[0.34em] text-amber-400">
          PRO TACTICAL COMBAT ENGINE
        </p>

        {/* Progress Bar */}
        <div className="mt-8 w-full">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-widest text-slate-300">
            <span>{STAGES[stageIdx]}</span>
            <span className="font-mono-hud text-cyan-300">{progress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-sm border border-white/15 bg-slate-900 p-0.5">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-amber-400 transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
