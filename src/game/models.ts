import * as THREE from 'three';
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
  weaponArm: THREE.Group;
  muzzlePoint: THREE.Object3D;
  muzzleFlash: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  visorMat: THREE.MeshStandardMaterial;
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

function makeHandguardGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.028, -0.03);
  s.lineTo(0.028, -0.03);
  s.lineTo(0.032, -0.008);
  s.lineTo(0.026, 0.032);
  s.lineTo(-0.026, 0.032);
  s.lineTo(-0.032, -0.008);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  geo.translate(0, 0.002, -0.57);
  return geo;
}

function makeCurvedMagGeo(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.028, 0);
  s.lineTo(0.028, 0);
  s.quadraticCurveTo(0.026, -0.09, 0.006, -0.165);
  s.lineTo(-0.048, -0.158);
  s.quadraticCurveTo(-0.028, -0.08, -0.028, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-0.017, 0, 0);
  return geo;
}

export function createWeaponRig(textures: ProceduralTextures): WeaponRig {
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

  // High-contrast tactical weapon PBR materials
  const gunMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x202730,
      roughnessMap: textures.gunMetalRoughness,
      roughness: 0.3,
      metalness: 0.85,
    }),
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b4552,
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

  const ledCyanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x22d3ee,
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

  // Ejection port recess & reciprocating bolt carrier on right side
  const ejectionSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.012, 0.024, 0.088)), polymerMat);
  ejectionSlot.position.set(0.032, 0.006, -0.06);

  const boltCarrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.008, 0.02, 0.075)), chromeBarrelMat);
  boltCarrier.position.set(0.034, 0.006, -0.06);

  const brassDeflector = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.018, 0.028, 0.024)), titaniumMat);
  brassDeflector.position.set(0.037, 0.006, 0.005);
  brassDeflector.rotation.y = 0.38;

  const chargingLatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.014, 0.024)), titaniumMat);
  chargingLatch.position.set(0, 0.032, 0.13);

  // 2. Sculpted M-LOK Handguard + Exposed Gas Tube & Stainless Inner Barrel
  const handguard = new THREE.Mesh(trackGeo(makeHandguardGeo()), gunMetalMat);

  const innerBarrel = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.44, 14)),
    chromeBarrelMat,
  );
  innerBarrel.rotation.x = Math.PI / 2;
  innerBarrel.position.set(0, 0.004, -0.5);

  // Side M-LOK vents (left & right recessed dark channels)
  for (const side of [-1, 1]) {
    for (let z = -0.28; z >= -0.52; z -= 0.08) {
      const vent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.006, 0.016, 0.046)), polymerMat);
      vent.position.set(side * 0.031, 0.005, z);
      root.add(vent);
    }
  }

  // 3. Full-length Picatinny Top Rail + 16 Instanced Rail Teeth
  const topRailSpine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.01, 0.68)), titaniumMat);
  topRailSpine.position.set(0, 0.041, -0.22);

  const railToothGeo = trackGeo(new THREE.BoxGeometry(0.038, 0.008, 0.014));
  const railTeeth = new THREE.InstancedMesh(railToothGeo, titaniumMat, 18);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    dummy.position.set(0, 0.048, 0.09 - i * 0.037);
    dummy.updateMatrix();
    railTeeth.setMatrixAt(i, dummy.matrix);
  }
  railTeeth.instanceMatrix.needsUpdate = true;

  // 4. Fluted Titanium Tactical Suppressor (LatheGeometry)
  const supProfile = [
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
  const supGeo = trackGeo(new THREE.LatheGeometry(supProfile, 24));
  supGeo.rotateX(-Math.PI / 2);
  const suppressor = new THREE.Mesh(supGeo, titaniumMat);
  suppressor.position.set(0, 0.004, -0.62);

  // 5. EOTech-Style Holographic Optic + Flip-Up Front & Rear Iron Sights
  const holoMount = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.02, 0.102)), titaniumMat);
  holoMount.position.set(0, 0.06, -0.045);

  const thumbScrew = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.016, 12)), chromeBarrelMat);
  thumbScrew.rotation.z = Math.PI / 2;
  thumbScrew.position.set(-0.028, 0.058, -0.045);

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
        transparent: true,
        opacity: 0.98,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ),
  );
  holoReticle.position.set(0, 0.098, -0.045);

  // Flip-up Iron Sights (Rear + Front Hooded Post)
  const rearSight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.024, 0.028)), titaniumMat);
  rearSight.position.set(0, 0.062, 0.085);

  const frontSightBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.022, 0.032)), titaniumMat);
  frontSightBase.position.set(0, 0.06, -0.53);
  const frontSightPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.005, 0.022, 0.006)), ledCyanMat);
  frontSightPost.position.set(0, 0.078, -0.53);

  // 6. Tactical Stock, Pistol Grip, Angled Foregrip & Curved Magazine
  const stockTube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 14)), titaniumMat);
  stockTube.rotation.x = Math.PI / 2;
  stockTube.position.set(0, 0.004, 0.21);

  const stockBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.082, 0.19)), polymerMat);
  stockBody.position.set(0, -0.018, 0.24);

  const pistolGrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.115, 0.048)), polymerMat);
  pistolGrip.position.set(0, -0.11, 0.07);
  pistolGrip.rotation.x = 0.28;

  const angledForegrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, 0.045, 0.11)), polymerMat);
  angledForegrip.position.set(0, -0.048, -0.37);
  angledForegrip.rotation.x = -0.22;

  const magazine = new THREE.Group();
  magazine.position.set(0, -0.07, -0.075);
  const magBody = new THREE.Mesh(trackGeo(makeCurvedMagGeo()), polymerMat);
  const magWitness = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.038, 0.06, 0.014)), brassMat);
  magWitness.position.set(0, -0.08, -0.01);
  magazine.add(magBody, magWitness);

  // Cyan receiver LED & tactical selector
  const ledStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.007, 0.008, 0.074)), ledCyanMat);
  ledStrip.position.set(-0.035, 0.008, -0.03);

  const laserBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.022, 0.072)), titaniumMat);
  laserBox.position.set(-0.038, 0.008, -0.44);
  const laserLens = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 10)), ledCyanMat);
  laserLens.rotation.x = Math.PI / 2;
  laserLens.position.set(-0.038, 0.008, -0.478);

  // 7. Articulated Gloved Left Support Hand & Tactical Sleeve
  const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.052, 0.34, 14)), gloveMat);
  sleeve.rotation.x = Math.PI / 2 - 0.34;
  sleeve.rotation.z = -0.44;
  sleeve.position.set(-0.145, -0.135, -0.17);

  const wristCuff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.04, 14)), gloveArmorMat);
  wristCuff.rotation.x = Math.PI / 2 - 0.34;
  wristCuff.rotation.z = -0.44;
  wristCuff.position.set(-0.085, -0.085, -0.27);

  const palm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.062, 0.052, 0.088)), gloveMat);
  palm.position.set(-0.018, -0.046, -0.365);

  const knucklePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.018, 0.046)), gloveArmorMat);
  knucklePlate.position.set(-0.035, -0.024, -0.365);
  knucklePlate.rotation.z = 0.45;

  const thumb = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.012, 0.04, 4, 8)), gloveMat);
  thumb.rotation.z = -1.1;
  thumb.rotation.x = -0.3;
  thumb.position.set(-0.032, 0.022, -0.365);

  // 8. Multi-Fin Volumetric Muzzle Flash + Ejection Point + Dynamic PointLight
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.004, -0.86);

  const ejectionPoint = new THREE.Object3D();
  ejectionPoint.position.set(0.042, 0.01, -0.06);

  const muzzleFlashGroup = new THREE.Group();
  muzzleFlashGroup.position.set(0, 0.004, -0.88);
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
      color: 0x67e8f9,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );

  const flashCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.042, 0.19, 8)), flashCoreMat);
  flashCone.rotation.x = -Math.PI / 2;
  flashCone.position.z = -0.08;

  const finGeo = trackGeo(new THREE.PlaneGeometry(0.14, 0.048));
  const fin1 = new THREE.Mesh(finGeo, flashMat);
  const fin2 = new THREE.Mesh(finGeo, flashMat);
  fin2.rotation.z = Math.PI / 2;
  const fin3 = new THREE.Mesh(finGeo, flashMat);
  fin3.rotation.z = Math.PI / 4;
  muzzleFlashGroup.add(flashCone, fin1, fin2, fin3);

  const muzzleLight = new THREE.PointLight(0x7dd3fc, 0, 7.0, 2);
  muzzleLight.position.set(0, 0.02, -0.92);

  root.add(
    upperReceiver,
    lowerReceiver,
    ejectionSlot,
    boltCarrier,
    brassDeflector,
    chargingLatch,
    handguard,
    innerBarrel,
    topRailSpine,
    railTeeth,
    suppressor,
    holoMount,
    thumbScrew,
    holoHoodL,
    holoHoodR,
    holoHoodTop,
    holoGlass,
    holoReticle,
    rearSight,
    frontSightBase,
    frontSightPost,
    stockTube,
    stockBody,
    pistolGrip,
    angledForegrip,
    magazine,
    ledStrip,
    laserBox,
    laserLens,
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

  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isEnforcer ? 0x2b1e24 : 0x262e38,
      roughness: 0.52,
      metalness: 0.48,
    }),
  );

  const armorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isEnforcer ? 0x522630 : 0x414d5e,
      roughnessMap: textures.gunMetalRoughness,
      roughness: 0.28,
      metalness: 0.82,
    }),
  );

  const visorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isEnforcer ? 0xef4444 : 0xf59e0b,
      emissive: isEnforcer ? 0xef4444 : 0xf59e0b,
      emissiveIntensity: 2.5,
      roughness: 0.14,
    }),
  );

  const scale = isEnforcer ? 1.13 : 1.0;
  root.scale.setScalar(scale);

  // Grounded radial contact shadow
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

  const makeLeg = (side: -1 | 1): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.16, 0.86, 0);

    const thigh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.44, 0.21)), bodyMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;

    const kneePad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.12, 0.08)), armorMat);
    kneePad.position.set(0, -0.43, 0.11);

    const shin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.44, 0.22)), armorMat);
    shin.position.y = -0.64;
    shin.castShadow = true;

    legGroup.add(thigh, kneePad, shin);
    return legGroup;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  root.add(leftLeg, rightLeg);

  // Torso, Chest Rig & Backpack Power Core
  const torsoMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.64, 0.29)), bodyMat);
  torsoMesh.position.y = 1.18;
  torsoMesh.castShadow = true;
  torsoMesh.userData.hitZone = 'body';

  const chestPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.4, 0.34)), armorMat);
  chestPlate.position.set(0, 1.24, 0.02);
  chestPlate.castShadow = true;
  chestPlate.userData.hitZone = 'body';

  const powerCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.32, 0.14)), armorMat);
  powerCore.position.set(0, 1.24, -0.19);
  const coreLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.16, 0.04)), visorMat);
  coreLight.position.set(0, 1.24, -0.26);

  const pauldronL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.22, 0.28)), armorMat);
  pauldronL.position.set(-0.34, 1.38, 0);
  pauldronL.rotation.z = 0.22;
  pauldronL.castShadow = true;

  const pauldronR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.22, 0.28)), armorMat);
  pauldronR.position.set(0.34, 1.38, 0);
  pauldronR.rotation.z = -0.22;
  pauldronR.castShadow = true;

  root.add(torsoMesh, chestPlate, powerCore, coreLight, pauldronL, pauldronR);

  // Sculpted Helmet + Visor
  const headMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.29, 0.3)), armorMat);
  headMesh.position.set(0, 1.68, 0);
  headMesh.castShadow = true;
  headMesh.userData.hitZone = 'head';

  const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.075, 0.06)), visorMat);
  visor.position.set(0, 1.69, 0.145);
  visor.userData.hitZone = 'head';

  root.add(headMesh, visor);

  // Tactical Rifle Arm
  const weaponArm = new THREE.Group();
  weaponArm.position.set(0.3, 1.32, 0.12);

  const armUpper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.36)), bodyMat);
  armUpper.position.set(0, -0.04, 0.14);

  const rifleBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.11, 0.64)), armorMat);
  rifleBody.position.set(-0.08, -0.05, 0.38);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(-0.08, -0.03, 0.74);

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

  weaponArm.add(armUpper, rifleBody, muzzlePoint, muzzleFlash);
  root.add(weaponArm);

  return {
    root,
    torsoMesh,
    headMesh,
    leftLeg,
    rightLeg,
    weaponArm,
    muzzlePoint,
    muzzleFlash,
    bodyMat,
    visorMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
