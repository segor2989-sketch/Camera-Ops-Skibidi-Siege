import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export interface ArenaObstacle {
  x: number;
  z: number;
  radius: number;
  height: number;
}

export const ARENA_HALF_SIZE = 28; // Playable 56m x 56m plaza

export function buildMetroPlaza(
  scene: THREE.Scene,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): { obstacles: ArenaObstacle[]; monumentRing: THREE.Mesh; dispose: () => void } {
  const obstacles: ArenaObstacle[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Horizon-matched atmospheric sky & exponential fog
  const skyColor = new THREE.Color(0x0a111f);
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2(0x0a111f, 0.0095);

  // Balanced 3-Point Urban Twilight Lighting Rig
  const hemi = new THREE.HemisphereLight(0x8ecae6, 0x1e293b, 0.78);
  hemi.position.set(0, 50, 0);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffe8cc, 1.95);
  keyLight.position.set(24, 38, 20);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    const d = 34;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 95;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
  rimLight.position.set(-26, 20, -24);
  scene.add(rimLight);

  // 1. Extended Surrounding City Asphalt Avenue
  const outerGroundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.outerAsphalt,
      roughness: 0.9,
      metalness: 0.08,
    })
  );
  const outerGround = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(260, 260)), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = !isSoftwareGl;
  scene.add(outerGround);

  // Zebra Crosswalks & Road Markings on the avenues around the plaza
  const stripeMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.55 }));
  const stripeGeo = trackGeo(new THREE.PlaneGeometry(0.9, 3.6));
  for (let side = 0; side < 4; side++) {
    for (let s = -4; s <= 4; s++) {
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.rotation.x = -Math.PI / 2;
      if (side < 2) {
        stripe.position.set(s * 1.6, -0.03, (side === 0 ? -1 : 1) * (ARENA_HALF_SIZE + 4.8));
      } else {
        stripe.rotation.z = Math.PI / 2;
        stripe.position.set((side === 2 ? -1 : 1) * (ARENA_HALF_SIZE + 4.8), -0.03, s * 1.6);
      }
      scene.add(stripe);
    }
  }

  // 2. Elevated Playable Granite Metro Plaza Deck (y=0)
  const plazaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.plazaTile,
      roughness: 0.62,
      metalness: 0.16,
    })
  );
  const plazaDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(ARENA_HALF_SIZE * 2 + 2.2, 0.24, ARENA_HALF_SIZE * 2 + 2.2)),
    plazaMat
  );
  plazaDeck.position.y = -0.12;
  plazaDeck.receiveShadow = !isSoftwareGl;
  scene.add(plazaDeck);

  // Central Alliance Medallion Inlay
  const medallion = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(17, 17)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: textures.plazaMedallion,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    )
  );
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.y = 0.015;
  scene.add(medallion);

  // Glowing perimeter tactical boundary trim
  const trimMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.5 })
  );
  const edgeLen = ARENA_HALF_SIZE * 2 + 0.4;
  const edges: [number, number, number, number][] = [
    [0, -ARENA_HALF_SIZE, edgeLen, 0.22],
    [0, ARENA_HALF_SIZE, edgeLen, 0.22],
    [-ARENA_HALF_SIZE, 0, 0.22, edgeLen],
    [ARENA_HALF_SIZE, 0, 0.22, edgeLen],
  ];
  edges.forEach(([ex, ez, w, d]) => {
    const strip = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, d)), trimMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(ex, 0.02, ez);
    scene.add(strip);
  });

  // 3. Perimeter Illuminated Bollards (InstancedMesh)
  const bollardGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 1.05, 10));
  const bollardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38, metalness: 0.65 })
  );
  const bollardPositions: [number, number][] = [];
  for (let p = -ARENA_HALF_SIZE; p <= ARENA_HALF_SIZE; p += 4.5) {
    if (Math.abs(p) < 4.0) continue;
    bollardPositions.push([p, -ARENA_HALF_SIZE - 0.85]);
    bollardPositions.push([p, ARENA_HALF_SIZE + 0.85]);
    bollardPositions.push([-ARENA_HALF_SIZE - 0.85, p]);
    bollardPositions.push([ARENA_HALF_SIZE + 0.85, p]);
  }
  const bollardInst = new THREE.InstancedMesh(bollardGeo, bollardMat, bollardPositions.length);
  const dummy = new THREE.Object3D();
  bollardPositions.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.525, bz);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);
  });
  bollardInst.instanceMatrix.needsUpdate = true;
  bollardInst.computeBoundingSphere();
  bollardInst.castShadow = !isSoftwareGl;
  scene.add(bollardInst);

  // 4. Multi-Tiered Central Alliance Fountain & Hologram Monument
  const monoStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.55 })
  );
  const fountainBasin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.5, 0.55, 8)), monoStoneMat);
  fountainBasin.position.y = 0.275;
  fountainBasin.castShadow = !isSoftwareGl;
  fountainBasin.receiveShadow = !isSoftwareGl;
  scene.add(fountainBasin);

  const fountainWater = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(2.75, 2.75, 0.1, 8)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0369a1,
        emissiveIntensity: 0.6,
        roughness: 0.1,
      })
    )
  );
  fountainWater.position.y = 0.52;
  scene.add(fountainWater);

  const monoPedestal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.45, 1.4, 8)), monoStoneMat);
  monoPedestal.position.y = 1.1;
  monoPedestal.castShadow = !isSoftwareGl;
  scene.add(monoPedestal);

  const monoCore = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.92, 0)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.35,
        roughness: 0.14,
        metalness: 0.82,
      })
    )
  );
  monoCore.position.y = 2.95;
  scene.add(monoCore);

  const monumentRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.55, 0.065, 10, 32)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc }))
  );
  monumentRing.position.y = 2.95;
  scene.add(monumentRing);

  obstacles.push({ x: 0, z: 0, radius: 3.35, height: 3.2 });

  // 5. Symmetrical Plaza Planters with Multi-Crown Trees & Park Benches
  const planterCoords: [number, number][] = [
    [-12.5, -12.5],
    [12.5, -12.5],
    [-12.5, 12.5],
    [12.5, 12.5],
  ];
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.68, metalness: 0.14 }));
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x291d14, roughness: 0.95 }));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85, metalness: 0.02 }));
  const foliageDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88, metalness: 0.02 }));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 }));

  planterCoords.forEach(([px, pz]) => {
    const planter = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.85, 2.05, 0.85, 8)), stoneMat);
    planter.position.set(px, 0.425, pz);
    planter.castShadow = !isSoftwareGl;
    planter.receiveShadow = !isSoftwareGl;
    scene.add(planter);

    const soil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.6, 1.6, 0.12, 8)), soilMat);
    soil.position.set(px, 0.84, pz);
    scene.add(soil);

    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.3, 2.0, 8)), trunkMat);
    trunk.position.set(px, 1.7, pz);
    trunk.castShadow = !isSoftwareGl;
    scene.add(trunk);

    const crownMain = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(1.3, 1)), foliageMat);
    crownMain.position.set(px, 3.15, pz);
    crownMain.castShadow = !isSoftwareGl;
    const crownSub = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.95, 1)), foliageDarkMat);
    crownSub.position.set(px + 0.55, 2.75, pz - 0.4);
    crownSub.castShadow = !isSoftwareGl;
    scene.add(crownMain, crownSub);

    // Adjacent plaza bench
    const benchSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 0.12, 0.55)), woodMat);
    benchSeat.position.set(px, 0.48, pz + (pz > 0 ? -2.35 : 2.35));
    benchSeat.castShadow = !isSoftwareGl;
    scene.add(benchSeat);

    obstacles.push({ x: px, z: pz, radius: 2.1, height: 3.6 });
  });

  // 6. Beveled Concrete Jersey Barriers with Hazard Chevrons (ExtrudeGeometry)
  const barrierProfile = new THREE.Shape();
  barrierProfile.moveTo(-0.42, 0);
  barrierProfile.lineTo(0.42, 0);
  barrierProfile.lineTo(0.28, 0.35);
  barrierProfile.lineTo(0.16, 1.15);
  barrierProfile.lineTo(-0.16, 1.15);
  barrierProfile.lineTo(-0.28, 0.35);
  barrierProfile.closePath();

  const barrierGeo = trackGeo(
    new THREE.ExtrudeGeometry(barrierProfile, {
      depth: 2.8,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    })
  );
  barrierGeo.center();
  const barrierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.15 }));
  const hazardMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.hazardChevron }));

  const barrierSpots: [number, number, number][] = [
    [-16.5, 0, 0],
    [16.5, 0, 0],
    [0, -16.5, Math.PI / 2],
    [0, 16.5, Math.PI / 2],
  ];

  barrierSpots.forEach(([bx, bz, rotY]) => {
    const barGroup = new THREE.Group();
    barGroup.position.set(bx, 0.58, bz);
    barGroup.rotation.y = rotY;

    const barMesh = new THREE.Mesh(barrierGeo, barrierMat);
    barMesh.castShadow = !isSoftwareGl;
    barMesh.receiveShadow = !isSoftwareGl;
    barGroup.add(barMesh);

    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.22, 2.7)), hazardMat);
    stripe.position.y = 0.4;
    barGroup.add(stripe);

    scene.add(barGroup);
    obstacles.push({ x: bx, z: bz, radius: 1.55, height: 1.2 });
  });

  // 7. Double-Arm Ornate Streetlamps
  const lampPoleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.82 }));
  const lampBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  const lampSpots: [number, number][] = [
    [-25.5, -25.5],
    [25.5, -25.5],
    [-25.5, 25.5],
    [25.5, 25.5],
    [-26.5, -7],
    [-26.5, 7],
    [26.5, -7],
    [26.5, 7],
  ];
  lampSpots.forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.15, 6.2, 8)), lampPoleMat);
    pole.position.set(lx, 3.1, lz);
    scene.add(pole);

    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.12, 0.16)), lampPoleMat);
    arm.position.set(lx - Math.sign(lx) * 0.55, 6.1, lz);
    scene.add(arm);

    const bulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.12, 0.24)), lampBulbMat);
    bulb.position.set(lx - Math.sign(lx) * 0.95, 5.98, lz);
    scene.add(bulb);
  });

  // 8. Metro Station Glass & Steel Entrances (North & South Outer Plaza)
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.55,
    })
  );
  const metroSignMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));

  [-ARENA_HALF_SIZE - 9.5, ARENA_HALF_SIZE + 9.5].forEach((mz) => {
    const metroGroup = new THREE.Group();
    metroGroup.position.set(0, 0, mz);

    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 0.35, 5.2)), glassMat);
    roof.position.y = 4.2;
    roof.rotation.x = mz < 0 ? 0.14 : -0.14;
    metroGroup.add(roof);

    for (const sx of [-4.8, 4.8]) {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 4.2, 0.38)), lampPoleMat);
      col.position.set(sx, 2.1, 0);
      metroGroup.add(col);
    }

    const signBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 0.8, 0.35)), lampPoleMat);
    signBar.position.set(0, 4.7, mz < 0 ? 2.2 : -2.2);
    const signGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 0.45, 0.4)), metroSignMat);
    signGlow.position.set(0, 4.7, mz < 0 ? 2.2 : -2.2);
    metroGroup.add(signBar, signGlow);

    scene.add(metroGroup);
  });

  // 9. Elevated Monorail Viaduct Ring encircling the City
  const viaductMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 }));
  const railRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(45, 1.35, 8, 48)), viaductMat);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 8.5;
  scene.add(railRing);

  const railTrackGlow = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(45, 0.25, 6, 48)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }))
  );
  railTrackGlow.rotation.x = Math.PI / 2;
  railTrackGlow.position.y = 9.95;
  scene.add(railTrackGlow);

  // Viaduct Support Pylons
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pylon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 1.25, 8.5, 8)), stoneMat);
    pylon.position.set(Math.cos(a) * 45, 4.25, Math.sin(a) * 45);
    scene.add(pylon);
  }

  // 10. Multi-Tiered City Skyline & Illuminated Rooftop Billboards
  const buildingMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.buildingFacade,
      roughness: 0.55,
      metalness: 0.28,
    })
  );
  const rooftopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 }));
  const billboardMat = trackMat(new THREE.MeshBasicMaterial({ map: textures.billboardTex }));

  const ringCount = 30;
  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2;
    const dist = 54 + (i % 3) * 14;
    const bx = Math.cos(angle) * dist;
    const bz = Math.sin(angle) * dist;
    const w = 8 + (i % 4) * 2.8;
    const d = 8 + ((i + 1) % 3) * 2.8;
    const h = 18 + ((i * 7) % 28);

    const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), buildingMat);
    tower.position.set(bx, h / 2, bz);
    tower.rotation.y = -angle;
    scene.add(tower);

    // Upper stepped penthouse tier
    const tierH = 5 + (i % 4) * 2;
    const upper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.68, tierH, d * 0.68)), buildingMat);
    upper.position.set(bx, h + tierH / 2, bz);
    upper.rotation.y = -angle;
    scene.add(upper);

    const roofCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.72, 0.7, d * 0.72)), rooftopMat);
    roofCap.position.set(bx, h + tierH + 0.35, bz);
    roofCap.rotation.y = -angle;
    scene.add(roofCap);

    // Rooftop antenna or illuminated billboard on select buildings
    if (i % 5 === 0) {
      const board = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.5, 4.2)), billboardMat);
      board.position.set(bx * 0.9, h + 2.8, bz * 0.9);
      board.lookAt(0, h + 2.8, 0);
      scene.add(board);
    } else if (i % 3 === 0) {
      const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.22, 7.5, 6)), lampPoleMat);
      spire.position.set(bx, h + tierH + 3.8, bz);
      scene.add(spire);
    }
  }

  return {
    obstacles,
    monumentRing,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
