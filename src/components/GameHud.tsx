import React, { useRef, useState } from 'react';
import { DoorOpen, Home, Settings } from 'lucide-react';
import { HudSnapshot, TouchInputState } from '../types/game';

interface GameHudProps {
  hud: HudSnapshot;
  credits: number;
  showTouchControls: boolean;
  onPause: () => void;
  onHome: () => void;
  onTouchInput: (partial: Partial<TouchInputState>) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onJump: () => void;
  onReload: () => void;
  onToggleAds: () => void;
  onToggleCrouch: () => void;
  onDoorInteract: () => void;
}

function formatTimer(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  credits,
  showTouchControls,
  onPause,
  onHome,
  onTouchInput,
  onLookDelta,
  onJump,
  onReload,
  onToggleAds,
  onToggleCrouch,
  onDoorInteract,
}) => {
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joyOffset, setJoyOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const lookPointerId = useRef<number | null>(null);
  const lastLookPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const maxJoyRadius = 42;

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoyOffset({ x: 0, y: 0 });
    onTouchInput({ moveX: 0, moveY: 0 });
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    let dx = clientX - joyOrigin.current.x;
    let dy = clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxJoyRadius) {
      dx = (dx / dist) * maxJoyRadius;
      dy = (dy / dist) * maxJoyRadius;
    }
    setJoyOffset({ x: dx, y: dy });
    onTouchInput({
      moveX: dx / maxJoyRadius,
      moveY: -dy / maxJoyRadius,
    });
  };

  const handleAimDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (hud.pointerLocked) return;
    if (lookPointerId.current !== null) return;
    lookPointerId.current = e.pointerId;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleAimMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lastLookPos.current.x;
    const dy = e.clientY - lastLookPos.current.y;
    lastLookPos.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleAimUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const shieldPct = Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100));
  const gapPx = Math.round(6 + hud.crosshairSpread * 14);
  const hitAlpha = Math.min(1, hud.hitMarkerTimer / 0.14);
  const dmgAlpha = Math.min(0.45, hud.damageFlashTimer * 1.6);
  const healAlpha = Math.min(0.38, hud.healFlashTimer * 0.9);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none">
      {/* Damage Vignette */}
      {dmgAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: `inset 0 0 90px rgba(239, 68, 68, ${dmgAlpha})`,
          }}
        />
      )}

      {/* Medkit Heal Vignette */}
      {healAlpha > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: `inset 0 0 85px rgba(16, 185, 129, ${healAlpha})`,
          }}
        />
      )}

      {/* Touch Drag Aim Surface (active when not pointer-locked) */}
      {!hud.pointerLocked && (
        <div
          onPointerDown={handleAimDown}
          onPointerMove={handleAimMove}
          onPointerUp={handleAimUp}
          onPointerCancel={handleAimUp}
          className="pointer-events-auto fixed inset-0"
        />
      )}

      {/* TOP-LEFT: Pause Gear + Home Button + HP & Shield Bars */}
      <div className="pointer-events-none fixed top-3 left-3 flex items-start gap-2 sm:top-4 sm:left-4">
        <button
          type="button"
          onClick={onPause}
          aria-label="Pause Game"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-slate-950/70 text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-300"
        >
          <Settings className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onHome}
          aria-label="Return Home"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-md border border-white/15 bg-slate-950/70 text-slate-200 transition-colors hover:border-amber-400/60 hover:text-amber-300"
        >
          <Home className="h-5 w-5" />
        </button>

        <div className="flex flex-col gap-1.5 rounded-md border border-white/10 bg-slate-950/60 px-3 py-2">
          <div className="flex items-center gap-2.5">
            <div className="h-2.5 w-28 overflow-hidden bg-slate-800/90 sm:w-40">
              <div
                className="h-full bg-gradient-to-r from-cyan-300 to-white transition-[width] duration-75"
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span className="font-mono-hud w-13 text-right text-xs font-semibold tracking-wide text-slate-100">
              HP {hud.hp}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="h-2 w-28 overflow-hidden bg-slate-800/90 sm:w-40">
              <div
                className="h-full bg-gradient-to-r from-sky-600 to-cyan-400 transition-[width] duration-75"
                style={{ width: `${shieldPct}%` }}
              />
            </div>
            <span className="font-mono-hud w-13 text-right text-[11px] font-medium tracking-wide text-cyan-200/90">
              SHD {hud.shield}
            </span>
          </div>
        </div>
      </div>

      {/* TOP-CENTER: WAVE Counter & Timer */}
      <div className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2">
        <div className="flex flex-col items-center rounded-b-lg border-x border-b border-white/15 bg-slate-950/75 px-5 py-1.5 sm:px-7">
          <span className="font-display text-sm font-bold tracking-widest text-slate-100 sm:text-base">
            WAVE {String(hud.wave).padStart(2, '0')} / {hud.totalWaves}
          </span>
          <span className="font-mono-hud text-xs text-slate-300">
            {hud.wavePhase === 'intermission'
              ? `NEXT WAVE ${Math.ceil(hud.intermissionSec)}s`
              : formatTimer(hud.waveElapsedSec)}
          </span>
        </div>
      </div>

      {/* TOP-RIGHT: Credits Balance */}
      <div className="pointer-events-none fixed top-3 right-3 sm:top-4 sm:right-4">
        <div className="flex h-11 items-center gap-1.5 rounded-md border border-amber-400/35 bg-slate-950/70 px-3">
          <span className="font-mono-hud text-sm font-bold text-amber-300">${credits}</span>
        </div>
      </div>

      {/* CENTER: Dynamic Cyan Crosshair + Hit Marker */}
      <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="relative h-16 w-16">
          <div className="absolute top-1/2 left-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_6px_rgba(34,211,238,0.9)]" />
          <div
            className="absolute left-1/2 h-2.5 w-0.5 -translate-x-1/2 bg-cyan-300/90"
            style={{ bottom: `calc(50% + ${gapPx}px)` }}
          />
          <div
            className="absolute left-1/2 h-2.5 w-0.5 -translate-x-1/2 bg-cyan-300/90"
            style={{ top: `calc(50% + ${gapPx}px)` }}
          />
          <div
            className="absolute top-1/2 h-0.5 w-2.5 -translate-y-1/2 bg-cyan-300/90"
            style={{ right: `calc(50% + ${gapPx}px)` }}
          />
          <div
            className="absolute top-1/2 h-0.5 w-2.5 -translate-y-1/2 bg-cyan-300/90"
            style={{ left: `calc(50% + ${gapPx}px)` }}
          />

          {hitAlpha > 0.02 && (
            <svg
              viewBox="0 0 40 40"
              className="absolute inset-0 h-full w-full"
              style={{ opacity: hitAlpha }}
            >
              <g
                stroke={hud.hitMarkerCrit ? '#f59e0b' : '#f8fafc'}
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <line x1="10" y1="10" x2="15" y2="15" />
                <line x1="30" y1="10" x2="25" y2="15" />
                <line x1="10" y1="30" x2="15" y2="25" />
                <line x1="30" y1="30" x2="25" y2="25" />
              </g>
            </svg>
          )}
        </div>
      </div>

      {/* Contextual Room Door Prompt (Tappable on Mobile + [E] on Desktop) */}
      {hud.nearbyDoorPrompt && (
        <div className="pointer-events-none fixed bottom-28 left-1/2 -translate-x-1/2 sm:bottom-24">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onDoorInteract();
            }}
            className="pointer-events-auto flex h-11 items-center gap-2 rounded-lg border border-amber-400/70 bg-slate-950/90 px-4 font-display text-xs font-bold tracking-widest text-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.3)] active:scale-95"
          >
            <DoorOpen className="h-4 w-4" />
            <span>[E] {hud.nearbyDoorPrompt}</span>
          </button>
        </div>
      )}

      {/* BOTTOM-LEFT: Virtual Joystick */}
      {showTouchControls && (
        <div
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          aria-label="Movement Joystick"
          className="pointer-events-auto fixed bottom-5 left-5 flex h-28 w-28 items-center justify-center rounded-full border border-white/25 bg-slate-950/25 sm:bottom-7 sm:left-7 sm:h-32 sm:w-32"
        >
          <span className="pointer-events-none absolute top-2 text-[10px] text-white/55">▲</span>
          <span className="pointer-events-none absolute bottom-2 text-[10px] text-white/55">▼</span>
          <span className="pointer-events-none absolute left-2.5 text-[10px] text-white/55">◀</span>
          <span className="pointer-events-none absolute right-2.5 text-[10px] text-white/55">▶</span>
          <div
            className="pointer-events-none h-11 w-11 rounded-full border border-white/60 bg-white/20 shadow-[0_0_12px_rgba(255,255,255,0.18)]"
            style={{
              transform: `translate3d(${joyOffset.x}px, ${joyOffset.y}px, 0)`,
            }}
          />
        </div>
      )}

      {/* BOTTOM-RIGHT: Action Buttons + Unlimited Ammo Readout */}
      <div className="pointer-events-none fixed right-4 bottom-4 flex items-end gap-4 sm:right-6 sm:bottom-6">
        <div className="flex flex-col items-end pr-1 pb-1">
          {hud.isReloading && (
            <div className="mb-1.5 h-1 w-24 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-cyan-400"
                style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
              />
            </div>
          )}
          <div className="font-mono-hud flex items-baseline gap-1 text-slate-100 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
            <span
              className={`text-2xl font-bold sm:text-3xl ${
                hud.ammoInMag <= Math.ceil(hud.magSize * 0.2) ? 'text-amber-400' : 'text-white'
              }`}
            >
              {hud.ammoInMag}
            </span>
            <span className="text-base font-semibold text-cyan-300">/ ∞</span>
          </div>
          <span className="font-display text-xs font-semibold tracking-widest text-slate-300">
            {hud.isReloading ? 'RELOADING' : hud.weaponName}
          </span>
        </div>

        {showTouchControls && (
          <div className="pointer-events-none relative h-44 w-40 sm:h-48 sm:w-44">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              aria-label="Jump"
              className="pointer-events-auto absolute top-0 right-0 flex h-12 w-12 items-center justify-center rounded-full border border-white/35 bg-slate-950/35 text-white active:scale-95 active:bg-cyan-400/30"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M12 19V5M5 12l7-7 7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleAds();
              }}
              aria-label="Aim Down Sights"
              className={`pointer-events-auto absolute top-8 left-4 flex h-12 w-12 items-center justify-center rounded-full border text-white active:scale-95 ${
                hud.isAds
                  ? 'border-cyan-300 bg-cyan-400/30 text-cyan-200'
                  : 'border-white/35 bg-slate-950/35'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9">
                <circle cx="12" cy="12" r="7" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" strokeLinecap="round" />
                <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              </svg>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onReload();
              }}
              aria-label="Reload"
              className="pointer-events-auto absolute top-16 right-0 flex h-12 w-12 items-center justify-center rounded-full border border-white/35 bg-slate-950/35 text-white active:scale-95 active:bg-cyan-400/30"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 0 0-15.5-6.3L3 8" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M3 12a9 9 0 0 0 15.5 6.3L21 16" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16 16h5v5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                onTouchInput({ firing: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onTouchInput({ firing: false });
              }}
              onPointerCancel={() => onTouchInput({ firing: false })}
              aria-label="Fire Weapon"
              className="pointer-events-auto absolute bottom-3 left-0 flex h-20 w-20 items-center justify-center rounded-full border-2 border-white/55 bg-slate-950/40 text-white shadow-[0_0_18px_rgba(34,211,238,0.18)] active:scale-95 active:border-cyan-300 active:bg-cyan-400/30"
            >
              <svg viewBox="0 0 24 24" className="h-8 w-8 -rotate-45" fill="currentColor">
                <path d="M7 19h10v-2H7v2zm1-3h8V9.5c0-2.5-1.7-4.8-4-5.5-2.3.7-4 3-4 5.5V16z" />
              </svg>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleCrouch();
              }}
              aria-label="Crouch"
              className={`pointer-events-auto absolute right-0 bottom-0 flex h-12 w-12 items-center justify-center rounded-full border text-white active:scale-95 ${
                hud.isCrouching
                  ? 'border-cyan-300 bg-cyan-400/30 text-cyan-200'
                  : 'border-white/35 bg-slate-950/35'
              }`}
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <circle cx="13" cy="5.5" r="2.2" />
                <path d="M10.5 9.5L8 14.5l3.5 1.5-1.5 4h2.5l1.8-4.8-2.8-1.3 1.4-2.4 2.6 1.5h2.5v-2h-2l-3.5-2.2a1.8 1.8 0 0 0-2.5.7z" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
