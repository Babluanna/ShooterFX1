import * as THREE from 'three';
import { WeaponId } from '../types/game';
import { ProceduralTextures } from './textures';

export interface WeaponRig {
  root: THREE.Group;
  muzzlePoint: THREE.Object3D;
  ejectionPoint: THREE.Object3D;
  muzzleFlashGroup: THREE.Group;
  muzzleLight: THREE.PointLight;
  magazine: THREE.Group;
  boltCarrier: THREE.Mesh;
  dispose: () => void;
}

export interface EnemyRig {
  root: THREE.Group;
  torsoMesh: THREE.Mesh;
  headMesh: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  upperTorso: THREE.Group;
  muzzlePoint: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  jacketMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeBeveledReceiverGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.032, -0.034);
  s.lineTo(0.032, -0.034);
  s.lineTo(0.034, 0.015);
  s.lineTo(0.025, 0.038);
  s.lineTo(-0.025, 0.038);
  s.lineTo(-0.034, 0.015);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.22);
  return geo;
}

function makeHandguardGeo(length = 0.34): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.028, -0.03);
  s.lineTo(0.028, -0.03);
  s.lineTo(0.032, -0.008);
  s.lineTo(0.026, 0.032);
  s.lineTo(-0.026, 0.032);
  s.lineTo(-0.032, -0.008);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: length,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  geo.translate(0, 0.002, -0.23 - length);
  return geo;
}

function makeCurvedMagGeo(straight = false): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.026, 0);
  s.lineTo(0.026, 0);
  if (straight) {
    s.lineTo(0.022, -0.18);
    s.lineTo(-0.022, -0.18);
  } else {
    s.quadraticCurveTo(0.025, -0.09, 0.006, -0.165);
    s.lineTo(-0.048, -0.158);
    s.quadraticCurveTo(-0.028, -0.08, -0.026, 0);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-0.016, 0, 0);
  return geo;
}

