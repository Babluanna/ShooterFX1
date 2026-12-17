export type GamePhase = 'start' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface HudSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  wave: number;
  totalWaves: number;
  waveElapsedSec: number;
  waveEnemiesAlive: number;
  wavePhase: 'combat' | 'intermission';
  intermissionSec: number;
  ammoInMag: number;
  ammoReserve: number;
  magSize: number;
  weaponName: string;
  isReloading: boolean;
  reloadProgress: number;
  isAds: boolean;
  isCrouching: boolean;
  crosshairSpread: number;
  hitMarkerTimer: number;
  hitMarkerCrit: boolean;
  damageFlashTimer: number;
  kills: number;
  headshots: number;
  totalElapsedSec: number;
  pointerLocked: boolean;
}

export interface GameSettings {
  sensitivity: number; // 0.4 to 2.5
  muted: boolean;
  showTouchControls: boolean;
}

export interface TouchInputState {
  moveX: number; // -1 to 1
  moveY: number; // -1 (back) to 1 (forward)
  firing: boolean;
  ads: boolean;
  crouching: boolean;
}
