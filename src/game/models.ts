import * as THREE from 'three';
import { AllyType, ChassisId, EnemyType } from './types';
import { ProceduralTextureSet } from './textures';

export interface CameramanRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  muzzlePoint: THREE.Object3D;
  coreMesh?: THREE.Mesh;
  jetGlowLeft?: THREE.Mesh;
  jetGlowRight?: THREE.Mesh;
  weaponMeshGroup: THREE.Group;
  shadowPlane: THREE.Mesh;
}

export interface SkibidiRig {
  root: THREE.Group;
  headGroup: THREE.Group;
  jawOrHead: THREE.Mesh;
  toiletBody: THREE.Group;
  legs?: THREE.Group[];
  thrusterFlameL?: THREE.Mesh;
  thrusterFlameR?: THREE.Mesh;
  eyeMeshes: THREE.Mesh[];
  flashMeshes: THREE.Mesh[];
  shadowPlane: THREE.Mesh;
}

export interface AllyRig {
  root: THREE.Group;
  turretHead: THREE.Group;
  emitterRing: THREE.Mesh;
  shadowPlane: THREE.Mesh;
}

function makeShadowPlane(tex: THREE.Texture, radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.62,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.025;
  return mesh;
}

// Beveled rounded rectangle shape helper for crisp ExtrudeGeometry silhouettes
function createRoundedBoxShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

