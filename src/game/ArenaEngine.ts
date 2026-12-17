import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from '../audio/soundEngine';
import { GamePhase, GameSettings, HudSnapshot, TouchInputState } from '../types/game';
import { ArenaBuildResult, buildArena, ObstacleBox } from './arenaBuilder';
import { createEnemyRig, createWeaponRig, EnemyRig, WeaponRig } from './models';
import { createProceduralTextures, ProceduralTextures } from './textures';

// Scratch objects pre-allocated outside the render loop (zero GC)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _raycaster = new THREE.Raycaster();
const _ndcCenter = new THREE.Vector2(0, 0);

interface EnemyEntity {
  id: number;
  variant: 'trooper' | 'enforcer';
  rig: EnemyRig;
  hp: number;
  maxHp: number;
  alive: boolean;
  deathTimer: number;
  hitFlashTimer: number;
  speed: number;
  state: 'advance' | 'strafe' | 'telegraph';
  strafeDir: number;
  strafeTimer: number;
  fireCooldown: number;
  telegraphTimer: number;
  muzzleFlashTimer: number;
  targetCover: THREE.Vector3 | null;
  walkPhase: number;
}

interface TracerBolt {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  velocity: THREE.Vector3;
}

interface ParticleSpark {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  maxLife: number;
  velocity: THREE.Vector3;
}

interface ShellCasing {
  mesh: THREE.Mesh;
  active: boolean;
  life: number;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
}

