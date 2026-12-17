import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface ObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface ArenaBuildResult {
  group: THREE.Group;
  obstacles: ObstacleBox[];
  spawnPoints: THREE.Vector3[];
  coverPositions: THREE.Vector3[];
  shootableMeshes: THREE.Object3D[];
  dustMotes: THREE.Points;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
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

export function buildArena(textures: ProceduralTextures): ArenaBuildResult {
  const group = new THREE.Group();
  const obstacles: ObstacleBox[] = [];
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

  // Materials
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.floorColor,
      roughnessMap: textures.floorRoughness,
      roughness: 0.38,
      metalness: 0.32,
    }),
  );

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.wallColor,
      roughnessMap: textures.wallRoughness,
      roughness: 0.58,
      metalness: 0.18,
    }),
  );

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x242b34,
      roughnessMap: textures.gunMetalRoughness,
      roughness: 0.4,
      metalness: 0.72,
    }),
  );

  const pillarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbcc5cf,
      roughness: 0.52,
      metalness: 0.14,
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

  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
      emissiveIntensity: 2.4,
      roughness: 0.2,
    }),
  );

  const amberGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      roughness: 0.2,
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

  const glassRailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.2,
      roughness: 0.12,
      metalness: 0.35,
      depthWrite: false,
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

  const arenaW = 40;
  const arenaD = 46;
  const halfW = arenaW / 2;
  const halfD = arenaD / 2;
  const wallH = 11.8;

  // 1. Floor
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(arenaW, arenaD)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);
  shootableMeshes.push(floor);

  // 2. Perimeter Walls + Corner Chamfers
  const wallThickness = 1.2;
  const makeWall = (x: number, z: number, w: number, d: number, h = wallH) => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), wallMat);
    m.position.set(x, h / 2, z);
    m.receiveShadow = true;
    m.castShadow = true;
    group.add(m);
    shootableMeshes.push(m);
  };

  makeWall(-halfW - wallThickness / 2, 0, wallThickness, arenaD + 2);
  makeWall(halfW + wallThickness / 2, 0, wallThickness, arenaD + 2);
  makeWall(0, -halfD - wallThickness / 2, arenaW + 2, wallThickness);
  makeWall(0, halfD + wallThickness / 2, arenaW + 2, wallThickness);

  // Diagonal architectural corner walls
  for (const [cx, cz, ry] of [
    [-halfW + 1.4, -halfD + 1.4, Math.PI / 4],
    [halfW - 1.4, -halfD + 1.4, -Math.PI / 4],
    [-halfW + 1.4, halfD - 1.4, -Math.PI / 4],
    [halfW - 1.4, halfD - 1.4, Math.PI / 4],
  ] as [number, number, number][]) {
    const corner = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, wallH, 1.0)), darkTrimMat);
    corner.position.set(cx, wallH / 2, cz);
    corner.rotation.y = ry;
    group.add(corner);
    shootableMeshes.push(corner);
  }

  // Recessed glowing doorway alcoves (4 entry bays)
  const alcovePositions: [number, number, number][] = [
    [-10.5, -halfD + 0.15, 0],
    [10.5, -halfD + 0.15, 0],
    [-halfW + 0.15, -6, Math.PI / 2],
    [halfW - 0.15, -6, -Math.PI / 2],
  ];
  for (const [ax, az, rotY] of alcovePositions) {
    const alcove = new THREE.Group();
    alcove.position.set(ax, 0, az);
    alcove.rotation.y = rotY;

    const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 0.55, 0.78)), darkTrimMat);
    frameTop.position.set(0, 3.65, 0.25);
    const frameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 3.65, 0.78)), darkTrimMat);
    frameL.position.set(-2.05, 1.82, 0.25);
    const frameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 3.65, 0.78)), darkTrimMat);
    frameR.position.set(2.05, 1.82, 0.25);
    const recessBack = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.6, 3.4)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0e141b, roughness: 0.9 })),
    );
    recessBack.position.set(0, 1.7, 0.02);

    const stripL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.9, 0.08)), cyanGlowMat);
    stripL.position.set(-1.74, 1.82, 0.58);
    const stripR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 2.9, 0.08)), cyanGlowMat);
    stripR.position.set(1.74, 1.82, 0.58);
    const headerBeacon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.08, 0.1)), amberGlowMat);
    headerBeacon.position.set(0, 3.65, 0.65);

    alcove.add(frameTop, frameL, frameR, recessBack, stripL, stripR, headerBeacon);
    group.add(alcove);
  }

  // Upper Catwalk Mezzanine around all 4 sides + railing stanchions
  const makeCatwalk = (
    x: number,
    z: number,
    w: number,
    d: number,
    railOffsetX: number,
    railOffsetZ: number,
  ) => {
    const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.38, d)), darkTrimMat);
    deck.position.set(x, 4.65, z);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);
    shootableMeshes.push(deck);

    const isX = w > d;
    const ledLen = Math.max(w, d) - 2.4;
    const led = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(isX ? ledLen : 0.12, 0.08, isX ? 0.12 : ledLen)),
      cyanGlowMat,
    );
    led.position.set(x + railOffsetX * 0.88, 4.44, z + railOffsetZ * 0.88);
    group.add(led);

    const railW = isX ? w : 0.08;
    const railD = isX ? 0.08 : d;
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(railW, 0.08, railD)), darkTrimMat);
    topBar.position.set(x + railOffsetX, 5.82, z + railOffsetZ);
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(railW, 0.94, railD)), glassRailMat);
    glass.position.set(x + railOffsetX, 5.3, z + railOffsetZ);
    group.add(topBar, glass);

    // Railing stanchion posts
    const span = isX ? w - 4 : d - 4;
    const postCount = Math.floor(span / 4.5);
    const postGeo = trackGeo(new THREE.BoxGeometry(0.1, 1.0, 0.1));
    for (let i = 0; i <= postCount; i++) {
      const offset = -span / 2 + i * (span / Math.max(1, postCount));
      const post = new THREE.Mesh(postGeo, darkTrimMat);
      post.position.set(
        x + railOffsetX + (isX ? offset : 0),
        5.32,
        z + railOffsetZ + (isX ? 0 : offset),
      );
      group.add(post);
    }
  };

  makeCatwalk(0, -halfD + 1.8, arenaW, 3.6, 0, 1.72);
  makeCatwalk(0, halfD - 1.8, arenaW, 3.6, 0, -1.72);
  makeCatwalk(-halfW + 1.8, 0, 3.6, arenaD - 7.2, 1.72, 0);
  makeCatwalk(halfW - 1.8, 0, 3.6, arenaD - 7.2, -1.72, 0);

  // Angled Architectural Concrete/Composite Buttress Ribs + Overhead Trusses
  const ribZPositions = [-16, -5.5, 5.5, 16];
  for (const rz of ribZPositions) {
    for (const side of [-1, 1]) {
      const rib = new THREE.Group();
      rib.position.set(side * (halfW - 1.2), 0, rz);

      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 4.65, 1.35)), darkTrimMat);
      base.position.set(side * 0.3, 2.32, 0);
      base.castShadow = true;
      base.receiveShadow = true;

      const angled = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 7.8, 1.2)), pillarMat);
      angled.position.set(-side * 1.15, 8.1, 0);
      angled.rotation.z = side * 0.24;
      angled.castShadow = true;
      angled.receiveShadow = true;

      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, 2.6, 0.14)),
        Math.abs(rz) > 10 ? amberGlowMat : cyanGlowMat,
      );
      strip.position.set(-side * 0.54, 2.4, 0);

      // Vertical conduit pipe beside pillar
      const conduit = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 8)), darkTrimMat);
      conduit.position.set(-side * 0.45, 2.3, 0.65);

      rib.add(base, angled, strip, conduit);
      group.add(rib);
      shootableMeshes.push(base, angled);

      obstacles.push({
        minX: side * (halfW - 1.2) + side * 0.3 - 0.92,
        maxX: side * (halfW - 1.2) + side * 0.3 + 0.92,
        minZ: rz - 0.78,
        maxZ: rz + 0.78,
        height: 4.65,
      });
    }

    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(arenaW - 6, 0.95, 1.15)), pillarMat);
    beam.position.set(0, wallH - 0.45, rz);
    group.add(beam);
  }

  // Skylight Ceiling Bays + Volumetric Light Shafts
  const leftRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 0.75, arenaD)), pillarMat);
  leftRoof.position.set(-halfW + 5.4, wallH, 0);
  const rightRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 0.75, arenaD)), pillarMat);
  rightRoof.position.set(halfW - 5.4, wallH, 0);
  group.add(leftRoof, rightRoof);

  for (const sz of [-11, 0, 11]) {
    const skylight = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 8.2)), skylightMat);
    skylight.position.set(0, wallH + 0.15, sz);
    skylight.rotation.x = Math.PI / 2;
    group.add(skylight);

    const skyFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 0.65, 1.25)), darkTrimMat);
    skyFrame.position.set(0, wallH - 0.12, sz - 4.7);
    group.add(skyFrame);

    // Angled soft volumetric daylight shaft descending into atrium
    const shaft = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.5, 11.2)), shaftMat);
    shaft.position.set(-1.5, 6.2, sz);
    shaft.rotation.z = -0.22;
    group.add(shaft);
  }

  // 3. Sculpted Chamfered Tactical Barriers (Jersey-style ExtrudeGeometry)
  const addBarrier = (x: number, z: number, width: number, rotY = 0) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);
    bGroup.rotation.y = rotY;

    const h = 1.28;
    const d = 0.74;

    const body = new THREE.Mesh(trackGeo(makeJerseyBarrierGeo(width, h, d)), barrierBodyMat);
    body.castShadow = true;
    body.receiveShadow = true;

    const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.18, 0.14, d + 0.16)), barrierCapMat);
    foot.position.y = 0.07;
    foot.castShadow = true;
    foot.receiveShadow = true;

    const endL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, h * 0.92, d * 0.85)), barrierCapMat);
    endL.position.set(-width / 2 + 0.04, (h * 0.92) / 2, 0);
    const endR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, h * 0.92, d * 0.85)), barrierCapMat);
    endR.position.set(width / 2 - 0.04, (h * 0.92) / 2, 0);

    const beacon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.05, d * 0.74)), cyanGlowMat);
    beacon.position.set(0, h - 0.16, 0);

    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(width + 0.9, d + 0.9)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: textures.contactShadow,
          transparent: true,
          opacity: 0.36,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.012;

    bGroup.add(shadowPlane, foot, body, endL, endR, beacon);
    group.add(bGroup);
    shootableMeshes.push(body, foot, endL, endR);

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

  addBarrier(-4.2, 6.5, 4.6, 0);
  addBarrier(4.8, 7.2, 4.2, 0);
  addBarrier(0.2, 0.5, 5.2, 0);
  addBarrier(-7.6, -2.5, 4.0, Math.PI / 2);
  addBarrier(7.6, -2.5, 4.0, Math.PI / 2);
  addBarrier(-4.8, -8.8, 4.6, 0);
  addBarrier(5.0, -8.8, 4.6, 0);
  addBarrier(0, -15.0, 5.4, 0);

  // 4. Composite Cargo Crates
  const addCrate = (x: number, z: number, size: number) => {
    const cGroup = new THREE.Group();
    cGroup.position.set(x, 0, z);

    const core = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(size, size, size)), crateMat);
    core.position.y = size / 2;
    core.castShadow = true;
    core.receiveShadow = true;

    const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(size + 0.08, 0.14, size + 0.08)), darkTrimMat);
    lid.position.y = size - 0.07;

    const baseRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(size + 0.08, 0.14, size + 0.08)), darkTrimMat);
    baseRim.position.y = 0.07;

    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(size * 1.45, size * 1.45)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: textures.contactShadow,
          transparent: true,
          opacity: 0.45,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.015;

    cGroup.add(core, lid, baseRim, shadowPlane);
    group.add(cGroup);
    shootableMeshes.push(core, lid, baseRim);

    obstacles.push({
      minX: x - size / 2 - 0.08,
      maxX: x + size / 2 + 0.08,
      minZ: z - size / 2 - 0.08,
      maxZ: z + size / 2 + 0.08,
      height: size,
    });
  };

  addCrate(-13.8, 10.5, 1.85);
  addCrate(-13.8, 8.2, 1.45);
  addCrate(13.8, 9.8, 1.85);
  addCrate(-12.5, -12.5, 1.9);
  addCrate(12.5, -12.5, 1.9);

  // 5. Atmospheric Floating Dust Motes inside Atrium Light Shafts
  const moteCount = 160;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 28;
    motePositions[i * 3 + 1] = 0.8 + Math.random() * 9.5;
    motePositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.08,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  group.add(dustMotes);

  const spawnPoints = [
    new THREE.Vector3(-10.5, 0, -20.5),
    new THREE.Vector3(10.5, 0, -20.5),
    new THREE.Vector3(0, 0, -20.8),
    new THREE.Vector3(-17.2, 0, -6.0),
    new THREE.Vector3(17.2, 0, -6.0),
    new THREE.Vector3(-16.5, 0, 5.0),
    new THREE.Vector3(16.5, 0, 5.0),
  ];

  const coverPositions = [
    new THREE.Vector3(-4.2, 0, 4.8),
    new THREE.Vector3(4.8, 0, 5.5),
    new THREE.Vector3(0.2, 0, -1.3),
    new THREE.Vector3(-5.8, 0, -2.5),
    new THREE.Vector3(5.8, 0, -2.5),
    new THREE.Vector3(-4.8, 0, -10.5),
    new THREE.Vector3(5.0, 0, -10.5),
    new THREE.Vector3(0, 0, -16.8),
  ];

  return {
    group,
    obstacles,
    spawnPoints,
    coverPositions,
    shootableMeshes,
    dustMotes,
    bounds: {
      minX: -halfW + 1.1,
      maxX: halfW - 1.1,
      minZ: -halfD + 1.1,
      maxZ: halfD - 1.1,
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