export function createCameramanModel(
  chassis: ChassisId,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): CameramanRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const scale = chassis === 'titan' ? 1.48 : chassis === 'plunger' ? 1.04 : 1.0;
  body.scale.setScalar(scale);

  // Calibrated PBR materials with strong roughness/metalness contrast
  const suitColor = chassis === 'plunger' ? 0x13131d : chassis === 'titan' ? 0x162238 : 0x1b2333;
  const suitMat = new THREE.MeshStandardMaterial({
    color: suitColor,
    roughness: 0.82,
    metalness: 0.06,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.65,
    metalness: 0.04,
  });
  const tieColor = chassis === 'titan' ? 0xf59e0b : chassis === 'plunger' ? 0xa855f7 : 0x0ea5e9;
  const tieMat = new THREE.MeshStandardMaterial({
    color: tieColor,
    roughness: 0.42,
    metalness: 0.22,
  });
  const brushedMetalMat = new THREE.MeshStandardMaterial({
    color: chassis === 'titan' ? 0x64748b : 0x94a3b8,
    roughness: 0.24,
    metalness: 0.88,
  });
  const darkArmorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.34,
    metalness: 0.78,
  });
  const cameraShellMat = new THREE.MeshStandardMaterial({
    color: chassis === 'titan' ? 0x334155 : 0xdbeafe,
    roughness: 0.28,
    metalness: 0.42,
  });
  const accentGlowMat = new THREE.MeshBasicMaterial({
    color: chassis === 'titan' ? 0xf59e0b : chassis === 'plunger' ? 0xc084fc : 0x38bdf8,
  });

  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.cameraLens,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    emissive: chassis === 'titan' ? 0x0284c7 : 0x0ea5e9,
    emissiveIntensity: 0.65,
  });

  // 1. Sculpted Articulated Legs (grounded at y=0)
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.84, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.105, 0.44, 12), suitMat);
    thigh.position.y = -0.22;
    thigh.castShadow = !isSoftwareGl;
    legPivot.add(thigh);

    const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), darkArmorMat);
    kneePad.position.set(0, -0.44, 0.05);
    legPivot.add(kneePad);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.095, 0.36, 12), darkArmorMat);
    shin.position.y = -0.62;
    shin.castShadow = !isSoftwareGl;
    legPivot.add(shin);

    // Boot with toe cap & sole
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.36), darkArmorMat);
    boot.position.set(0, -0.77, 0.06);
    boot.castShadow = !isSoftwareGl;
    legPivot.add(boot);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.18);
  const rightLeg = makeLeg(0.18);
  body.add(leftLeg, rightLeg);

  // 2. Sculpted Beveled Torso & Suit Coat
  const torsoGeo = new THREE.ExtrudeGeometry(createRoundedBoxShape(0.68, 0.4, 0.08), {
    depth: 0.72,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  torsoGeo.rotateX(Math.PI / 2);
  torsoGeo.center();
  const torso = new THREE.Mesh(torsoGeo, suitMat);
  torso.position.y = 1.24;
  torso.castShadow = !isSoftwareGl;
  body.add(torso);

  // Trench coat tail flaps for Plunger Operative
  if (chassis === 'plunger') {
    for (const side of [-1, 1]) {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.08), suitMat);
      flap.position.set(side * 0.2, 0.72, -0.22);
      flap.rotation.x = 0.18;
      flap.rotation.z = side * 0.08;
      body.add(flap);
    }
  }

  // Tactical belt + metallic buckle
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.46), darkArmorMat);
  belt.position.y = 0.9;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.48), brushedMetalMat);
  buckle.position.y = 0.9;
  body.add(belt, buckle);

  // Dress shirt V-front, collar lapels & knotted tie
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.52, 0.43), shirtMat);
  shirt.position.set(0, 1.32, 0.02);
  body.add(shirt);

  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.44, 4), tieMat);
  tie.position.set(0, 1.28, 0.23);
  body.add(tie);

  // Beveled Shoulder Pauldrons
  const pauldronGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.26, 8);
  const pauldronL = new THREE.Mesh(pauldronGeo, brushedMetalMat);
  pauldronL.position.set(-0.46, 1.54, 0);
  pauldronL.rotation.z = 0.45;
  const pauldronR = new THREE.Mesh(pauldronGeo, brushedMetalMat);
  pauldronR.position.set(0.46, 1.54, 0);
  pauldronR.rotation.z = -0.45;
  body.add(pauldronL, pauldronR);

  // Titan Core Reactor & Shoulder Rail Cannons
  let coreMesh: THREE.Mesh | undefined;
  if (chassis === 'titan') {
    const chestArmor = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.52, 0.48), darkArmorMat);
    chestArmor.position.set(0, 1.32, 0.02);
    body.add(chestArmor);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 10, 24), brushedMetalMat);
    ring.position.set(0, 1.32, 0.27);
    body.add(ring);

    coreMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, 0.07, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 2.0,
        roughness: 0.12,
      })
    );
    coreMesh.rotation.x = Math.PI / 2;
    coreMesh.position.set(0, 1.32, 0.27);
    body.add(coreMesh);

    // Shoulder-mounted Rail Cannons
    for (const side of [-1, 1]) {
      const mount = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.28), darkArmorMat);
      mount.position.set(side * 0.52, 1.72, -0.05);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.65, 10), brushedMetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(side * 0.52, 1.82, 0.18);
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10), accentGlowMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(side * 0.52, 1.82, 0.36);
      body.add(mount, barrel, coil);
    }
  }

  // Jetpack Backpack with Angled Thrusters & Exhaust Cones
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.24), darkArmorMat);
  pack.position.set(0, 1.3, -0.32);
  body.add(pack);

  const nozzleGeo = new THREE.CylinderGeometry(0.065, 0.11, 0.26, 12);
  const nozzleL = new THREE.Mesh(nozzleGeo, brushedMetalMat);
  nozzleL.position.set(-0.15, 1.04, -0.36);
  nozzleL.rotation.z = 0.08;
  const nozzleR = new THREE.Mesh(nozzleGeo, brushedMetalMat);
  nozzleR.position.set(0.15, 1.04, -0.36);
  nozzleR.rotation.z = -0.08;
  body.add(nozzleL, nozzleR);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 });
  const jetGlowLeft = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.4, 10), flameMat);
  jetGlowLeft.rotation.x = Math.PI;
  jetGlowLeft.position.set(-0.16, 0.8, -0.36);
  const jetGlowRight = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.4, 10), flameMat.clone());
  jetGlowRight.rotation.x = Math.PI;
  jetGlowRight.position.set(0.16, 0.8, -0.36);
  body.add(jetGlowLeft, jetGlowRight);

  // Plunger Operative Twin Lathe-Sculpted Back Plungers
  if (chassis === 'plunger') {
    const cupPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.12, 0.0),
      new THREE.Vector2(0.11, 0.06),
      new THREE.Vector2(0.04, 0.14),
      new THREE.Vector2(0.03, 0.18),
    ];
    const cupGeo = new THREE.LatheGeometry(cupPoints, 16);
    const cupMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.42, metalness: 0.1 });
    for (const side of [-1, 1]) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), brushedMetalMat);
      stick.position.set(side * 0.24, 1.48, -0.36);
      stick.rotation.z = side * 0.44;
      const cup = new THREE.Mesh(cupGeo, cupMat);
      cup.position.set(side * 0.42, 1.82, -0.36);
      cup.rotation.z = side * 0.44;
      body.add(stick, cup);
    }
  }

  // 3. Detailed CCTV Security Camera Head (Extrude + Lathe Barrel + Rear Cable!)
  const head = new THREE.Group();
  head.position.set(0, 1.74, 0.02);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.18, 12), darkArmorMat);
  neck.position.y = 0.04;
  head.add(neck);

  const camShape = createRoundedBoxShape(0.46, 0.36, 0.06);
  const camGeo = new THREE.ExtrudeGeometry(camShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  camGeo.center();
  const camBody = new THREE.Mesh(camGeo, cameraShellMat);
  camBody.position.set(0, 0.27, 0.06);
  camBody.castShadow = !isSoftwareGl;
  head.add(camBody);

  // Protective top sun-visor hood
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.72), darkArmorMat);
  hood.position.set(0, 0.48, 0.12);
  head.add(hood);

  // Telescoping Lathe-Profiled Optical Lens Barrel
  const barrelPoints = [
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.19, 0.07),
    new THREE.Vector2(0.165, 0.09),
    new THREE.Vector2(0.165, 0.18),
    new THREE.Vector2(0.145, 0.2),
    new THREE.Vector2(0.13, 0.16),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelPoints, 24);
  barrelGeo.rotateX(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, darkArmorMat);
  barrel.position.set(0, 0.25, 0.36);
  head.add(barrel);

  // Optical Iris Lens
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.135, 24), lensGlassMat);
  lens.position.set(0, 0.25, 0.53);
  head.add(lens);

  // Titan Tri-Lens Side Pods
  if (chassis === 'titan') {
    for (const side of [-1, 1]) {
      const subBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.16, 14), darkArmorMat);
      subBarrel.rotation.x = Math.PI / 2;
      subBarrel.position.set(side * 0.28, 0.26, 0.28);
      const subLens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 14), lensGlassMat);
      subLens.position.set(side * 0.28, 0.26, 0.365);
      head.add(subBarrel, subLens);
    }
  }

  // Rear Power Cable (TubeGeometry) connecting head to jetpack
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0.2, -0.22),
    new THREE.Vector3(0.14, 0.02, -0.35),
    new THREE.Vector3(0.1, -0.22, -0.3),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 12, 0.028, 8, false), darkArmorMat);
  head.add(cable);

  // Side Antenna & Top Beacon LED
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.34, 8), brushedMetalMat);
  antenna.position.set(-0.2, 0.62, -0.14);
  const ledTip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), accentGlowMat);
  ledTip.position.set(-0.2, 0.8, -0.14);
  head.add(antenna, ledTip);

  body.add(head);

  // 4. Arms & Detailed Sci-Fi Alliance Pulse Rifle
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.46, 1.46, 0.04);
  const lUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.46, 10), suitMat);
  lUpper.position.y = -0.22;
  const lGlove = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.2), darkArmorMat);
  lGlove.position.y = -0.48;
  leftArm.add(lUpper, lGlove);
  leftArm.rotation.x = -0.62;
  leftArm.rotation.z = -0.18;

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 1.46, 0.04);
  const rUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.46, 10), suitMat);
  rUpper.position.y = -0.22;
  const rGlove = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.2), darkArmorMat);
  rGlove.position.y = -0.48;
  rightArm.add(rUpper, rGlove);
  rightArm.rotation.x = -Math.PI / 2 + 0.15;

  // Detailed Weapon Rifle Group
  const weaponMeshGroup = new THREE.Group();
  weaponMeshGroup.position.set(0, -0.48, 0.12);
  weaponMeshGroup.rotation.x = Math.PI / 2 - 0.15;

  const gunReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.64), darkArmorMat);
  gunReceiver.position.z = 0.22;
  const gunStock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.26), suitMat);
  gunStock.position.set(0, -0.02, -0.14);
  const gunShroud = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.44), brushedMetalMat);
  gunShroud.position.set(0, 0.04, 0.48);
  const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.34, 12), brushedMetalMat);
  gunBarrel.rotation.x = Math.PI / 2;
  gunBarrel.position.set(0, 0.04, 0.72);
  const gunScope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), darkArmorMat);
  gunScope.rotation.x = Math.PI / 2;
  gunScope.position.set(0, 0.15, 0.24);
  const gunEnergyStrip = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.045, 0.46), accentGlowMat);
  gunEnergyStrip.position.set(0, 0.05, 0.34);

  weaponMeshGroup.add(gunReceiver, gunStock, gunShroud, gunBarrel, gunScope, gunEnergyStrip);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.04, 0.92);
  weaponMeshGroup.add(muzzlePoint);

  rightArm.add(weaponMeshGroup);
  body.add(leftArm, rightArm);

  const shadowPlane = makeShadowPlane(textures.contactShadow, 0.8 * scale);
  root.add(shadowPlane);

  return {
    root,
    body,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    muzzlePoint,
    coreMesh,
    jetGlowLeft,
    jetGlowRight,
    weaponMeshGroup,
    shadowPlane,
  };
}

