import * as THREE from 'three';
import { MapId } from '../types/game';
import { createMedkitMesh } from './models';
import { ProceduralTextures } from './textures';

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  disabled?: boolean;
}

export interface DoorEntity {
  id: string;
  pivot: THREE.Group;
  closedBox: ObstacleBox;
  isOpen: boolean;
  angle: number;
  targetAngle: number;
  openAngle: number;
  triggerPos: THREE.Vector3;
  meshes: THREE.Object3D[];
}

export interface MedkitEntity {
  id: string;
  group: THREE.Group;
  boxMesh: THREE.Group;
  position: THREE.Vector3;
  active: boolean;
  respawnTimer: number;
  dispose: () => void;
}

export interface MapLightingPreset {
  backgroundHex: number;
  fogHex: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  rimColor: number;
  rimIntensity: number;
}

export interface ArenaBuildResult {
  mapId: MapId;
  group: THREE.Group;
  obstacles: ObstacleBox[];
  doors: DoorEntity[];
  medkits: MedkitEntity[];
  spawnPoints: THREE.Vector3[];
  coverPositions: THREE.Vector3[];
  playerSpawn: THREE.Vector3;
  shootableMeshes: THREE.Object3D[];
  dustMotes: THREE.Points;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  lighting: MapLightingPreset;
  dispose: () => void;
}

function makeJerseyBarrierGeo(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const halfD = depth / 2;
  const topHalfD = depth * 0.34;
  const s = new THREE.Shape();
  s.moveTo(-halfD, 0);
  s.lineTo(halfD, 0);
  s.lineTo(halfD, height * 0.16);
  s.lineTo(topHalfD, height * 0.88);
  s.lineTo(topHalfD * 0.82, height);
  s.lineTo(-topHalfD * 0.82, height);
  s.lineTo(-topHalfD, height * 0.88);
  s.lineTo(-halfD, height * 0.16);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-width / 2, 0, 0);
  return geo;
}

