import React from 'react';
import {
  Crosshair,
  MapPin,
  Play,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MAP_LIST, WEAPON_LIST } from '../game/weapons';
import {
  GameSettings,
  GraphicsQuality,
  MapId,
  PlayerProgress,
  WeaponId,
} from '../types/game';

interface HomeLobbyProps {
  settings: GameSettings;
  progress: PlayerProgress;
  onUpdateSettings: (next: GameSettings) => void;
  onSelectMap: (mapId: MapId) => void;
  onBuyOrEquipWeapon: (weaponId: WeaponId) => void;
  onDeploy: () => void;
}

const GRAPHICS_OPTIONS: { id: GraphicsQuality; label: string }[] = [
  { id: 'low', label: 'LOW' },
  { id: 'medium', label: 'MED' },
  { id: 'high', label: 'HIGH' },
  { id: 'ultra', label: 'ULTRA' },
];

export const HomeLobby: React.FC<HomeLobbyProps> = ({
  settings,
  progress,
  onUpdateSettings,
  onSelectMap,
  onBuyOrEquipWeapon,
  onDeploy,
}) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-gradient-to-b from-slate-950/82 via-slate-950/58 to-slate-950/90 px-4 py-3 text-slate-100 sm:px-6 sm:py-5">
      {/* Top Header Bar */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-400/40 bg-slate-900/90 text-cyan-300">
            <Crosshair className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold tracking-[0.16em] text-white sm:text-2xl">
              SHOOTER<span className="text-cyan-400">FX</span>
            </h1>
            <p className="text-[11px] font-medium tracking-wider text-slate-300">
              PRO HEIST &amp; ARENA OPS · UNLIMITED AMMO
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Player Cash / Credits */}
          <div className="flex h-11 items-center gap-2 rounded-lg border border-amber-400/40 bg-slate-950/90 px-3.5">
            <span className="text-xs font-semibold tracking-wider text-amber-300">CREDITS</span>
            <span className="font-mono-hud text-base font-bold text-white">
              ${progress.credits}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
            aria-label={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-slate-950/90 text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-300"
          >
            {settings.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {/* Main Content Grid: Left = Map & Graphics, Right = Gun Store */}
      <main className="mx-auto my-3 grid w-full max-w-6xl gap-4 lg:grid-cols-12">
        {/* Left Column: Map Selection + Graphics + Sensitivity */}
        <section className="flex flex-col gap-3 rounded-xl border border-white/12 bg-slate-950/84 p-3.5 sm:p-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-sm font-bold tracking-widest text-white">
                SELECT OPERATION MAP
              </h2>
            </div>
            <span className="text-[11px] font-medium text-slate-400">3 REAL-TEXTURE MAPS</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
            {MAP_LIST.map((m) => {
              const selected = settings.selectedMap === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMap(m.id)}
                  className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                    selected
                      ? 'border-cyan-400 bg-cyan-950/45 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
                      : 'border-white/10 bg-slate-900/80 hover:border-white/25'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold tracking-wider text-white">
                      {m.name}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-950"
                      style={{ backgroundColor: m.accentHex }}
                    >
                      {m.timeOfDay.toUpperCase()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{m.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Graphics Quality & Sensitivity */}
          <div className="grid gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                <span>GRAPHICS QUALITY</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {GRAPHICS_OPTIONS.map((g) => {
                  const active = settings.graphics === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => onUpdateSettings({ ...settings, graphics: g.id })}
                      className={`h-10 rounded-md border font-display text-xs font-bold tracking-wider transition-colors ${
                        active
                          ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                          : 'border-white/15 bg-slate-900 text-slate-200 hover:border-white/30'
                      }`}
                    >
                      {g.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-300">
                <span>AIM SENSITIVITY</span>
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
                aria-label="Aim Sensitivity"
                className="tactical-slider w-full"
              />
            </div>
          </div>
        </section>

        {/* Right Column: Weapon Store */}
        <section className="flex flex-col gap-3 rounded-xl border border-white/12 bg-slate-950/84 p-3.5 sm:p-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-sm font-bold tracking-widest text-white">
                WEAPON STORE &amp; ARMORY
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-emerald-400">
              ∞ UNLIMITED RESERVE
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            {WEAPON_LIST.map((w) => {
              const owned = progress.unlockedWeapons.includes(w.id);
              const equipped = progress.equippedWeapon === w.id;
              const canAfford = progress.credits >= w.price;
              const burstDmg = w.damage * w.pellets;

              return (
                <div
                  key={w.id}
                  className={`flex flex-col justify-between rounded-lg border p-3 ${
                    equipped
                      ? 'border-cyan-400 bg-cyan-950/40'
                      : 'border-white/10 bg-slate-900/85'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-sm font-bold tracking-wider text-white">
                          {w.name}
                        </h3>
                        <p className="text-[11px] text-slate-400">{w.role}</p>
                      </div>
                      {equipped && (
                        <span className="flex items-center gap-1 rounded bg-cyan-400/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                          <ShieldCheck className="h-3 w-3" />
                          EQUIPPED
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 grid grid-cols-3 gap-1 text-[11px]">
                      <div className="rounded bg-slate-950/75 px-2 py-1">
                        <div className="text-slate-400">DMG</div>
                        <div className="font-mono-hud font-bold text-white">{burstDmg}</div>
                      </div>
                      <div className="rounded bg-slate-950/75 px-2 py-1">
                        <div className="text-slate-400">MAG</div>
                        <div className="font-mono-hud font-bold text-cyan-300">{w.magSize}/∞</div>
                      </div>
                      <div className="rounded bg-slate-950/75 px-2 py-1">
                        <div className="text-slate-400">RPM</div>
                        <div className="font-mono-hud font-bold text-amber-300">
                          {Math.round(60 / w.fireInterval)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!owned && !canAfford}
                    onClick={() => onBuyOrEquipWeapon(w.id)}
                    className={`mt-3 h-10 w-full rounded-md font-display text-xs font-bold tracking-widest transition-colors ${
                      equipped
                        ? 'cursor-default border border-cyan-400/40 bg-cyan-950/60 text-cyan-300'
                        : owned
                          ? 'bg-slate-100 text-slate-950 hover:bg-white'
                          : canAfford
                            ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                            : 'cursor-not-allowed border border-white/10 bg-slate-800/70 text-slate-500'
                    }`}
                  >
                    {equipped
                      ? 'ACTIVE LOADOUT'
                      : owned
                        ? 'EQUIP WEAPON'
                        : `BUY FOR $${w.price}`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Bottom Deploy Bar */}
      <footer className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 sm:flex-row">
        <p className="text-center text-xs text-slate-300/90 sm:text-left">
          WASD / Stick Move · Mouse / Drag Aim · E / Door Open Rooms · Walk over Green Medkits to Heal
        </p>

        <button
          type="button"
          onClick={onDeploy}
          className="flex h-13 w-full items-center justify-center gap-2.5 rounded-lg border border-cyan-300/70 bg-cyan-400 px-8 font-display text-base font-bold tracking-[0.2em] text-slate-950 shadow-[0_0_26px_rgba(34,211,238,0.35)] transition-transform hover:bg-cyan-300 active:scale-[0.98] sm:w-auto"
        >
          <Play className="h-5 w-5 fill-slate-950" />
          DEPLOY NOW
        </button>
      </footer>
    </div>
  );
};