const TOTAL_WAVES = 10;
const MAG_SIZE = 30;
const RELOAD_DURATION = 1.4;
const FIRE_INTERVAL = 0.095;
const STAND_EYE_Y = 1.65;
const CROUCH_EYE_Y = 1.05;
const PLAYER_RADIUS = 0.48;

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ArenaEngine {
  private container: HTMLElement;
  private sound: SoundEngine;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextures;
  private arena: ArenaBuildResult;
  private weapon: WeaponRig;
  private envRT: THREE.WebGLRenderTarget;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;

  private phase: GamePhase = 'start';
  private settings: GameSettings = {
    sensitivity: 1.0,
    muted: false,
    showTouchControls: true,
  };

  private playerPos = new THREE.Vector3(0, STAND_EYE_Y, 16.5);
  private playerVelY = 0;
  private isGrounded = true;
  private yaw = 0;
  private pitch = 0;
  private eyeY = STAND_EYE_Y;
  private hp = 100;
  private maxHp = 100;
  private shield = 100;
  private maxShield = 100;
  private timeSinceHit = 10;

  private ammoInMag = MAG_SIZE;
  private ammoReserve = 90;
  private isReloading = false;
  private reloadTimer = 0;
  private fireCooldown = 0;
  private recoilPitch = 0;
  private recoilYaw = 0;
  private weaponRecoilZ = 0;
  private boltKick = 0;
  private muzzleFlashTimer = 0;
  private walkBobPhase = 0;

  private wave = 1;
  private wavePhase: 'combat' | 'intermission' = 'combat';
  private waveElapsedSec = 0;
  private totalElapsedSec = 0;
  private intermissionTimer = 0;
  private enemiesToSpawn = 0;
  private spawnTickTimer = 0;
  private nextEnemyId = 1;
  private kills = 0;
  private headshots = 0;

  private crosshairSpread = 0;
  private hitMarkerTimer = 0;
  private hitMarkerCrit = false;
  private damageFlashTimer = 0;
  private cameraShake = 0;
  private hitstopTimer = 0;
  private hudSyncTimer = 0;

  private keys: Record<string, boolean> = {};
  private mouseFiring = false;
  private mouseAds = false;
  private touchAdsToggle = false;
  private touchCrouchToggle = false;
  private touchInput: TouchInputState = {
    moveX: 0,
    moveY: 0,
    firing: false,
    ads: false,
    crouching: false,
  };
  private pointerLocked = false;

  private enemies: EnemyEntity[] = [];
  private tracers: TracerBolt[] = [];
  private sparks: ParticleSpark[] = [];
  private shells: ShellCasing[] = [];
  private tracerGeo: THREE.BoxGeometry;
  private playerTracerMat: THREE.MeshBasicMaterial;
  private enemyTracerMat: THREE.MeshBasicMaterial;
  private sparkGeo: THREE.BoxGeometry;
  private sparkCyanMat: THREE.MeshBasicMaterial;
  private sparkAmberMat: THREE.MeshBasicMaterial;
  private shellGeo: THREE.CylinderGeometry;
  private shellMat: THREE.MeshStandardMaterial;

  constructor(
    container: HTMLElement,
    sound: SoundEngine,
    initialSettings: GameSettings,
    onHudUpdate: (hud: HudSnapshot) => void,
  ) {
    this.container = container;
    this.sound = sound;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1b232d);
    this.scene.fog = new THREE.FogExp2(0x1b232d, 0.013);

    const aspect =
      (container.clientWidth || window.innerWidth) /
      Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(72, aspect, 0.06, 120);
    this.scene.add(this.camera);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xd4ecff, 0x2a333f, 1.2);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff2de, 2.35);
    keyLight.position.set(10, 22, 12);
    keyLight.castShadow = !this.isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 58;
    keyLight.shadow.camera.left = -24;
    keyLight.shadow.camera.right = 24;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.78);
    rimLight.position.set(-14, 10, -22);
    this.scene.add(rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.arena = buildArena(this.textures);
    this.scene.add(this.arena.group);

    this.weapon = createWeaponRig(this.textures);
    this.weapon.root.position.set(0.24, -0.22, -0.34);
    this.camera.add(this.weapon.root);

    // Pooled Tracers
    this.tracerGeo = new THREE.BoxGeometry(0.026, 0.026, 1.2);
    this.playerTracerMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
    this.enemyTracerMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(this.tracerGeo, this.playerTracerMat);
      m.visible = false;
      this.scene.add(m);
      this.tracers.push({
        mesh: m,
        active: false,
        life: 0,
        maxLife: 0.2,
        velocity: new THREE.Vector3(),
      });
    }

    // Pooled Impact Sparks
    this.sparkGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
    this.sparkCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.sparkAmberMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let i = 0; i < 40; i++) {
      const m = new THREE.Mesh(this.sparkGeo, this.sparkAmberMat);
      m.visible = false;
      this.scene.add(m);
      this.sparks.push({
        mesh: m,
        active: false,
        life: 0,
        maxLife: 0.3,
        velocity: new THREE.Vector3(),
      });
    }

    // Pooled Brass Shell Casings
    this.shellGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.032, 8);
    this.shellMat = new THREE.MeshStandardMaterial({
      color: 0xd9a441,
      roughness: 0.26,
      metalness: 0.92,
    });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.shellGeo, this.shellMat);
      m.visible = false;
      this.scene.add(m);
      this.shells.push({
        mesh: m,
        active: false,
        life: 0,
        velocity: new THREE.Vector3(),
        spin: new THREE.Vector3(),
      });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();
    this.lastTimestamp = performance.now();
    this.scheduleNextTick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.phase === 'playing') {
      e.preventDefault();
    }
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.pointerLocked) {
      this.mouseFiring = false;
      this.mouseAds = false;
    }
    this.emitHud();
  };

  private onWindowBlur = (): void => {
    this.keys = {};
    this.mouseFiring = false;
    this.mouseAds = false;
    this.touchInput.firing = false;
    this.touchInput.moveX = 0;
    this.touchInput.moveY = 0;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    this.keys[e.code] = true;

    if (e.code === 'Escape') {
      if (this.phase === 'playing') {
        this.pauseGame();
      } else if (this.phase === 'paused') {
        this.resumeGame();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'Space') {
      this.triggerJump();
    } else if (e.code === 'KeyR') {
      this.triggerReload();
    } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
      this.touchCrouchToggle = !this.touchCrouchToggle;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.phase !== 'playing' || !this.pointerLocked) return;
    const scale = 0.0021 * this.settings.sensitivity * (this.isAdsActive() ? 0.62 : 1.0);
    this.yaw -= e.movementX * scale;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - e.movementY * scale,
      -Math.PI * 0.44,
      Math.PI * 0.44,
    );
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.phase !== 'playing') return;
    if (e.target === this.renderer.domElement && !this.pointerLocked) {
      this.requestPointerLockSafe();
    }
    if (this.pointerLocked || e.target === this.renderer.domElement) {
      if (e.button === 0) this.mouseFiring = true;
      if (e.button === 2) this.mouseAds = true;
    }
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.mouseFiring = false;
    if (e.button === 2) this.mouseAds = false;
  };

  public requestPointerLockSafe(): void {
    try {
      if (window.matchMedia('(pointer: coarse)').matches) return;
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Ignore browser gesture restrictions
    }
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.sound.setMuted(next.muted);
  }

  public setTouchInput(partial: Partial<TouchInputState>): void {
    Object.assign(this.touchInput, partial);
  }

  public applyLookDelta(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    const scale = 0.0042 * this.settings.sensitivity * (this.isAdsActive() ? 0.62 : 1.0);
    this.yaw -= dx * scale;
    this.pitch = THREE.MathUtils.clamp(
      this.pitch - dy * scale,
      -Math.PI * 0.44,
      Math.PI * 0.44,
    );
  }

  public triggerJump(): void {
    if (this.phase !== 'playing') return;
    if (this.isGrounded) {
      this.playerVelY = 6.6;
      this.isGrounded = false;
      this.touchCrouchToggle = false;
    }
  }

  public triggerReload(): void {
    if (this.phase !== 'playing') return;
    if (this.isReloading || this.ammoInMag >= MAG_SIZE || this.ammoReserve <= 0) return;
    this.isReloading = true;
    this.reloadTimer = RELOAD_DURATION;
    this.touchAdsToggle = false;
    this.mouseAds = false;
    this.sound.playReloadSequence();
    this.emitHud();
  }

  public toggleAds(): void {
    if (this.phase !== 'playing') return;
    this.touchAdsToggle = !this.touchAdsToggle;
    this.emitHud();
  }

  public toggleCrouch(): void {
    if (this.phase !== 'playing') return;
    this.touchCrouchToggle = !this.touchCrouchToggle;
    this.emitHud();
  }

  public startNewGame(): void {
    this.clearEnemies();
    this.playerPos.set(0, STAND_EYE_Y, 16.5);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.yaw = 0;
    this.pitch = 0;
    this.eyeY = STAND_EYE_Y;

    this.hp = this.maxHp;
    this.shield = 85;
    this.timeSinceHit = 10;
    this.ammoInMag = MAG_SIZE;
    this.ammoReserve = 90;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.weaponRecoilZ = 0;
    this.boltKick = 0;
    this.touchAdsToggle = false;
    this.touchCrouchToggle = false;
    this.mouseAds = false;
    this.mouseFiring = false;

    this.wave = 1;
    this.kills = 0;
    this.headshots = 0;
    this.totalElapsedSec = 0;
    this.hitMarkerTimer = 0;
    this.damageFlashTimer = 0;

    this.phase = 'playing';
    this.sound.startMusic();
    this.beginWave(1);
    this.requestPointerLockSafe();
    this.emitHud();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.keys = {};
    this.mouseFiring = false;
    this.touchInput.firing = false;
    this.sound.setCombatIntensity(0.22);
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.sound.setCombatIntensity(this.wavePhase === 'combat' ? 0.92 : 0.3);
    this.requestPointerLockSafe();
    this.emitHud();
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    this.wavePhase = 'combat';
    this.waveElapsedSec = 0;
    this.enemiesToSpawn = 3 + waveNum * 2;
    this.spawnTickTimer = 0.25;
    this.sound.setCombatIntensity(Math.min(1, 0.72 + waveNum * 0.03));
    this.sound.playWaveCue('start');
  }

  private clearEnemies(): void {
    for (const e of this.enemies) {
      this.scene.remove(e.rig.root);
      e.rig.dispose();
    }
    this.enemies = [];
  }

  private spawnEnemy(): void {
    const spawns = this.arena.spawnPoints;
    const spawn = spawns[Math.floor(Math.random() * spawns.length)];
    const isEnforcer = this.wave >= 3 && Math.random() < Math.min(0.45, 0.14 + this.wave * 0.035);
    const variant: 'trooper' | 'enforcer' = isEnforcer ? 'enforcer' : 'trooper';
    const rig = createEnemyRig(variant, this.textures);
    rig.root.position.copy(spawn);
    rig.root.position.x += (Math.random() - 0.5) * 1.4;

    const enemyId = this.nextEnemyId++;
    rig.root.traverse((obj) => {
      obj.userData.enemyId = enemyId;
    });
    this.scene.add(rig.root);

    const cover =
      this.arena.coverPositions[Math.floor(Math.random() * this.arena.coverPositions.length)].clone();
    cover.x += (Math.random() - 0.5) * 1.6;

    const baseHp = variant === 'enforcer' ? 115 : 70;
    const scaledHp = Math.round(baseHp + this.wave * 6);

    this.enemies.push({
      id: enemyId,
      variant,
      rig,
      hp: scaledHp,
      maxHp: scaledHp,
      alive: true,
      deathTimer: 0,
      hitFlashTimer: 0,
      speed: variant === 'enforcer' ? 2.8 + this.wave * 0.08 : 3.5 + this.wave * 0.1,
      state: 'advance',
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.4 + Math.random() * 1.6,
      fireCooldown: 1.1 + Math.random() * 1.2,
      telegraphTimer: 0,
      muzzleFlashTimer: 0,
      targetCover: cover,
      walkPhase: Math.random() * Math.PI * 2,
    });
  }

  private isAdsActive(): boolean {
    return (this.mouseAds || this.touchAdsToggle || this.touchInput.ads) && !this.isReloading;
  }

  private isCrouchActive(): boolean {
    return (
      this.touchCrouchToggle ||
      this.touchInput.crouching ||
      Boolean(this.keys['KeyC']) ||
      Boolean(this.keys['ControlLeft'])
    );
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick(performance.now());
      });
    } else {
      this.frameId = requestAnimationFrame((now) => this.tick(now));
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(now: number): void {
    if (this.disposed) return;
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    // Subtle atmospheric dust drift in skylight shafts
    this.arena.dustMotes.rotation.y += dt * 0.018;

    if (this.phase === 'start') {
      this.updateStartCamera(now / 1000);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateEffects(dt * 0.25);
      } else {
        this.updatePlaying(dt);
        this.updateEffects(dt);
      }
    } else {
      this.updateEffects(dt * 0.5);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private updateStartCamera(elapsed: number): void {
    const angle = Math.sin(elapsed * 0.22) * 0.28;
    this.camera.position.set(Math.sin(elapsed * 0.18) * 3.8, 2.2, 16.0);
    _euler.set(-0.04, angle, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_euler);
    this.weapon.root.visible = false;
  }

  private updatePlaying(dt: number): void {
    this.weapon.root.visible = true;
    this.totalElapsedSec += dt;
    this.waveElapsedSec += dt;
    this.timeSinceHit += dt;

    if (this.timeSinceHit > 3.5 && this.shield < this.maxShield) {
      const regenRate = this.wavePhase === 'intermission' ? 24 : 11;
      this.shield = Math.min(this.maxShield, this.shield + regenRate * dt);
    }

    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.damageFlashTimer > 0) this.damageFlashTimer = Math.max(0, this.damageFlashTimer - dt);
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 6);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        const needed = MAG_SIZE - this.ammoInMag;
        const transfer = Math.min(needed, this.ammoReserve);
        this.ammoInMag += transfer;
        this.ammoReserve -= transfer;
      }
    }

    const crouching = this.isCrouchActive();
    const ads = this.isAdsActive();
    const targetEye = crouching ? CROUCH_EYE_Y : STAND_EYE_Y;
    this.eyeY = THREE.MathUtils.damp(this.eyeY, targetEye, 12, dt);

    let forwardIn =
      (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
      (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    let strafeIn =
      (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
      (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0);
    forwardIn = THREE.MathUtils.clamp(forwardIn + this.touchInput.moveY, -1, 1);
    strafeIn = THREE.MathUtils.clamp(strafeIn + this.touchInput.moveX, -1, 1);

    const moveMag = Math.hypot(forwardIn, strafeIn);
    if (moveMag > 1) {
      forwardIn /= moveMag;
      strafeIn /= moveMag;
    }

    const baseSpeed = crouching ? 3.8 : ads ? 4.4 : 6.8;
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const moveX = (-sinY * forwardIn + cosY * strafeIn) * baseSpeed * dt;
    const moveZ = (-cosY * forwardIn - sinY * strafeIn) * baseSpeed * dt;

    this.moveWithCollision(this.playerPos, moveX, moveZ, PLAYER_RADIUS);

    if (!this.isGrounded) {
      this.playerVelY -= 19.5 * dt;
      this.playerPos.y += this.playerVelY * dt;
      if (this.playerPos.y <= this.eyeY) {
        this.playerPos.y = this.eyeY;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    } else {
      this.playerPos.y = this.eyeY;
    }

    const wantFire = this.mouseFiring || this.touchInput.firing;
    if (wantFire && !this.isReloading && this.fireCooldown <= 0) {
      if (this.ammoInMag > 0) {
        this.firePlayerWeapon();
      } else if (this.ammoReserve > 0) {
        this.triggerReload();
      }
    }

    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, 14, dt);
    this.recoilYaw = THREE.MathUtils.damp(this.recoilYaw, 0, 14, dt);
    this.weaponRecoilZ = THREE.MathUtils.damp(this.weaponRecoilZ, 0, 18, dt);
    this.boltKick = THREE.MathUtils.damp(this.boltKick, 0, 26, dt);

    const targetSpread =
      (ads ? 0.15 : 1.0) * (moveMag * 0.65 + (crouching ? -0.2 : 0)) + this.weaponRecoilZ * 16;
    this.crosshairSpread = THREE.MathUtils.damp(
      this.crosshairSpread,
      Math.max(0, targetSpread),
      14,
      dt,
    );

    const targetFov = ads ? 50 : 72;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 14, dt);
      this.camera.updateProjectionMatrix();
    }

    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * 0.04 * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * 0.04 * this.cameraShake : 0;
    this.camera.position.set(
      this.playerPos.x + shakeX,
      this.playerPos.y + shakeY,
      this.playerPos.z,
    );
    _euler.set(
      THREE.MathUtils.clamp(this.pitch + this.recoilPitch, -Math.PI * 0.45, Math.PI * 0.45),
      this.yaw + this.recoilYaw,
      0,
      'YXZ',
    );
    this.camera.quaternion.setFromEuler(_euler);

    if (moveMag > 0.08 && this.isGrounded) {
      this.walkBobPhase += dt * (ads ? 6.5 : 10.5) * moveMag;
    }
    const bobX = Math.cos(this.walkBobPhase) * (ads ? 0.002 : 0.008) * moveMag;
    const bobY = Math.abs(Math.sin(this.walkBobPhase)) * (ads ? 0.002 : 0.01) * moveMag;

    const targetWepX = ads ? 0.0 : 0.23;
    const targetWepY = ads ? -0.098 : -0.215;
    const targetWepZ = ads ? -0.25 : -0.34;
    const reloadTilt = this.isReloading
      ? Math.sin((this.reloadTimer / RELOAD_DURATION) * Math.PI) * 0.65
      : 0;

    this.weapon.root.position.x = THREE.MathUtils.damp(
      this.weapon.root.position.x,
      targetWepX + bobX,
      16,
      dt,
    );
    this.weapon.root.position.y = THREE.MathUtils.damp(
      this.weapon.root.position.y,
      targetWepY - bobY - reloadTilt * 0.14,
      16,
      dt,
    );
    this.weapon.root.position.z = THREE.MathUtils.damp(
      this.weapon.root.position.z,
      targetWepZ + this.weaponRecoilZ,
      20,
      dt,
    );
    this.weapon.root.rotation.x = THREE.MathUtils.damp(
      this.weapon.root.rotation.x,
      this.weaponRecoilZ * 1.4 - reloadTilt * 0.42,
      18,
      dt,
    );
    this.weapon.root.rotation.z = THREE.MathUtils.damp(
      this.weapon.root.rotation.z,
      reloadTilt * 0.48,
      14,
      dt,
    );
    this.weapon.magazine.position.y = this.isReloading
      ? -0.07 - Math.sin((this.reloadTimer / RELOAD_DURATION) * Math.PI) * 0.18
      : -0.07;

    // Reciprocating Bolt Carrier motion
    this.weapon.boltCarrier.position.z = -0.06 + this.boltKick * 0.06;

    // Multi-fin volumetric muzzle flash fade
    const flashOpacity = this.muzzleFlashTimer > 0 ? Math.max(0, this.muzzleFlashTimer / 0.048) : 0;
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
    }
    for (const child of this.weapon.muzzleFlashGroup.children) {
      const m = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      m.opacity = flashOpacity;
    }
    this.weapon.muzzleLight.intensity = flashOpacity * 5.2;

    this.updateWavesAndEnemies(dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.05) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private firePlayerWeapon(): void {
    this.fireCooldown = FIRE_INTERVAL;
    this.ammoInMag -= 1;
    this.sound.playSuppressedShot();

    const ads = this.isAdsActive();
    this.recoilPitch += ads ? 0.01 : 0.017;
    this.recoilYaw += (Math.random() - 0.5) * (ads ? 0.005 : 0.01);
    this.weaponRecoilZ = 0.048;
    this.boltKick = 1.0;
    this.muzzleFlashTimer = 0.048;
    this.weapon.muzzleFlashGroup.rotation.z = Math.random() * Math.PI;

    this.spawnShellCasing();

    const spreadRad = ads ? 0.003 : 0.014;
    _ndcCenter.set((Math.random() - 0.5) * spreadRad, (Math.random() - 0.5) * spreadRad);
    _raycaster.setFromCamera(_ndcCenter, this.camera);
    _raycaster.far = 90;

    const targets: THREE.Object3D[] = [...this.arena.shootableMeshes];
    for (const e of this.enemies) {
      if (e.alive) targets.push(e.rig.root);
    }

    const hits = _raycaster.intersectObjects(targets, true);
    this.weapon.muzzlePoint.getWorldPosition(_v1);

    if (hits.length > 0) {
      const firstHit = hits[0];
      const hitEnemyId = firstHit.object.userData.enemyId as number | undefined;
      const hitZone = firstHit.object.userData.hitZone as string | undefined;

      this.spawnTracer(_v1, firstHit.point, true);

      if (hitEnemyId !== undefined) {
        const enemy = this.enemies.find((e) => e.id === hitEnemyId && e.alive);
        if (enemy) {
          const isHeadshot = hitZone === 'head';
          const dmg = isHeadshot ? 58 : 28;
          enemy.hp -= dmg;
          enemy.hitFlashTimer = 0.1;
          this.hitMarkerTimer = 0.16;
          this.hitMarkerCrit = isHeadshot;

          const killed = enemy.hp <= 0;
          if (killed) {
            enemy.alive = false;
            enemy.deathTimer = 0;
            this.kills += 1;
            if (isHeadshot) {
              this.headshots += 1;
              this.hitstopTimer = 0.035;
            }
          }
          this.sound.playHitMarker(isHeadshot, killed);
          this.sound.playImpact(
            enemy.variant === 'enforcer' ? 'metal' : 'shield',
            firstHit.distance,
          );
          this.spawnSparks(firstHit.point, isHeadshot ? 'amber' : 'cyan', killed ? 8 : 4);
        }
      } else {
        this.sound.playImpact('concrete', firstHit.distance);
        this.spawnSparks(firstHit.point, 'amber', 4);
      }
    } else {
      _v2.copy(_raycaster.ray.origin).addScaledVector(_raycaster.ray.direction, 50);
      this.spawnTracer(_v1, _v2, true);
    }

    if (this.ammoInMag === 0 && this.ammoReserve > 0) {
      this.triggerReload();
    }
    this.emitHud();
  }

  private spawnShellCasing(): void {
    const shell = this.shells.find((s) => !s.active);
    if (!shell) return;
    this.weapon.ejectionPoint.getWorldPosition(_v1);
    shell.active = true;
    shell.life = 0;
    shell.mesh.position.copy(_v1);
    shell.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);

    // Eject to the right & slightly upward relative to camera yaw
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const sideSpeed = 2.1 + Math.random() * 0.7;
    shell.velocity.set(
      cosY * sideSpeed + (Math.random() - 0.5) * 0.4,
      1.7 + Math.random() * 0.6,
      -sinY * sideSpeed + (Math.random() - 0.5) * 0.4,
    );
    shell.spin.set(14 + Math.random() * 10, 12 + Math.random() * 8, 16);
    shell.mesh.visible = true;
  }

  private updateWavesAndEnemies(dt: number): void {
    const aliveEnemies = this.enemies.filter((e) => e.alive);

    if (this.wavePhase === 'combat') {
      if (this.enemiesToSpawn > 0 && aliveEnemies.length < 6) {
        this.spawnTickTimer -= dt;
        if (this.spawnTickTimer <= 0) {
          this.spawnEnemy();
          this.enemiesToSpawn -= 1;
          this.spawnTickTimer = Math.max(0.65, 1.8 - this.wave * 0.1);
        }
      }

      if (this.enemiesToSpawn === 0 && aliveEnemies.length === 0) {
        if (this.wave >= TOTAL_WAVES) {
          this.phase = 'victory';
          this.sound.setCombatIntensity(0.2);
          this.sound.playWaveCue('clear');
          if (document.pointerLockElement) document.exitPointerLock?.();
          this.emitHud();
          return;
        }
        this.wavePhase = 'intermission';
        this.intermissionTimer = 4.0;
        this.ammoReserve = Math.min(120, this.ammoReserve + 60);
        this.sound.setCombatIntensity(0.26);
        this.sound.playWaveCue('clear');
        this.emitHud();
      }
    } else {
      this.intermissionTimer -= dt;
      if (this.intermissionTimer <= 0) {
        this.beginWave(this.wave + 1);
        this.emitHud();
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (!e.alive) {
        e.deathTimer += dt;
        e.rig.root.rotation.x = THREE.MathUtils.lerp(
          0,
          -Math.PI / 2,
          Math.min(1, e.deathTimer / 0.35),
        );
        e.rig.root.position.y = THREE.MathUtils.lerp(0, 0.15, Math.min(1, e.deathTimer / 0.35));
        if (e.deathTimer > 1.8) {
          this.scene.remove(e.rig.root);
          e.rig.dispose();
          this.enemies.splice(i, 1);
        }
        continue;
      }

      if (e.hitFlashTimer > 0) {
        e.hitFlashTimer -= dt;
        e.rig.bodyMat.emissive.setHex(0xffffff);
        e.rig.bodyMat.emissiveIntensity = 0.65;
      } else {
        e.rig.bodyMat.emissive.setHex(0x000000);
        e.rig.bodyMat.emissiveIntensity = 0;
      }

      if (e.muzzleFlashTimer > 0) {
        e.muzzleFlashTimer -= dt;
        (e.rig.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0,
          e.muzzleFlashTimer / 0.06,
        );
      } else {
        (e.rig.muzzleFlash.material as THREE.MeshBasicMaterial).opacity = 0;
      }

      const dxP = this.playerPos.x - e.rig.root.position.x;
      const dzP = this.playerPos.z - e.rig.root.position.z;
      const distToPlayer = Math.hypot(dxP, dzP);
      e.rig.root.rotation.y = Math.atan2(dxP, dzP);

      let moveVx = 0;
      let moveVz = 0;
      if (e.state === 'advance' && e.targetCover) {
        const cdx = e.targetCover.x - e.rig.root.position.x;
        const cdz = e.targetCover.z - e.rig.root.position.z;
        const cdist = Math.hypot(cdx, cdz);
        if (cdist > 1.2 && distToPlayer > 7.5) {
          moveVx = (cdx / cdist) * e.speed * dt;
          moveVz = (cdz / cdist) * e.speed * dt;
        } else {
          e.state = 'strafe';
        }
      } else if (e.state === 'strafe') {
        e.strafeTimer -= dt;
        if (e.strafeTimer <= 0) {
          e.strafeDir *= -1;
          e.strafeTimer = 1.2 + Math.random() * 1.6;
        }
        const nx = dxP / Math.max(0.01, distToPlayer);
        const nz = dzP / Math.max(0.01, distToPlayer);
        const closeFactor = distToPlayer > 14 ? 0.55 : distToPlayer < 6.5 ? -0.35 : 0;
        moveVx = (-nz * e.strafeDir * 0.68 + nx * closeFactor) * e.speed * dt;
        moveVz = (nx * e.strafeDir * 0.68 + nz * closeFactor) * e.speed * dt;
      }

      const prevX = e.rig.root.position.x;
      const prevZ = e.rig.root.position.z;
      this.moveWithCollision(e.rig.root.position, moveVx, moveVz, 0.48);
      const actualMoved = Math.hypot(e.rig.root.position.x - prevX, e.rig.root.position.z - prevZ);

      if (actualMoved > 0.002) {
        e.walkPhase += dt * 11;
        e.rig.leftLeg.rotation.x = Math.sin(e.walkPhase) * 0.55;
        e.rig.rightLeg.rotation.x = -Math.sin(e.walkPhase) * 0.55;
      } else {
        e.rig.leftLeg.rotation.x = THREE.MathUtils.damp(e.rig.leftLeg.rotation.x, 0, 10, dt);
        e.rig.rightLeg.rotation.x = THREE.MathUtils.damp(e.rig.rightLeg.rotation.x, 0, 10, dt);
      }

      if (e.state === 'telegraph') {
        e.telegraphTimer -= dt;
        e.rig.visorMat.emissiveIntensity = 4.6;
        if (e.telegraphTimer <= 0) {
          e.rig.visorMat.emissiveIntensity = 2.5;
          e.state = 'strafe';
          e.fireCooldown = Math.max(0.65, 1.7 - this.wave * 0.09) + Math.random() * 0.7;
          this.fireEnemyWeapon(e, distToPlayer);
        }
      } else {
        e.fireCooldown -= dt;
        if (e.fireCooldown <= 0 && distToPlayer < 34) {
          if (this.hasLineOfSight(e.rig.root.position, this.playerPos)) {
            e.state = 'telegraph';
            e.telegraphTimer = 0.34;
          } else {
            e.fireCooldown = 0.5;
          }
        }
      }
    }
  }

  private hasLineOfSight(fromGround: THREE.Vector3, toEye: THREE.Vector3): boolean {
    _v1.set(fromGround.x, 1.4, fromGround.z);
    _dir.subVectors(toEye, _v1);
    const dist = _dir.length();
    if (dist < 0.5) return true;
    _dir.divideScalar(dist);
    _raycaster.set(_v1, _dir);
    _raycaster.far = dist - 0.3;
    const obsHits = _raycaster.intersectObjects(this.arena.shootableMeshes, false);
    return obsHits.length === 0;
  }

  private fireEnemyWeapon(e: EnemyEntity, distToPlayer: number): void {
    e.muzzleFlashTimer = 0.06;
    this.sound.playEnemyShot(distToPlayer);

    e.rig.muzzlePoint.getWorldPosition(_v1);
    const accuracy = Math.min(0.74, 0.38 + this.wave * 0.036);
    const hitRoll =
      Math.random() < accuracy && this.hasLineOfSight(e.rig.root.position, this.playerPos);

    if (hitRoll) {
      _v2.copy(this.playerPos).add(_v3.set(0, -0.25, 0));
      this.spawnTracer(_v1, _v2, false);
      const dmg = e.variant === 'enforcer' ? 14 : 9;
      this.applyPlayerDamage(dmg);
    } else {
      _v2.copy(this.playerPos).add(
        _v3.set(
          (Math.random() - 0.5) * 2.2,
          (Math.random() - 0.5) * 1.1,
          (Math.random() - 0.5) * 2.2,
        ),
      );
      this.spawnTracer(_v1, _v2, false);
    }
  }

  private applyPlayerDamage(amount: number): void {
    this.timeSinceHit = 0;
    this.damageFlashTimer = 0.28;
    this.cameraShake = 1.0;

    let shieldBroken = false;
    let remaining = amount;
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, remaining);
      this.shield -= absorbed;
      remaining -= absorbed;
      if (this.shield <= 0) shieldBroken = true;
    }
    if (remaining > 0) {
      this.hp = Math.max(0, this.hp - remaining);
    }

    this.sound.playPlayerHit(shieldBroken);

    if (this.hp <= 0) {
      this.phase = 'gameover';
      this.sound.setCombatIntensity(0.18);
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
    this.emitHud();
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3, isPlayer: boolean): void {
    const bolt = this.tracers.find((t) => !t.active);
    if (!bolt) return;

    _dir.subVectors(end, start);
    const dist = _dir.length();
    if (dist < 0.1) return;
    _dir.divideScalar(dist);

    bolt.active = true;
    bolt.life = 0;
    const speed = isPlayer ? 135 : 72;
    bolt.maxLife = Math.min(0.25, dist / speed);
    bolt.velocity.copy(_dir).multiplyScalar(speed);
    bolt.mesh.material = isPlayer ? this.playerTracerMat : this.enemyTracerMat;
    bolt.mesh.position.copy(start).addScaledVector(_dir, 0.55);
    bolt.mesh.lookAt(end);
    bolt.mesh.visible = true;
  }

  private spawnSparks(pos: THREE.Vector3, color: 'cyan' | 'amber', count: number): void {
    let spawned = 0;
    for (const s of this.sparks) {
      if (s.active) continue;
      s.active = true;
      s.life = 0;
      s.maxLife = 0.22 + Math.random() * 0.16;
      s.mesh.material = color === 'cyan' ? this.sparkCyanMat : this.sparkAmberMat;
      s.mesh.position.copy(pos);
      s.velocity.set(
        (Math.random() - 0.5) * 6.5,
        Math.random() * 4.5 + 1.0,
        (Math.random() - 0.5) * 6.5,
      );
      s.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private updateEffects(dt: number): void {
    for (const t of this.tracers) {
      if (!t.active) continue;
      t.life += dt;
      t.mesh.position.addScaledVector(t.velocity, dt);
      if (t.life >= t.maxLife) {
        t.active = false;
        t.mesh.visible = false;
      }
    }

    for (const s of this.sparks) {
      if (!s.active) continue;
      s.life += dt;
      s.velocity.y -= 14 * dt;
      s.mesh.position.addScaledVector(s.velocity, dt);
      const scale = Math.max(0.01, 1 - s.life / s.maxLife);
      s.mesh.scale.setScalar(scale);
      if (s.life >= s.maxLife) {
        s.active = false;
        s.mesh.visible = false;
      }
    }

    for (const sh of this.shells) {
      if (!sh.active) continue;
      sh.life += dt;
      sh.velocity.y -= 12 * dt;
      sh.mesh.position.addScaledVector(sh.velocity, dt);
      sh.mesh.rotation.x += sh.spin.x * dt;
      sh.mesh.rotation.y += sh.spin.y * dt;
      sh.mesh.rotation.z += sh.spin.z * dt;
      if (sh.mesh.position.y <= 0.02) {
        sh.mesh.position.y = 0.02;
        sh.velocity.y *= -0.35;
        sh.velocity.x *= 0.6;
        sh.velocity.z *= 0.6;
      }
      if (sh.life >= 0.75) {
        sh.active = false;
        sh.mesh.visible = false;
      }
    }
  }

  private moveWithCollision(pos: THREE.Vector3, dx: number, dz: number, radius: number): void {
    const b = this.arena.bounds;
    const nx = THREE.MathUtils.clamp(pos.x + dx, b.minX + radius, b.maxX - radius);
    if (!this.collidesAny(nx, pos.z, radius, this.arena.obstacles)) {
      pos.x = nx;
    }
    const nz = THREE.MathUtils.clamp(pos.z + dz, b.minZ + radius, b.maxZ - radius);
    if (!this.collidesAny(pos.x, nz, radius, this.arena.obstacles)) {
      pos.z = nz;
    }
  }

  private collidesAny(x: number, z: number, radius: number, boxes: ObstacleBox[]): boolean {
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (
        x + radius > box.minX &&
        x - radius < box.maxX &&
        z + radius > box.minZ &&
        z - radius < box.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  private emitHud(): void {
    const aliveCount = this.enemies.filter((e) => e.alive).length + this.enemiesToSpawn;
    this.onHudUpdate({
      phase: this.phase,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      shield: Math.ceil(this.shield),
      maxShield: this.maxShield,
      wave: this.wave,
      totalWaves: TOTAL_WAVES,
      waveElapsedSec: this.waveElapsedSec,
      waveEnemiesAlive: aliveCount,
      wavePhase: this.wavePhase,
      intermissionSec: Math.max(0, this.intermissionTimer),
      ammoInMag: this.ammoInMag,
      ammoReserve: this.ammoReserve,
      magSize: MAG_SIZE,
      weaponName: 'AR-7X',
      isReloading: this.isReloading,
      reloadProgress: this.isReloading ? 1 - this.reloadTimer / RELOAD_DURATION : 0,
      isAds: this.isAdsActive(),
      isCrouching: this.isCrouchActive(),
      crosshairSpread: this.crosshairSpread,
      hitMarkerTimer: this.hitMarkerTimer,
      hitMarkerCrit: this.hitMarkerCrit,
      damageFlashTimer: this.damageFlashTimer,
      kills: this.kills,
      headshots: this.headshots,
      totalElapsedSec: this.totalElapsedSec,
      pointerLocked: this.pointerLocked,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();
    this.clearEnemies();
    this.weapon.dispose();
    this.arena.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.tracerGeo.dispose();
    this.playerTracerMat.dispose();
    this.enemyTracerMat.dispose();
    this.sparkGeo.dispose();
    this.sparkCyanMat.dispose();
    this.sparkAmberMat.dispose();
    this.shellGeo.dispose();
    this.shellMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
