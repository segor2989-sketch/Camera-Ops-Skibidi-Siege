import * as THREE from 'three';

export interface ProceduralTextureSet {
  plazaTile: THREE.CanvasTexture;
  outerAsphalt: THREE.CanvasTexture;
  buildingFacade: THREE.CanvasTexture;
  cameraLens: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  warningRing: THREE.CanvasTexture;
  hazardChevron: THREE.CanvasTexture;
  plazaMedallion: THREE.CanvasTexture;
  toiletWater: THREE.CanvasTexture;
  tvScreen: THREE.CanvasTexture;
  billboardTex: THREE.CanvasTexture;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Granite Metro Plaza Paving Tile Texture
  const plazaCanvas = document.createElement('canvas');
  plazaCanvas.width = 512;
  plazaCanvas.height = 512;
  const pCtx = plazaCanvas.getContext('2d')!;
  pCtx.fillStyle = '#1c2434';
  pCtx.fillRect(0, 0, 512, 512);

  // Subtle alternating slate stone slabs
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const alt = (row + col) % 2 === 0;
      pCtx.fillStyle = alt ? '#20293b' : '#192130';
      pCtx.fillRect(col * 128 + 3, row * 128 + 3, 122, 122);
      // Subtle top-left bevel catchlight
      pCtx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      pCtx.lineWidth = 2;
      pCtx.strokeRect(col * 128 + 4, row * 128 + 4, 120, 120);
    }
  }

  // Granite mineral speckle
  for (let i = 0; i < 5200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 26 + Math.floor(Math.random() * 24);
    pCtx.fillStyle = `rgba(${shade}, ${shade + 8}, ${shade + 18}, 0.55)`;
    pCtx.fillRect(x, y, 2, 2);
  }

  // Crisp grout seams
  pCtx.strokeStyle = '#0d131f';
  pCtx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 128) {
    pCtx.beginPath();
    pCtx.moveTo(i, 0);
    pCtx.lineTo(i, 512);
    pCtx.stroke();
    pCtx.beginPath();
    pCtx.moveTo(0, i);
    pCtx.lineTo(512, i);
    pCtx.stroke();
  }

  // Subtle brass/cyan corner markers
  pCtx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  for (let x = 128; x < 512; x += 256) {
    for (let y = 128; y < 512; y += 256) {
      pCtx.fillRect(x - 4, y - 4, 8, 8);
    }
  }

  const plazaTile = new THREE.CanvasTexture(plazaCanvas);
  plazaTile.wrapS = THREE.RepeatWrapping;
  plazaTile.wrapT = THREE.RepeatWrapping;
  plazaTile.repeat.set(14, 14);
  plazaTile.colorSpace = THREE.SRGBColorSpace;
  plazaTile.anisotropy = maxAnisotropy;

  // 2. Outer Urban Street Asphalt Texture
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#111622';
  rCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 13 + Math.floor(Math.random() * 16);
    rCtx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
    rCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const outerAsphalt = new THREE.CanvasTexture(roadCanvas);
  outerAsphalt.wrapS = THREE.RepeatWrapping;
  outerAsphalt.wrapT = THREE.RepeatWrapping;
  outerAsphalt.repeat.set(28, 28);
  outerAsphalt.colorSpace = THREE.SRGBColorSpace;
  outerAsphalt.anisotropy = maxAnisotropy;

  // 3. Detailed City Skyscraper Facade Texture
  const bldCanvas = document.createElement('canvas');
  bldCanvas.width = 256;
  bldCanvas.height = 512;
  const bCtx = bldCanvas.getContext('2d')!;
  bCtx.fillStyle = '#0e1523';
  bCtx.fillRect(0, 0, 256, 512);

  // Horizontal structural spandrels
  for (let y = 0; y < 512; y += 28) {
    bCtx.fillStyle = '#162033';
    bCtx.fillRect(0, y, 256, 6);
  }
  // Office windows
  for (let y = 10; y < 496; y += 28) {
    for (let x = 12; x < 244; x += 26) {
      const lit = Math.random();
      if (lit > 0.7) {
        bCtx.fillStyle = lit > 0.92 ? '#38bdf8' : lit > 0.82 ? '#fbbf24' : '#cbd5e1';
      } else if (lit > 0.48) {
        bCtx.fillStyle = '#1e293b';
      } else {
        bCtx.fillStyle = '#131c2e';
      }
      bCtx.fillRect(x, y, 17, 17);
    }
  }
  const buildingFacade = new THREE.CanvasTexture(bldCanvas);
  buildingFacade.wrapS = THREE.RepeatWrapping;
  buildingFacade.wrapT = THREE.RepeatWrapping;
  buildingFacade.colorSpace = THREE.SRGBColorSpace;
  buildingFacade.anisotropy = maxAnisotropy;

  // 4. Multi-element Optical Camera Lens Iris Texture
  const lensCanvas = document.createElement('canvas');
  lensCanvas.width = 256;
  lensCanvas.height = 256;
  const lCtx = lensCanvas.getContext('2d')!;
  lCtx.fillStyle = '#030712';
  lCtx.fillRect(0, 0, 256, 256);

  const grad = lCtx.createRadialGradient(128, 128, 10, 128, 128, 122);
  grad.addColorStop(0, '#e0f2fe');
  grad.addColorStop(0.16, '#38bdf8');
  grad.addColorStop(0.38, '#0284c7');
  grad.addColorStop(0.62, '#0f172a');
  grad.addColorStop(0.86, '#1e293b');
  grad.addColorStop(1, '#020617');
  lCtx.fillStyle = grad;
  lCtx.beginPath();
  lCtx.arc(128, 128, 122, 0, Math.PI * 2);
  lCtx.fill();

  // Aperture shutter blades
  lCtx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
  lCtx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    lCtx.beginPath();
    lCtx.moveTo(128 + Math.cos(a) * 38, 128 + Math.sin(a) * 38);
    lCtx.lineTo(128 + Math.cos(a + 0.65) * 92, 128 + Math.sin(a + 0.65) * 92);
    lCtx.stroke();
  }

  lCtx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
  lCtx.lineWidth = 4;
  lCtx.beginPath();
  lCtx.arc(128, 128, 88, 0, Math.PI * 2);
  lCtx.stroke();

  lCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  lCtx.beginPath();
  lCtx.arc(92, 90, 17, 0, Math.PI * 2);
  lCtx.fill();

  const cameraLens = new THREE.CanvasTexture(lensCanvas);
  cameraLens.colorSpace = THREE.SRGBColorSpace;
  cameraLens.anisotropy = maxAnisotropy;

  // 5. Radial Contact Shadow Texture
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const sCtx = shCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  sGrad.addColorStop(0.58, 'rgba(0, 0, 0, 0.28)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);

  // 6. Ground Warning Telegraph Ring
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 256;
  wCanvas.height = 256;
  const wCtx = wCanvas.getContext('2d')!;
  const wGrad = wCtx.createRadialGradient(128, 128, 20, 128, 128, 122);
  wGrad.addColorStop(0, 'rgba(239, 68, 68, 0.08)');
  wGrad.addColorStop(0.75, 'rgba(239, 68, 68, 0.3)');
  wGrad.addColorStop(0.92, 'rgba(248, 113, 113, 0.9)');
  wGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  wCtx.fillStyle = wGrad;
  wCtx.beginPath();
  wCtx.arc(128, 128, 124, 0, Math.PI * 2);
  wCtx.fill();
  const warningRing = new THREE.CanvasTexture(wCanvas);
  warningRing.colorSpace = THREE.SRGBColorSpace;

  // 7. Hazard Chevron Stripes for Concrete Barriers
  const hzCanvas = document.createElement('canvas');
  hzCanvas.width = 256;
  hzCanvas.height = 64;
  const hCtx = hzCanvas.getContext('2d')!;
  hCtx.fillStyle = '#eab308';
  hCtx.fillRect(0, 0, 256, 64);
  hCtx.fillStyle = '#0f172a';
  for (let x = -64; x < 320; x += 48) {
    hCtx.beginPath();
    hCtx.moveTo(x, 0);
    hCtx.lineTo(x + 24, 0);
    hCtx.lineTo(x + 56, 64);
    hCtx.lineTo(x + 32, 64);
    hCtx.closePath();
    hCtx.fill();
  }
  const hazardChevron = new THREE.CanvasTexture(hzCanvas);
  hazardChevron.wrapS = THREE.RepeatWrapping;
  hazardChevron.colorSpace = THREE.SRGBColorSpace;
  hazardChevron.anisotropy = maxAnisotropy;

  // 8. Central Alliance Plaza Medallion
  const medCanvas = document.createElement('canvas');
  medCanvas.width = 512;
  medCanvas.height = 512;
  const mCtx = medCanvas.getContext('2d')!;
  mCtx.clearRect(0, 0, 512, 512);
  mCtx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  mCtx.lineWidth = 8;
  mCtx.beginPath();
  mCtx.arc(256, 256, 236, 0, Math.PI * 2);
  mCtx.stroke();

  mCtx.strokeStyle = 'rgba(245, 158, 11, 0.42)';
  mCtx.lineWidth = 4;
  mCtx.beginPath();
  mCtx.arc(256, 256, 196, 0, Math.PI * 2);
  mCtx.stroke();

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    mCtx.strokeStyle = i % 4 === 0 ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.35)';
    mCtx.lineWidth = i % 4 === 0 ? 5 : 2;
    mCtx.beginPath();
    mCtx.moveTo(256 + Math.cos(a) * 165, 256 + Math.sin(a) * 165);
    mCtx.lineTo(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232);
    mCtx.stroke();
  }
  const plazaMedallion = new THREE.CanvasTexture(medCanvas);
  plazaMedallion.colorSpace = THREE.SRGBColorSpace;
  plazaMedallion.anisotropy = maxAnisotropy;

  // 9. Toilet Bowl Water Swirl Texture
  const twCanvas = document.createElement('canvas');
  twCanvas.width = 128;
  twCanvas.height = 128;
  const twCtx = twCanvas.getContext('2d')!;
  const twGrad = twCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  twGrad.addColorStop(0, '#075985');
  twGrad.addColorStop(0.55, '#0ea5e9');
  twGrad.addColorStop(1, '#bae6fd');
  twCtx.fillStyle = twGrad;
  twCtx.fillRect(0, 0, 128, 128);
  twCtx.strokeStyle = 'rgba(255,255,255,0.45)';
  twCtx.lineWidth = 3;
  twCtx.beginPath();
  twCtx.arc(64, 64, 34, 0, Math.PI * 1.4);
  twCtx.stroke();
  const toiletWater = new THREE.CanvasTexture(twCanvas);
  toiletWater.colorSpace = THREE.SRGBColorSpace;

  // 10. TV Man Screen Hypnosis Waveform Texture
  const tvCanvas = document.createElement('canvas');
  tvCanvas.width = 256;
  tvCanvas.height = 160;
  const tvCtx = tvCanvas.getContext('2d')!;
  tvCtx.fillStyle = '#1e0b36';
  tvCtx.fillRect(0, 0, 256, 160);
  for (let r = 20; r <= 120; r += 22) {
    tvCtx.strokeStyle = r % 44 === 0 ? '#c084fc' : '#a855f7';
    tvCtx.lineWidth = 4;
    tvCtx.beginPath();
    tvCtx.arc(128, 80, r, 0, Math.PI * 2);
    tvCtx.stroke();
  }
  tvCtx.fillStyle = '#f3e8ff';
  tvCtx.beginPath();
  tvCtx.arc(128, 80, 12, 0, Math.PI * 2);
  tvCtx.fill();
  const tvScreen = new THREE.CanvasTexture(tvCanvas);
  tvScreen.colorSpace = THREE.SRGBColorSpace;

  // 11. Illuminated Rooftop Billboard Texture
  const bbCanvas = document.createElement('canvas');
  bbCanvas.width = 256;
  bbCanvas.height = 128;
  const bbCtx = bbCanvas.getContext('2d')!;
  bbCtx.fillStyle = '#071124';
  bbCtx.fillRect(0, 0, 256, 128);
  bbCtx.strokeStyle = '#38bdf8';
  bbCtx.lineWidth = 6;
  bbCtx.strokeRect(6, 6, 244, 116);
  bbCtx.fillStyle = '#38bdf8';
  bbCtx.beginPath();
  bbCtx.arc(54, 64, 28, 0, Math.PI * 2);
  bbCtx.fill();
  bbCtx.fillStyle = '#071124';
  bbCtx.beginPath();
  bbCtx.arc(54, 64, 12, 0, Math.PI * 2);
  bbCtx.fill();
  bbCtx.fillStyle = '#f8fafc';
  bbCtx.font = 'bold 28px sans-serif';
  bbCtx.fillText('METRO 07', 96, 60);
  bbCtx.fillStyle = '#f59e0b';
  bbCtx.font = 'bold 18px sans-serif';
  bbCtx.fillText('ALLIANCE ZONE', 96, 88);
  const billboardTex = new THREE.CanvasTexture(bbCanvas);
  billboardTex.colorSpace = THREE.SRGBColorSpace;
  billboardTex.anisotropy = maxAnisotropy;

  return {
    plazaTile,
    outerAsphalt,
    buildingFacade,
    cameraLens,
    contactShadow,
    warningRing,
    hazardChevron,
    plazaMedallion,
    toiletWater,
    tvScreen,
    billboardTex,
  };
}