export function createSkibidiModel(
  type: EnemyType,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): SkibidiRig {
  const root = new THREE.Group();
  const toiletBody = new THREE.Group();
  root.add(toiletBody);

  const scale =
    type === 'boss'
      ? 2.85
      : type === 'tank'
      ? 1.52
      : type === 'strider'
      ? 1.18
      : type === 'jetpack'
      ? 1.06
      : 0.98;
  toiletBody.scale.setScalar(scale);

  const flashMeshes: THREE.Mesh[] = [];
  const eyeMeshes: THREE.Mesh[] = [];

  // Porcelain vs Armored Steel vs Golden Boss
  const porcelainColor = type === 'boss' ? 0xfbbf24 : type === 'tank' ? 0x64748b : 0xf8fafc;
  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: porcelainColor,
    roughness: type === 'tank' ? 0.38 : 0.12,
    metalness: type === 'boss' ? 0.82 : type === 'tank' ? 0.65 : 0.04,
    clearcoat: type === 'tank' ? 0.35 : 1.0,
    clearcoatRoughness: 0.08,
  });

  const seatMat = new THREE.MeshStandardMaterial({
    color: type === 'boss' ? 0xfde047 : type === 'tank' ? 0x475569 : 0xe2e8f0,
    roughness: 0.22,
    metalness: type === 'boss' ? 0.78 : 0.08,
  });

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.3,
    metalness: 0.86,
  });

  const waterMat = new THREE.MeshStandardMaterial({
    map: textures.toiletWater,
    roughness: 0.08,
    metalness: 0.1,
  });

  // 1. Lathe-Sculpted Authentic Curved Porcelain Toilet Bowl & Pedestal Foot
  const bowlProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.42, 0.0),
    new THREE.Vector2(0.42, 0.08),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.26, 0.38),
    new THREE.Vector2(0.44, 0.56),
    new THREE.Vector2(0.56, 0.82),
    new THREE.Vector2(0.57, 0.94),
    new THREE.Vector2(0.47, 0.94),
    new THREE.Vector2(0.43, 0.72),
    new THREE.Vector2(0.0, 0.68),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlProfile, 24);
  const bowlMesh = new THREE.Mesh(bowlGeo, porcelainMat);
  bowlMesh.position.set(0, 0, 0.08);
  bowlMesh.castShadow = !isSoftwareGl;
  bowlMesh.receiveShadow = !isSoftwareGl;
  toiletBody.add(bowlMesh);
  flashMeshes.push(bowlMesh);

  // Toilet Seat Ring
  const seatRim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.075, 12, 24), seatMat);
  seatRim.rotation.x = Math.PI / 2;
  seatRim.position.set(0, 0.96, 0.08);
  toiletBody.add(seatRim);

  // Interior Swirl Water
  const interiorWater = new THREE.Mesh(new THREE.CircleGeometry(0.44, 20), waterMat);
  interiorWater.rotation.x = -Math.PI / 2;
  interiorWater.position.set(0, 0.84, 0.08);
  toiletBody.add(interiorWater);

  // 2. Beveled Cistern / Back Tank + Lid + Chrome Flush Handle
  const tankShape = createRoundedBoxShape(0.84, 0.4, 0.08);
  const tankGeo = new THREE.ExtrudeGeometry(tankShape, {
    depth: 0.82,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  tankGeo.rotateX(Math.PI / 2);
  tankGeo.center();
  const tank = new THREE.Mesh(tankGeo, porcelainMat);
  tank.position.set(0, 1.15, -0.38);
  tank.castShadow = !isSoftwareGl;
  toiletBody.add(tank);
  flashMeshes.push(tank);

  const tankLid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.09, 0.48), seatMat);
  tankLid.position.set(0, 1.62, -0.38);
  toiletBody.add(tankLid);

  const flushHandle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), metalMat);
  flushHandle.position.set(-0.48, 1.44, -0.25);
  toiletBody.add(flushHandle);

  // 3. Sculpted Expressive Skibidi Head Emerging from Bowl
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.9, 0.1);

  const skinMat = new THREE.MeshStandardMaterial({
    color: type === 'boss' ? 0xdca583 : 0xebb799,
    roughness: 0.62,
    metalness: 0.02,
  });

  // Neck with tapered profile
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.52, 14), skinMat);
  neck.position.y = 0.24;
  headGroup.add(neck);

  // Sculpted Cranium + Jaw
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 18), skinMat);
  headMesh.scale.set(0.94, 1.14, 0.98);
  headMesh.position.y = 0.64;
  headMesh.castShadow = !isSoftwareGl;
  headGroup.add(headMesh);
  flashMeshes.push(headMesh);

  // Sculpted Nose & Ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.63, 0.33);
  headGroup.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
    ear.scale.set(0.55, 1.1, 0.7);
    ear.position.set(side * 0.3, 0.64, 0.02);
    headGroup.add(ear);
  }

  // Brow ridge & Hair / Helmet / Crown
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.9 });
  if (type === 'grunt' || type === 'strider') {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat
    );
    hairCap.position.y = 0.67;
    hairCap.rotation.x = -0.15;
    headGroup.add(hairCap);
  }

  if (type === 'jetpack') {
    // Flight helmet & orange aviator visor
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      metalMat
    );
    helmet.position.y = 0.67;
    headGroup.add(helmet);
  }

  if (type === 'tank' || type === 'boss') {
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.14, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    visor.position.set(0, 0.7, 0.26);
    headGroup.add(visor);
    eyeMeshes.push(visor);
  } else {
    const eyeColor = type === 'jetpack' ? 0xf97316 : type === 'strider' ? 0x84cc16 : 0xef4444;
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeMat);
    eyeL.position.set(-0.11, 0.7, 0.28);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeMat);
    eyeR.position.set(0.11, 0.7, 0.28);
    headGroup.add(eyeL, eyeR);
    eyeMeshes.push(eyeL, eyeR);
  }

  // Expressive wide grin
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.09, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  mouth.position.set(0, 0.49, 0.28);
  headGroup.add(mouth);

  // Boss Crown & Twin Heavy Laser Cannons
  if (type === 'boss') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.22, 0.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.92, roughness: 0.18 })
    );
    crown.position.set(0, 1.0, 0);
    headGroup.add(crown);

    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.68), metalMat);
      pod.position.set(side * 0.72, 1.4, -0.14);
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.48, 12),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.4 })
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(side * 0.72, 1.4, 0.3);
      toiletBody.add(pod, barrel);
    }
  }

  toiletBody.add(headGroup);

  // 4. Class-Specific Attachments
  let thrusterFlameL: THREE.Mesh | undefined;
  let thrusterFlameR: THREE.Mesh | undefined;
  let legs: THREE.Group[] | undefined;

  if (type === 'jetpack') {
    toiletBody.position.y = 0.48;
    for (const side of [-1, 1]) {
      const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.6, 12), metalMat);
      thruster.position.set(side * 0.58, 1.05, -0.35);
      toiletBody.add(thruster);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.48, 10),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.88 })
      );
      flame.rotation.x = Math.PI;
      flame.position.set(side * 0.58, 0.55, -0.35);
      toiletBody.add(flame);
      if (side === -1) thrusterFlameL = flame;
      else thrusterFlameR = flame;
    }
  }

  if (type === 'strider') {
    toiletBody.position.y = 0.48;
    legs = [];
    const angles = [Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.25, -Math.PI * 0.75];
    angles.forEach((ang) => {
      const legGroup = new THREE.Group();
      legGroup.position.set(Math.cos(ang) * 0.35, 0.36, Math.sin(ang) * 0.35);
      legGroup.rotation.y = -ang;

      const femur = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.09), metalMat);
      femur.position.set(0.26, 0.14, 0);
      femur.rotation.z = 0.38;
      const joint = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x84cc16 })
      );
      joint.position.set(0.52, 0.24, 0);
      const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.025, 0.7, 8), metalMat);
      tibia.position.set(0.56, -0.14, 0);
      tibia.rotation.z = -0.18;
      legGroup.add(femur, joint, tibia);
      toiletBody.add(legGroup);
      legs!.push(legGroup);
    });
  }

  if (type === 'tank') {
    // Front reactive steel bumper & side rocket pods
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.35, 0.24), metalMat);
    bumper.position.set(0, 0.42, 0.55);
    toiletBody.add(bumper);

    for (const side of [-1, 1]) {
      const launcher = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.72), metalMat);
      launcher.position.set(side * 0.66, 1.22, -0.18);
      const tip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.14, 12),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      tip.rotation.x = Math.PI / 2;
      tip.position.set(side * 0.66, 1.22, 0.2);
      toiletBody.add(launcher, tip);
    }
  }

  const shadowPlane = makeShadowPlane(textures.contactShadow, 0.82 * scale);
  root.add(shadowPlane);

  return {
    root,
    headGroup,
    jawOrHead: headMesh,
    toiletBody,
    legs,
    thrusterFlameL,
    thrusterFlameR,
    eyeMeshes,
    flashMeshes,
    shadowPlane,
  };
}