export function createWeaponRig(
  weaponId: WeaponId,
  textures: ProceduralTextures,
): WeaponRig {
  const root = new THREE.Group();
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

  const isViper = weaponId === 'viper';
  const isHavoc = weaponId === 'havoc';
  const isShotgun = weaponId === 'valkyrie';

  const gunMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isHavoc ? 0x3b352c : isShotgun ? 0x262930 : 0x202730,
      roughnessMap: textures.gunMetalRoughness,
      roughness: 0.3,
      metalness: 0.85,
    }),
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isHavoc ? 0x625747 : isViper ? 0x2e3948 : 0x3b4552,
      roughnessMap: textures.gunMetalRoughness,
      roughness: 0.22,
      metalness: 0.92,
    }),
  );

  const chromeBarrelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b8896,
      roughness: 0.18,
      metalness: 0.96,
    }),
  );

  const polymerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x151920,
      bumpMap: textures.gunGripBump,
      bumpScale: 0.004,
      roughness: 0.78,
      metalness: 0.1,
    }),
  );

  const gloveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x191e26,
      bumpMap: textures.gunGripBump,
      bumpScale: 0.003,
      roughness: 0.82,
      metalness: 0.08,
    }),
  );

  const gloveArmorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2c3440,
      roughness: 0.38,
      metalness: 0.6,
    }),
  );

  const accentColor = isHavoc ? 0xf59e0b : isShotgun ? 0xef4444 : isViper ? 0xa855f7 : 0x22d3ee;
  const ledMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 2.8,
      roughness: 0.15,
    }),
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9a441,
      roughness: 0.26,
      metalness: 0.9,
    }),
  );

  // 1. Beveled Upper & Lower Receiver
  const upperReceiver = new THREE.Mesh(trackGeo(makeBeveledReceiverGeo()), gunMetalMat);
  const lowerReceiver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.058, 0.052, 0.22)), polymerMat);
  lowerReceiver.position.set(0, -0.052, -0.01);

  const ejectionSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.024, 0.088)), polymerMat);
  ejectionSlot.position.set(0.032, 0.006, -0.06);

  const boltCarrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.02, 0.075)), chromeBarrelMat);
  boltCarrier.position.set(0.034, 0.006, -0.06);

  const brassDeflector = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.028, 0.024)), titaniumMat);
  brassDeflector.position.set(0.037, 0.006, 0.005);
  brassDeflector.rotation.y = 0.38;

  // 2. Handguard & Barrel Profile (varies by weapon!)
  const hgLength = isViper ? 0.2 : isHavoc ? 0.42 : isShotgun ? 0.38 : 0.34;
  const handguard = new THREE.Mesh(trackGeo(makeHandguardGeo(hgLength)), gunMetalMat);

  const barrelLen = isViper ? 0.28 : isHavoc ? 0.52 : isShotgun ? 0.54 : 0.44;
  const innerBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(isShotgun ? 0.017 : 0.013, isShotgun ? 0.017 : 0.013, barrelLen, 14)),
    chromeBarrelMat,
  );
  innerBarrel.rotation.x = Math.PI / 2;
  innerBarrel.position.set(0, 0.006, -0.25 - barrelLen / 2);

  // Underbarrel tubular magazine for Valkyrie-12 Shotgun
  if (isShotgun) {
    const tubeMag = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.46, 12)),
      titaniumMat,
    );
    tubeMag.rotation.x = Math.PI / 2;
    tubeMag.position.set(0, -0.024, -0.5);
    root.add(tubeMag);

    // Side shell saddle with 4 red 12ga shells
    const shellMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 }));
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.042, 8)), shellMat);
      s.position.set(-0.038, -0.005, -0.02 - i * 0.026);
      root.add(s);
    }
  }

  // 3. Picatinny Rail + Instanced Rail Teeth
  const railLength = isViper ? 0.5 : isHavoc ? 0.74 : 0.64;
  const topRailSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.01, railLength)), titaniumMat);
  topRailSpine.position.set(0, 0.041, 0.1 - railLength / 2);

  const toothCount = isViper ? 13 : 18;
  const railToothGeo = trackGeo(new THREE.BoxGeometry(0.038, 0.008, 0.014));
  const railTeeth = new THREE.InstancedMesh(railToothGeo, titaniumMat, toothCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < toothCount; i++) {
    dummy.position.set(0, 0.048, 0.09 - i * 0.036);
    dummy.updateMatrix();
    railTeeth.setMatrixAt(i, dummy.matrix);
  }
  railTeeth.instanceMatrix.needsUpdate = true;

  // 4. Muzzle Device (Suppressor on AR-7X / Viper, Muzzle Brake on Havoc, Choke on Valkyrie)
  const muzzleZ = isViper ? -0.46 : isHavoc ? -0.74 : isShotgun ? -0.77 : -0.62;
  if (!isShotgun) {
    const supProfile = isHavoc
      ? [
          new THREE.Vector2(0.014, 0),
          new THREE.Vector2(0.022, 0.01),
          new THREE.Vector2(0.022, 0.055),
          new THREE.Vector2(0.016, 0.06),
          new THREE.Vector2(0.022, 0.075),
          new THREE.Vector2(0.022, 0.115),
          new THREE.Vector2(0.013, 0.12),
        ]
      : [
          new THREE.Vector2(0.014, 0),
          new THREE.Vector2(0.024, 0.01),
          new THREE.Vector2(0.026, 0.025),
          new THREE.Vector2(0.023, 0.03),
          new THREE.Vector2(0.026, 0.04),
          new THREE.Vector2(0.026, 0.14),
          new THREE.Vector2(0.022, 0.145),
          new THREE.Vector2(0.025, 0.155),
          new THREE.Vector2(0.025, 0.22),
          new THREE.Vector2(0.019, 0.232),
          new THREE.Vector2(0.011, 0.232),
          new THREE.Vector2(0.008, 0.215),
        ];
    const supGeo = trackGeo(new THREE.LatheGeometry(supProfile, 22));
    supGeo.rotateX(-Math.PI / 2);
    const suppressor = new THREE.Mesh(supGeo, titaniumMat);
    suppressor.position.set(0, 0.004, muzzleZ);
    root.add(suppressor);
  }

  // 5. Holographic Sight + Reticle
  const holoMount = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.02, 0.102)), titaniumMat);
  holoMount.position.set(0, 0.06, -0.045);
  const holoHoodL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.056, 0.088)), gunMetalMat);
  holoHoodL.position.set(-0.026, 0.098, -0.045);
  const holoHoodR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.056, 0.088)), gunMetalMat);
  holoHoodR.position.set(0.026, 0.098, -0.045);
  const holoHoodTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.009, 0.088)), gunMetalMat);
  holoHoodTop.position.set(0, 0.128, -0.045);

  const holoGlass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.044, 0.048)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x0e7490,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    ),
  );
  holoGlass.position.set(0, 0.098, -0.042);

  const holoReticle = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.028, 0.028)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.holoReticle,
        color: accentColor,
        transparent: true,
        opacity: 0.98,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  holoReticle.position.set(0, 0.098, -0.045);

  // 6. Stock, Grip, Magazine & Tactical LED
  const stockTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 14)), titaniumMat);
  stockTube.rotation.x = Math.PI / 2;
  stockTube.position.set(0, 0.004, 0.21);

  const stockBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.082, 0.19)), polymerMat);
  stockBody.position.set(0, -0.018, 0.24);

  const pistolGrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.115, 0.048)), polymerMat);
  pistolGrip.position.set(0, -0.11, 0.07);
  pistolGrip.rotation.x = 0.28;

  const foregrip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isViper ? 0.032 : 0.034, isViper ? 0.085 : 0.045, isShotgun ? 0.16 : 0.11)),
    polymerMat,
  );
  foregrip.position.set(0, isViper ? -0.072 : -0.048, isViper ? -0.33 : -0.37);
  if (!isViper && !isShotgun) foregrip.rotation.x = -0.22;

  const magazine = new THREE.Group();
  magazine.position.set(0, -0.07, -0.075);
  if (!isShotgun) {
    const magBody = new THREE.Mesh(trackGeo(makeCurvedMagGeo(isViper)), polymerMat);
    const magWitness = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.06, 0.014)), brassMat);
    magWitness.position.set(0, -0.08, -0.01);
    magazine.add(magBody, magWitness);
  }

  const ledStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.007, 0.008, 0.074)), ledMat);
  ledStrip.position.set(-0.035, 0.008, -0.03);

  // 7. Articulated Gloved Left Support Hand
  const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.052, 0.34, 14)), gloveMat);
  sleeve.rotation.x = Math.PI / 2 - 0.34;
  sleeve.rotation.z = -0.44;
  sleeve.position.set(-0.145, -0.135, -0.17);

  const wristCuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 14)), gloveArmorMat);
  wristCuff.rotation.x = Math.PI / 2 - 0.34;
  wristCuff.rotation.z = -0.44;
  wristCuff.position.set(-0.085, -0.085, -0.27);

  const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.062, 0.052, 0.088)), gloveMat);
  palm.position.set(-0.018, -0.046, -0.355);

  const knucklePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.018, 0.046)), gloveArmorMat);
  knucklePlate.position.set(-0.035, -0.024, -0.355);
  knucklePlate.rotation.z = 0.45;

  const thumb = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.012, 0.04, 4, 8)), gloveMat);
  thumb.rotation.z = -1.1;
  thumb.rotation.x = -0.3;
  thumb.position.set(-0.032, 0.022, -0.355);

  // 8. Muzzle Flash & Ejection
  const flashDist = muzzleZ - (isShotgun ? 0.04 : 0.22);
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.004, flashDist);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.042, 0.01, -0.06);

  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.004, flashDist - 0.02);
  const flashMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const flashCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  const flashScale = isShotgun ? 1.55 : 1.0;
  const flashCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.042 * flashScale, 0.19 * flashScale, 8)),
    flashCoreMat,
  );
  flashCone.rotation.x = -Math.PI / 2;
  flashCone.position.z = -0.08 * flashScale;

  const finGeo = trackGeo(new THREE.PlaneGeometry(0.14 * flashScale, 0.048 * flashScale));
  const fin1 = new THREE.Mesh(finGeo, flashMat);
  const fin2 = new THREE.Mesh(finGeo, flashMat);
  fin2.rotation.z = Math.PI / 2;
  const fin3 = new THREE.Mesh(finGeo, flashMat);
  fin3.rotation.z = Math.PI / 4;
  muzzleFlashGroup.add(flashCone, fin1, fin2, fin3);

  const muzzleLight = new THREE.PointLight(accentColor, 0, 7.5, 2);
  muzzleLight.position.set(0, 0.02, flashDist - 0.06);

  root.add(
    upperReceiver,
    lowerReceiver,
    ejectionSlot,
    boltCarrier,
    brassDeflector,
    handguard,
    innerBarrel,
    topRailSpine,
    railTeeth,
    holoMount,
    holoHoodL,
    holoHoodR,
    holoHoodTop,
    holoGlass,
    holoReticle,
    stockTube,
    stockBody,
    pistolGrip,
    foregrip,
    magazine,
    ledStrip,
    sleeve,
    wristCuff,
    palm,
    knucklePlate,
    thumb,
    muzzlePoint,
    ejectionPoint,
    muzzleFlashGroup,
    muzzleLight,
  );

  return {
    root,
    muzzlePoint,
    ejectionPoint,
    muzzleFlashGroup,
    muzzleLight,
    magazine,
    boltCarrier,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

// Humanoid Heist Robber / Armed Mercenary with two-handed lifted aiming rifle!
export function createEnemyRig(
  variant: 'trooper' | 'enforcer',
  textures: ProceduralTextures,
): EnemyRig {
  const root = new THREE.Group();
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

  const isEnforcer = variant === 'enforcer';

  // Realistic human heist robber palette (streetwear + armored carrier + ski mask)
  const jacketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isEnforcer ? 0x5c1f24 : 0x29332d, // Crimson heist jacket vs tactical olive/charcoal hoodie
      roughness: 0.78,
      metalness: 0.08,
    }),
  );

  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1d242e, // Dark tactical denim / cargo pants
      roughness: 0.84,
      metalness: 0.05,
    }),
  );

  const vestMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1b2028,
      roughness: 0.56,
      metalness: 0.35,
    }),
  );

  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc69072,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const maskMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x11151a, // Black ski-mask balaclava
      bumpMap: textures.gunGripBump,
      bumpScale: 0.002,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );

  const gunMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x222933,
      roughnessMap: textures.gunMetalRoughness,
      roughness: 0.32,
      metalness: 0.82,
    }),
  );

  const woodStockMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.woodColor,
      roughness: 0.65,
      metalness: 0.08,
    }),
  );

  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isEnforcer ? 0xef4444 : 0xf59e0b,
      emissive: isEnforcer ? 0xef4444 : 0xf59e0b,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    }),
  );

  const scale = isEnforcer ? 1.09 : 1.0;
  root.scale.setScalar(scale);

  // Contact shadow
  const contactShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.25, 1.25)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      }),
    ),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  // Articulated Human Legs (pants + boots)
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.14, 0.86, 0);

    const thigh = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.095, 0.28, 4, 10)), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;

    const shin = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 0.28, 4, 10)), pantsMat);
    shin.position.y = -0.56;
    shin.castShadow = true;

    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.13, 0.25)), vestMat);
    boot.position.set(0, -0.79, 0.035);
    boot.castShadow = true;

    legGroup.add(thigh, shin, boot);
    return legGroup;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  root.add(leftLeg, rightLeg);

  // Upper Torso Group (torso, tactical plate-carrier, head with ski-mask, lifted two-handed rifle pose!)
  const upperTorso = new THREE.Group();
  upperTorso.position.set(0, 0.88, 0);

  const torsoMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.58, 0.26)), jacketMat);
  torsoMesh.position.y = 0.3;
  torsoMesh.castShadow = true;
  torsoMesh.userData.hitZone = 'body';

  const vest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.4, 0.3)), vestMat);
  vest.position.set(0, 0.33, 0.01);
  vest.castShadow = true;
  vest.userData.hitZone = 'body';

  const magPouch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.06)), vestMat);
  magPouch.position.set(0, 0.22, 0.17);

  // Head + Neck + Ski-Mask Balaclava with exposed human eyes
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 10)), skinMat);
  neck.position.set(0, 0.63, 0);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 14, 14)), maskMat);
  headMesh.scale.set(0.92, 1.08, 0.98);
  headMesh.position.set(0, 0.77, 0.01);
  headMesh.castShadow = true;
  headMesh.userData.hitZone = 'head';

  // Eye slit skin + eyes
  const eyeSlit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15, 0.048, 0.05)), skinMat);
  eyeSlit.position.set(0, 0.78, 0.125);
  eyeSlit.userData.hitZone = 'head';

  // Tactical headset / cap accent for Enforcers
  if (isEnforcer) {
    const helmet = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.156, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      vestMat,
    );
    helmet.position.set(0, 0.78, 0.01);
    helmet.userData.hitZone = 'head';
    const goggleStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.04, 0.04)), accentMat);
    goggleStrip.position.set(0, 0.81, 0.138);
    upperTorso.add(helmet, goggleStrip);
  }

  // Lifted Two-Handed Aiming Arms + Rifle (raised to shoulder height pointing forward +Z!)
  const gunStanceGroup = new THREE.Group();
  gunStanceGroup.position.set(0.08, 0.48, 0.14);

  // Right arm shoulder -> elbow -> trigger grip
  const rUpperArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.065, 0.24, 4, 8)), jacketMat);
  rUpperArm.rotation.x = Math.PI / 2 - 0.35;
  rUpperArm.position.set(0.19, -0.04, 0.05);

  const rHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.075, 0.09)), maskMat);
  rHand.position.set(0.06, -0.04, 0.22);

  // Left arm reaching across to support handguard
  const lUpperArm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.065, 0.34, 4, 8)), jacketMat);
  lUpperArm.rotation.x = Math.PI / 2 - 0.18;
  lUpperArm.rotation.z = -0.58;
  lUpperArm.position.set(-0.14, -0.04, 0.24);

  const lHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.075, 0.09)), maskMat);
  lHand.position.set(0, -0.03, 0.44);

  // Detailed AK/Carbine held at eye/shoulder line
  const receiver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.085, 0.42)), gunMat);
  receiver.position.set(0, 0, 0.32);

  const stock = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.09, 0.22)), woodStockMat);
  stock.position.set(0, -0.02, 0.04);

  const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.36, 10)), gunMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, 0.65);

  const curvedMag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.16, 0.06)), gunMat);
  curvedMag.position.set(0, -0.1, 0.38);
  curvedMag.rotation.x = 0.25;

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.012, 0.84);

  const muzzleFlash = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 8, 8)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: isEnforcer ? 0xf87171 : 0xfbbf24,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    ),
  );
  muzzleFlash.position.copy(muzzlePoint.position);

  gunStanceGroup.add(
    rUpperArm,
    rHand,
    lUpperArm,
    lHand,
    receiver,
    stock,
    barrel,
    curvedMag,
    muzzlePoint,
    muzzleFlash,
  );

  upperTorso.add(torsoMesh, vest, magPouch, neck, headMesh, eyeSlit, gunStanceGroup);
  root.add(upperTorso);

  return {
    root,
    torsoMesh,
    headMesh,
    leftLeg,
    rightLeg,
    upperTorso,
    muzzlePoint,
    muzzleFlash,
    jacketMat,
    accentMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function createMedkitMesh(textures: ProceduralTextures): {
  group: THREE.Group;
  boxMesh: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const boxMesh = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const caseMat = tm(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 }));
  const darkMat = tm(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.5 }));
  const crossMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    }),
  );

  const shell = new THREE.Mesh(tg(new THREE.BoxGeometry(0.54, 0.32, 0.4)), caseMat);
  const handle = new THREE.Mesh(tg(new THREE.BoxGeometry(0.18, 0.06, 0.06)), darkMat);
  handle.position.y = 0.19;

  const crossH = new THREE.Mesh(tg(new THREE.BoxGeometry(0.18, 0.06, 0.42)), crossMat);
  const crossV = new THREE.Mesh(tg(new THREE.BoxGeometry(0.06, 0.18, 0.42)), crossMat);
  const crossTopH = new THREE.Mesh(tg(new THREE.BoxGeometry(0.18, 0.34, 0.06)), crossMat);
  const crossTopV = new THREE.Mesh(tg(new THREE.BoxGeometry(0.06, 0.34, 0.18)), crossMat);

  boxMesh.position.y = 0.35;
  boxMesh.add(shell, handle, crossH, crossV, crossTopH, crossTopV);

  const shadow = new THREE.Mesh(
    tg(new THREE.PlaneGeometry(0.85, 0.85)),
    tm(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    ),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;

  group.add(shadow, boxMesh);

  return {
    group,
    boxMesh,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
