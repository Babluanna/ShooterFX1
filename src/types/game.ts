export type GamePhase = 'loading' | 'home' | 'playing' | 'paused' | 'victory' | 'gameover';

export type MapId = 'vault' | 'docks' | 'atrium';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type WeaponId = 'ar7x' | 'viper' | 'havoc' | 'valkyrie';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  role: string;
  price: number;
  damage: number;
  headshotMult: number;
  pellets: number;
  fireInterval: number;
  magSize: number;
  reloadDuration: number;
  hipSpread: number;
  adsSpread: number;
  adsFov: number;
  recoilPitch: number;
  recoilYaw: number;
}

export interface MapSpec {
  id: MapId;
  name: string;
  subtitle: string;
  timeOfDay: string;
  accentHex: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  mapId: MapId;
  weaponId: WeaponId;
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
  healFlashTimer: number;
  nearbyDoorPrompt: string | null;
  kills: number;
  headshots: number;
  creditsEarnedRun: number;
  totalElapsedSec: number;
  pointerLocked: boolean;
}

export interface GameSettings {
  sensitivity: number;
  muted: boolean;
  showTouchControls: boolean;
  graphics: GraphicsQuality;
  selectedMap: MapId;
}

export interface PlayerProgress {
  credits: number;
  unlockedWeapons: WeaponId[];
  equippedWeapon: WeaponId;
}

export interface TouchInputState {
  moveX: number;
  moveY: number;
  firing: boolean;
  ads: boolean;
  crouching: boolean;
}