export function createAllyModel(
  type: AllyType,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): AllyRig {
  const root = new THREE.Group();
  const darkSuit = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.76, metalness: 0.12 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const tieMat = new THREE.MeshStandardMaterial({
    color: type === 'speakerman' ? 0xe11d48 : 0x9333ea,
    roughness: 0.45,
  });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.28, metalness: 0.86 });

  // Humanoid Legs + Torso (grounded at y=0)
  for (const side of [-0.15, 0.15]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.18), darkSuit);
    leg.position.set(side, 0.36, 0);
    leg.castShadow = !isSoftwareGl;
    root.add(leg);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.68, 0.32), darkSuit);
  torso.position.y = 1.04;
  torso.castShadow = !isSoftwareGl;
  root.add(torso);

  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.42, 0.34), shirtMat);
  shirt.position.y = 1.12;
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.35), tieMat);
  tie.position.y = 1.1;
  root.add(shirt, tie);

  const turretHead = new THREE.Group();
  turretHead.position.y = 1.62;

  let emitterRing: THREE.Mesh;

  if (type === 'speakerman') {
    const speakerBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.46), metalMat);
    speakerBox.castShadow = !isSoftwareGl;
    turretHead.add(speakerBox);

    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.12, 0.12, 18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 })
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 0.24;
    turretHead.add(cone);

    emitterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.032, 10, 22),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    emitterRing.position.z = 0.26;
    turretHead.add(emitterRing);
  } else {
    const tvBox = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.56, 0.44), metalMat);
    tvBox.castShadow = !isSoftwareGl;
    turretHead.add(tvBox);

    emitterRing = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.42),
      new THREE.MeshBasicMaterial({ map: textures.tvScreen })
    );
    emitterRing.position.z = 0.225;
    turretHead.add(emitterRing);

    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.32, 8), metalMat);
      ant.position.set(side * 0.2, 0.38, -0.05);
      ant.rotation.z = side * -0.35;
      turretHead.add(ant);
    }
  }

  root.add(turretHead);

  const shadowPlane = makeShadowPlane(textures.contactShadow, 0.65);
  root.add(shadowPlane);

  return {
    root,
    turretHead,
    emitterRing,
    shadowPlane,
  };
}

export type PickupKind = 'health' | 'energy' | 'scrap' | 'overcharge';

export function createPickupModel(kind: PickupKind): THREE.Group {
  const group = new THREE.Group();
  const colorMap: Record<PickupKind, number> = {
    health: 0x22c55e,
    energy: 0x38bdf8,
    scrap: 0xfacc15,
    overcharge: 0xf97316,
  };
  const color = colorMap[kind];

  const coreMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.65,
  });

  if (kind === 'health') {
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.18), coreMat);
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), coreMat);
    group.add(h1, h2);
  } else if (kind === 'scrap') {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 6), coreMat);
    bolt.rotation.x = Math.PI / 2;
    group.add(bolt);
  } else {
    const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
    group.add(oct);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.52, 20),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.35;
  group.add(ring);

  return group;
}