export function buildMap(mapId: MapId, textures: ProceduralTextures): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ObstacleBox[] = [];
  const doors: DoorEntity[] = [];
  const medkits: MedkitEntity[] = [];
  const shootableMeshes: THREE.Object3D[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222933,
      roughnessMap: textures.gunMetalRoughness,
      roughness: 0.38,
      metalness: 0.74,
    }),
  );
  const barrierBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.barrierColor,
      roughness: 0.52,
      metalness: 0.14,
    }),
  );
  const barrierCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x353f4a,
      roughness: 0.38,
      metalness: 0.65,
    }),
  );
  const crateMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.crateColor,
      roughness: 0.48,
      metalness: 0.48,
    }),
  );
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodColor,
      roughness: 0.52,
      metalness: 0.1,
    }),
  );
  const vaultSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.vaultSteelColor,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );
  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 2.3,
      roughness: 0.2,
    }),
  );
  const amberGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.1,
      roughness: 0.2,
    }),
  );
  const magentaGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe879f9,
      emissive: 0xe879f9,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
  );
  const emeraldGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.9,
      roughness: 0.25,
    }),
  );

  const arenaW = 42;
  const arenaD = 48;
  const halfW = arenaW / 2;
  const halfD = arenaD / 2;

  const addBoxObstacle = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    collide = true,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    shootableMeshes.push(m);
    if (collide) {
      obstacles.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        height: h,
      });
    }
    return m;
  };

  const addJerseyBarrier = (x: number, z: number, width: number, rotY = 0) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    bGroup.rotation.y = rotY;
    const h = 1.28;
    const d = 0.74;

    const body = new THREE.Mesh(trackGeo(makeJerseyBarrierGeo(width, h, d)), barrierBodyMat);
    body.castShadow = true;
    body.receiveShadow = true;

    const foot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(width + 0.18, 0.14, d + 0.16)),
      barrierCapMat,
    );
    foot.position.y = 0.07;
    foot.castShadow = true;
    foot.receiveShadow = true;

    const beacon = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 0.05, d * 0.74)),
      mapId === 'vault' ? amberGlowMat : cyanGlowMat,
    );
    beacon.position.set(0, h - 0.16, 0);

    bGroup.add(foot, body, beacon);
    group.add(bGroup);
    shootableMeshes.push(body, foot);

    const rotated = Math.abs(Math.sin(rotY)) > 0.7;
    const halfX = (rotated ? d + 0.2 : width + 0.2) / 2;
    const halfZ = (rotated ? width + 0.2 : d + 0.2) / 2;
    obstacles.push({
      minX: x - halfX,
      maxX: x + halfX,
      minZ: z - halfZ,
      maxZ: z + halfZ,
      height: h,
    });
  };

  const addCrate = (x: number, z: number, size: number) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(x, 0, z);
    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(size, size, size)), crateMat);
    core.position.y = size / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    const lid = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(size + 0.08, 0.14, size + 0.08)),
      darkTrimMat,
    );
    lid.position.y = size - 0.07;
    cGroup.add(core, lid);
    group.add(cGroup);
    shootableMeshes.push(core, lid);
    obstacles.push({
      minX: x - size / 2 - 0.08,
      maxX: x + size / 2 + 0.08,
      minZ: z - size / 2 - 0.08,
      maxZ: z + size / 2 + 0.08,
      height: size,
    });
  };

  const addMedkit = (id: string, x: number, z: number) => {
    const mk = createMedkitMesh(textures);
    mk.group.position.set(x, 0, z);
    group.add(mk.group);
    medkits.push({
      id,
      group: mk.group,
      boxMesh: mk.boxMesh,
      position: new THREE.Vector3(x, 0, z),
      active: true,
      respawnTimer: 0,
      dispose: mk.dispose,
    });
  };

  // Builds a shoot-through & walk-in enclosed room with a hinged interactive door!
  const addRoomWithDoor = (opts: {
    id: string;
    cx: number;
    cz: number;
    w: number;
    d: number;
    h: number;
    facing: 'north' | 'south' | 'east' | 'west';
    wallMat: THREE.Material;
    doorMat: THREE.Material;
    withMedkit?: boolean;
  }) => {
    const { id, cx, cz, w, d, h, facing, wallMat, doorMat, withMedkit } = opts;
    const t = 0.32;
    const doorW = 1.95;
    const doorH = 2.65;

    // 3 solid walls
    if (facing !== 'north') addBoxObstacle(cx, 0, cz - d / 2 + t / 2, w, h, t, wallMat);
    if (facing !== 'south') addBoxObstacle(cx, 0, cz + d / 2 - t / 2, w, h, t, wallMat);
    if (facing !== 'west') addBoxObstacle(cx - w / 2 + t / 2, 0, cz, t, h, d, wallMat);
    if (facing !== 'east') addBoxObstacle(cx + w / 2 - t / 2, 0, cz, t, h, d, wallMat);

    // Roof cap
    addBoxObstacle(cx, h, cz, w + 0.1, 0.24, d + 0.1, darkTrimMat, false);

    // Front doorway wall (two jambs + lintel + hinged door)
    const isNS = facing === 'north' || facing === 'south';
    const wallSpan = isNS ? w : d;
    const sideLen = (wallSpan - doorW) / 2;

    let doorCenterX = cx;
    let doorCenterZ = cz;
    let doorRotY = 0;

    if (facing === 'south') {
      const fz = cz + d / 2 - t / 2;
      addBoxObstacle(cx - doorW / 2 - sideLen / 2, 0, fz, sideLen, h, t, wallMat);
      addBoxObstacle(cx + doorW / 2 + sideLen / 2, 0, fz, sideLen, h, t, wallMat);
      addBoxObstacle(cx, doorH, fz, doorW, h - doorH, t, wallMat, false);
      doorCenterX = cx;
      doorCenterZ = fz;
      doorRotY = 0;
    } else if (facing === 'north') {
      const fz = cz - d / 2 + t / 2;
      addBoxObstacle(cx - doorW / 2 - sideLen / 2, 0, fz, sideLen, h, t, wallMat);
      addBoxObstacle(cx + doorW / 2 + sideLen / 2, 0, fz, sideLen, h, t, wallMat);
      addBoxObstacle(cx, doorH, fz, doorW, h - doorH, t, wallMat, false);
      doorCenterX = cx;
      doorCenterZ = fz;
      doorRotY = Math.PI;
    } else if (facing === 'east') {
      const fx = cx + w / 2 - t / 2;
      addBoxObstacle(fx, 0, cz - doorW / 2 - sideLen / 2, t, h, sideLen, wallMat);
      addBoxObstacle(fx, 0, cz + doorW / 2 + sideLen / 2, t, h, sideLen, wallMat);
      addBoxObstacle(fx, doorH, cz, t, h - doorH, doorW, wallMat, false);
      doorCenterX = fx;
      doorCenterZ = cz;
      doorRotY = Math.PI / 2;
    } else {
      const fx = cx - w / 2 + t / 2;
      addBoxObstacle(fx, 0, cz - doorW / 2 - sideLen / 2, t, h, sideLen, wallMat);
      addBoxObstacle(fx, 0, cz + doorW / 2 + sideLen / 2, t, h, sideLen, wallMat);
      addBoxObstacle(fx, doorH, cz, t, h - doorH, doorW, wallMat, false);
      doorCenterX = fx;
      doorCenterZ = cz;
      doorRotY = -Math.PI / 2;
    }

    // Hinged door frame + pivot
    const doorFrameGroup = new THREE.Group();
    doorFrameGroup.position.set(doorCenterX, 0, doorCenterZ);
    doorFrameGroup.rotation.y = doorRotY;

    const pivot = new THREE.Group();
    pivot.position.set(-doorW / 2, 0, 0);

    const doorLeaf = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(doorW - 0.04, doorH - 0.04, 0.12)),
      doorMat,
    );
    doorLeaf.position.set(doorW / 2, doorH / 2, 0);
    doorLeaf.castShadow = true;
    doorLeaf.receiveShadow = true;

    const handleFront = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.05, 0.18)),
      amberGlowMat,
    );
    handleFront.position.set(doorW - 0.22, 1.12, 0);

    const statusStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.06, 0.42, 0.14)),
      emeraldGlowMat,
    );
    statusStrip.position.set(doorW - 0.22, 1.45, 0);

    pivot.add(doorLeaf, handleFront, statusStrip);
    doorFrameGroup.add(pivot);
    group.add(doorFrameGroup);

    const doorMeshes = [doorLeaf, handleFront];
    doorMeshes.forEach((m) => {
      m.userData.doorPassThrough = false;
      shootableMeshes.push(m);
    });

    const closedBox: ObstacleBox = isNS
      ? {
          minX: doorCenterX - doorW / 2,
          maxX: doorCenterX + doorW / 2,
          minZ: doorCenterZ - 0.22,
          maxZ: doorCenterZ + 0.22,
          height: doorH,
          disabled: false,
        }
      : {
          minX: doorCenterX - 0.22,
          maxX: doorCenterX + 0.22,
          minZ: doorCenterZ - doorW / 2,
          maxZ: doorCenterZ + doorW / 2,
          height: doorH,
          disabled: false,
        };
    obstacles.push(closedBox);

    doors.push({
      id,
      pivot,
      closedBox,
      isOpen: false,
      angle: 0,
      targetAngle: 0,
      openAngle: -1.62,
      triggerPos: new THREE.Vector3(doorCenterX, 1.2, doorCenterZ),
      meshes: doorMeshes,
    });

    if (withMedkit) {
      addMedkit(`med_${id}`, cx, cz);
    }
  };

  let lighting: MapLightingPreset;

  if (mapId === 'vault') {
    // ========================
    // MAP 1: VICE VAULT BANK
    // ========================
    lighting = {
      backgroundHex: 0x161210,
      fogHex: 0x1a1512,
      fogDensity: 0.011,
      hemiSky: 0xfff0d4,
      hemiGround: 0x3b2f26,
      hemiIntensity: 1.25,
      keyColor: 0xffdfab,
      keyIntensity: 2.35,
      rimColor: 0xf59e0b,
      rimIntensity: 0.85,
    };

    const marbleMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.marbleColor,
        roughnessMap: textures.marbleRoughness,
        roughness: 0.25,
        metalness: 0.12,
      }),
    );
    const bankWallMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xd6cfc2,
        roughnessMap: textures.wallRoughness,
        roughness: 0.5,
        metalness: 0.08,
      }),
    );
    const glassCounterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.28,
        roughness: 0.1,
        metalness: 0.4,
      }),
    );

    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(arenaW, arenaD)), marbleMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    const wallH = 10.5;
    addBoxObstacle(-halfW - 0.6, 0, 0, 1.2, wallH, arenaD + 2, bankWallMat, false);
    addBoxObstacle(halfW + 0.6, 0, 0, 1.2, wallH, arenaD + 2, bankWallMat, false);
    addBoxObstacle(0, 0, -halfD - 0.6, arenaW + 2, wallH, 1.2, vaultSteelMat, false);
    addBoxObstacle(0, 0, halfD + 0.6, arenaW + 2, wallH, 1.2, bankWallMat, false);

    // Ornate Ceiling Beams & Warm Bank Chandeliers
    const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(arenaW, arenaD)), bankWallMat);
    ceiling.position.y = wallH;
    ceiling.rotation.x = Math.PI / 2;
    group.add(ceiling);

    for (const cz of [-14, 0, 14]) {
      const fixture = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 0.3, 1.2)), amberGlowMat);
      fixture.position.set(0, wallH - 0.2, cz);
      group.add(fixture);
    }

    // Giant Circular Bank Vault Wheel Decoration on North Wall
    const vaultDoorRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(3.4, 0.42, 12, 36)),
      vaultSteelMat,
    );
    vaultDoorRing.position.set(0, 4.6, -halfD + 0.35);
    group.add(vaultDoorRing);
    const vaultDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.1, 3.1, 0.35, 32)),
      darkTrimMat,
    );
    vaultDisc.rotation.x = Math.PI / 2;
    vaultDisc.position.set(0, 4.6, -halfD + 0.22);
    group.add(vaultDisc);

    // Marble Pillars
    for (const [px, pz] of [
      [-6.8, -5],
      [6.8, -5],
      [-6.8, 7],
      [6.8, 7],
    ] as [number, number][]) {
      addBoxObstacle(px, 0, pz, 1.5, wallH, 1.5, marbleMat, true);
    }

    // Teller Counters (walnut base + bulletproof glass divider)
    for (const tx of [-5.2, 5.2]) {
      addBoxObstacle(tx, 0, 1.2, 4.4, 1.18, 0.85, woodMat, true);
      addBoxObstacle(tx, 1.18, 1.2, 4.2, 0.95, 0.08, glassCounterMat, false);
    }
    addBoxObstacle(0, 0, -9.5, 5.6, 1.25, 0.95, woodMat, true);

    // 4 Enclosed Rooms with Openable Doors + Medkits inside!
    addRoomWithDoor({
      id: 'vault_west_office',
      cx: -15.5,
      cz: 3.5,
      w: 6.4,
      d: 6.6,
      h: 3.9,
      facing: 'east',
      wallMat: bankWallMat,
      doorMat: woodMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'vault_east_security',
      cx: 15.5,
      cz: 3.5,
      w: 6.4,
      d: 6.6,
      h: 3.9,
      facing: 'west',
      wallMat: bankWallMat,
      doorMat: woodMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'vault_nw_chamber',
      cx: -13.5,
      cz: -14.5,
      w: 7.0,
      d: 6.4,
      h: 3.9,
      facing: 'south',
      wallMat: vaultSteelMat,
      doorMat: vaultSteelMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'vault_ne_chamber',
      cx: 13.5,
      cz: -14.5,
      w: 7.0,
      d: 6.4,
      h: 3.9,
      facing: 'south',
      wallMat: vaultSteelMat,
      doorMat: vaultSteelMat,
      withMedkit: true,
    });

    addCrate(-15, 13, 1.6);
    addCrate(15, 13, 1.6);
  } else if (mapId === 'docks') {
    // ===========================
    // MAP 2: NEON HARBOR DOCKS
    // ===========================
    lighting = {
      backgroundHex: 0x09111c,
      fogHex: 0x0c1624,
      fogDensity: 0.015,
      hemiSky: 0x4b77a8,
      hemiGround: 0x161f29,
      hemiIntensity: 1.05,
      keyColor: 0x9fd0ff,
      keyIntensity: 2.0,
      rimColor: 0xe879f9,
      rimIntensity: 0.95,
    };

    const asphaltMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.asphaltColor,
        roughnessMap: textures.asphaltRoughness,
        bumpMap: textures.asphaltBump,
        bumpScale: 0.02,
        roughness: 0.42,
        metalness: 0.25,
      }),
    );

    const makeContainerMat = (hex: number) =>
      trackMat(
        new THREE.MeshStandardMaterial({
          color: hex,
          map: textures.containerColor,
          bumpMap: textures.containerBump,
          bumpScale: 0.035,
          roughness: 0.48,
          metalness: 0.55,
        }),
      );

    const containerRed = makeContainerMat(0xb91c1c);
    const containerTeal = makeContainerMat(0x0f766e);
    const containerBlue = makeContainerMat(0x1d4ed8);
    const containerAmber = makeContainerMat(0xb45309);

    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(arenaW, arenaD)), asphaltMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    const wallH = 9.0;
    addBoxObstacle(-halfW - 0.6, 0, 0, 1.2, wallH, arenaD + 2, darkTrimMat, false);
    addBoxObstacle(halfW + 0.6, 0, 0, 1.2, wallH, arenaD + 2, darkTrimMat, false);
    addBoxObstacle(0, 0, -halfD - 0.6, arenaW + 2, wallH, 1.2, darkTrimMat, false);
    addBoxObstacle(0, 0, halfD + 0.6, arenaW + 2, wallH, 1.2, darkTrimMat, false);

    // Tall Harbor Light Towers with Neon Cyan / Magenta Flood Bars
    for (const [lx, lz, mat] of [
      [-18, -19, cyanGlowMat],
      [18, -19, magentaGlowMat],
      [-18, 16, magentaGlowMat],
      [18, 16, cyanGlowMat],
    ] as [number, number, THREE.Material][]) {
      addBoxObstacle(lx, 0, lz, 0.7, 9.5, 0.7, darkTrimMat, true);
      const lamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.4, 0.6)), mat);
      lamp.position.set(lx * 0.92, 9.4, lz * 0.92);
      group.add(lamp);
    }

    // Shipping Container Stacks (Double-stacked for authentic GTA docks feel!)
    const addContainer = (x: number, y: number, z: number, w: number, d: number, mat: THREE.Material) => {
      addBoxObstacle(x, y, z, w, 2.9, d, mat, y === 0);
    };

    addContainer(-5.5, 0, 5.5, 6.0, 2.5, containerRed);
    addContainer(-5.5, 2.9, 5.5, 6.0, 2.5, containerBlue);
    addContainer(5.8, 0, 5.0, 6.0, 2.5, containerTeal);
    addContainer(0, 0, -3.2, 2.5, 6.2, containerAmber);
    addContainer(-6.5, 0, -10.5, 6.0, 2.5, containerBlue);
    addContainer(6.5, 0, -10.5, 6.0, 2.5, containerRed);
    addContainer(6.5, 2.9, -10.5, 6.0, 2.5, containerTeal);

    addJerseyBarrier(0, 9.5, 4.4, 0);
    addJerseyBarrier(-10.5, -1.5, 3.6, Math.PI / 2);
    addJerseyBarrier(10.5, -1.5, 3.6, Math.PI / 2);

    // 4 Harbor Security Rooms / Walk-in Cargo Cabins with Openable Doors + Medkits
    addRoomWithDoor({
      id: 'docks_west_cabin',
      cx: -15.5,
      cz: 4.5,
      w: 6.2,
      d: 6.6,
      h: 3.6,
      facing: 'east',
      wallMat: containerTeal,
      doorMat: vaultSteelMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'docks_east_cabin',
      cx: 15.5,
      cz: 4.5,
      w: 6.2,
      d: 6.6,
      h: 3.6,
      facing: 'west',
      wallMat: containerBlue,
      doorMat: vaultSteelMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'docks_nw_depot',
      cx: -13.5,
      cz: -16.5,
      w: 6.8,
      d: 6.2,
      h: 3.6,
      facing: 'south',
      wallMat: containerAmber,
      doorMat: darkTrimMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'docks_ne_depot',
      cx: 13.5,
      cz: -16.5,
      w: 6.8,
      d: 6.2,
      h: 3.6,
      facing: 'south',
      wallMat: containerRed,
      doorMat: darkTrimMat,
      withMedkit: true,
    });

    addCrate(-13.5, 13.5, 1.7);
    addCrate(13.5, 13.5, 1.7);
  } else {
    // ===========================
    // MAP 3: METRO ATRIUM
    // ===========================
    lighting = {
      backgroundHex: 0x1b232d,
      fogHex: 0x1b232d,
      fogDensity: 0.012,
      hemiSky: 0xd4ecff,
      hemiGround: 0x2a333f,
      hemiIntensity: 1.25,
      keyColor: 0xfff2de,
      keyIntensity: 2.35,
      rimColor: 0x38bdf8,
      rimIntensity: 0.8,
    };

    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.floorColor,
        roughnessMap: textures.floorRoughness,
        roughness: 0.36,
        metalness: 0.34,
      }),
    );
    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: textures.wallColor,
        roughnessMap: textures.wallRoughness,
        roughness: 0.54,
        metalness: 0.2,
      }),
    );
    const skylightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xdbeafe,
        emissiveIntensity: 1.85,
        roughness: 0.12,
      }),
    );
    const shaftMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.lightShaft,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );

    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(arenaW, arenaD)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);
    shootableMeshes.push(floor);

    const wallH = 11.8;
    addBoxObstacle(-halfW - 0.6, 0, 0, 1.2, wallH, arenaD + 2, wallMat, false);
    addBoxObstacle(halfW + 0.6, 0, 0, 1.2, wallH, arenaD + 2, wallMat, false);
    addBoxObstacle(0, 0, -halfD - 0.6, arenaW + 2, wallH, 1.2, wallMat, false);
    addBoxObstacle(0, 0, halfD + 0.6, arenaW + 2, wallH, 1.2, wallMat, false);

    // Skylights + Volumetric Daylight Shafts
    for (const sz of [-12, 0, 12]) {
      const skylight = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 8.2)), skylightMat);
      skylight.position.set(0, wallH + 0.1, sz);
      skylight.rotation.x = Math.PI / 2;
      group.add(skylight);

      const shaft = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.5, 11.2)), shaftMat);
      shaft.position.set(-1.5, 6.2, sz);
      shaft.rotation.z = -0.22;
      group.add(shaft);
    }

    addJerseyBarrier(-4.2, 6.5, 4.4, 0);
    addJerseyBarrier(4.8, 7.2, 4.0, 0);
    addJerseyBarrier(0.2, 0.5, 5.0, 0);
    addJerseyBarrier(-6.8, -4.5, 4.0, Math.PI / 2);
    addJerseyBarrier(6.8, -4.5, 4.0, Math.PI / 2);
    addJerseyBarrier(0, -10.5, 5.2, 0);

    addCrate(-11.5, 11.5, 1.8);
    addCrate(11.5, 11.5, 1.8);

    // 3 Enclosed Armory / Control Rooms with Openable Doors + Medkits
    addRoomWithDoor({
      id: 'atrium_west_armory',
      cx: -15.8,
      cz: 2.5,
      w: 6.2,
      d: 6.6,
      h: 3.9,
      facing: 'east',
      wallMat,
      doorMat: vaultSteelMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'atrium_east_armory',
      cx: 15.8,
      cz: 2.5,
      w: 6.2,
      d: 6.6,
      h: 3.9,
      facing: 'west',
      wallMat,
      doorMat: vaultSteelMat,
      withMedkit: true,
    });
    addRoomWithDoor({
      id: 'atrium_north_control',
      cx: 0,
      cz: -17.2,
      w: 7.4,
      d: 6.2,
      h: 3.9,
      facing: 'south',
      wallMat,
      doorMat: vaultSteelMat,
      withMedkit: true,
    });
  }

  // Atmospheric Dust Motes
  const moteCount = 140;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 32;
    motePositions[i * 3 + 1] = 0.7 + Math.random() * 8.5;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 36;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = trackMat(
    new THREE.PointsMaterial({
      color: mapId === 'vault' ? 0xfef3c7 : 0xdbeafe,
      size: 0.075,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  group.add(dustMotes);

  const spawnPoints = [
    new THREE.Vector3(-8.5, 0, -21.2),
    new THREE.Vector3(8.5, 0, -21.2),
    new THREE.Vector3(0, 0, -21.4),
    new THREE.Vector3(-10.2, 0, -6.5),
    new THREE.Vector3(10.2, 0, -6.5),
    new THREE.Vector3(-9.5, 0, 10.5),
    new THREE.Vector3(9.5, 0, 10.5),
  ];

  const coverPositions = [
    new THREE.Vector3(-4.0, 0, 9.0),
    new THREE.Vector3(4.0, 0, 9.0),
    new THREE.Vector3(0, 0, 2.2),
    new THREE.Vector3(-8.5, 0, -2.5),
    new THREE.Vector3(8.5, 0, -2.5),
    new THREE.Vector3(-4.5, 0, -12.5),
    new THREE.Vector3(4.5, 0, -12.5),
  ];

  return {
    mapId,
    group,
    obstacles,
    doors,
    medkits,
    spawnPoints,
    coverPositions,
    playerSpawn: new THREE.Vector3(0, 1.65, 18.0),
    shootableMeshes,
    dustMotes,
    bounds: {
      minX: -halfW + 1.1,
      maxX: halfW - 1.1,
      minZ: -halfD + 1.1,
      maxZ: halfD - 1.1,
    },
    lighting,
    dispose: () => {
      medkits.forEach((mk) => mk.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
