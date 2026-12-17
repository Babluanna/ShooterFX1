import * as THREE from 'three';

export interface ProceduralTextures {
  floorColor: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  wallRoughness: THREE.CanvasTexture;
  barrierColor: THREE.CanvasTexture;
  crateColor: THREE.CanvasTexture;
  gunMetalRoughness: THREE.CanvasTexture;
  gunGripBump: THREE.CanvasTexture;
  holoReticle: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  lightShaft: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const created: THREE.CanvasTexture[] = [];

  const register = (
    canvas: HTMLCanvasElement,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1,
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    created.push(tex);
    return tex;
  };

  // 1. Polished Industrial Concrete Floor Color
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#404852';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle concrete aggregate & wear variation
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1.5 + Math.random() * 11;
      const v = 50 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgba(${v}, ${v + 5}, ${v + 12}, 0.13)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Metallic expansion plate accents at tile corners
    ctx.fillStyle = '#2d343d';
    for (let x = 0; x < 512; x += 256) {
      for (let y = 0; y < 512; y += 256) {
        ctx.fillRect(x + 116, y + 116, 24, 24);
      }
    }

    // Tile grid seams
    ctx.strokeStyle = '#1e242c';
    ctx.lineWidth = 4;
    for (let p = 0; p <= 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }

    // Subtle beveled seam highlights
    ctx.strokeStyle = 'rgba(195, 212, 230, 0.12)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < 512; x += 128) {
      for (let y = 0; y < 512; y += 128) {
        ctx.strokeRect(x + 4, y + 4, 120, 120);
      }
    }

    // Subtle tactical floor guide stripe
    ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.fillRect(251, 0, 10, 512);

    var floorColor = register(c, true, 10, 12);
  }

  // 2. Floor Roughness Map (linear) — reflective polished patches + matte seams
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#686868';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const w = 10 + Math.random() * 34;
      const h = 6 + Math.random() * 18;
      const v = 68 + Math.floor(Math.random() * 90);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.22)`;
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = '#dcdcdc';
    ctx.lineWidth = 6;
    for (let p = 0; p <= 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    var floorRoughness = register(c, false, 10, 12);
  }

  // 3. Sci-Fi Composite Wall Panel
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#a4adb8';
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 2) {
      const v = 154 + Math.floor(Math.random() * 18);
      ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 9}, 0.2)`;
      ctx.fillRect(0, y, 512, 1);
    }

    // Architectural panel insets & chamfer seams
    ctx.strokeStyle = '#586370';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 248);
    ctx.strokeRect(4, 260, 504, 248);
    ctx.beginPath();
    ctx.moveTo(256, 4);
    ctx.lineTo(256, 508);
    ctx.stroke();

    // Inner bevel line
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.strokeRect(266, 10, 236, 236);

    // Ventilation louver panel in lower-right quadrant
    ctx.fillStyle = '#47525e';
    for (let vy = 320; vy < 440; vy += 18) {
      ctx.fillRect(300, vy, 160, 8);
    }

    // Corner rivets
    ctx.fillStyle = '#454f5b';
    const rivets = [
      [20, 20], [236, 20], [276, 20], [492, 20],
      [20, 234], [236, 234], [276, 234], [492, 234],
      [20, 276], [236, 276], [276, 276], [492, 276],
      [20, 492], [236, 492], [276, 492], [492, 492],
    ];
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    var wallColor = register(c, true, 4, 2);
  }

  // 4. Wall Roughness Map
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#9c9c9c';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#d4d4d4';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 248);
    ctx.strokeRect(4, 260, 504, 248);
    var wallRoughness = register(c, false, 4, 2);
  }

  // 5. Tactical Concrete/Polymer Barrier (clean white-grey composite with scuffs)
  {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#cfd5dc';
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 1100; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const v = 175 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, 0.16)`;
      ctx.fillRect(x, y, 7, 4);
    }

    // Dark lower kickplate & recessed groove
    ctx.fillStyle = '#687380';
    ctx.fillRect(0, 206, 512, 50);
    ctx.strokeStyle = '#5e6874';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 26, 476, 160);

    // Subtle tactical stencil marks
    ctx.fillStyle = '#333c46';
    ctx.fillRect(38, 44, 54, 7);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(38, 57, 30, 4);
    ctx.fillStyle = '#333c46';
    ctx.fillRect(426, 44, 48, 7);

    var barrierColor = register(c, true, 1, 1);
  }

  // 6. Tactical Cargo Crate
  {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#3d4650';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#1e242b';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 240);
    ctx.strokeStyle = '#576472';
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 200, 200);
    ctx.fillStyle = '#2b333c';
    for (let y = 52; y < 204; y += 26) {
      ctx.fillRect(44, y, 168, 12);
    }
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(36, 36, 32, 6);
    var crateColor = register(c, true, 1, 1);
  }

  // 7. Gun Metal Brushed Anisotropy / Roughness Map
  {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#565656';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 64 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${v}, ${v}, ${v})`;
      ctx.fillRect(0, y, 256, 1);
    }
    var gunMetalRoughness = register(c, false, 2, 2);
  }

  // 8. Gun Grip Knurled Diamond Texture
  {
    const [c, ctx] = makeCanvas(128, 128);
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#b8b8b8';
    ctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 12) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + 128, 0);
      ctx.lineTo(i, 128);
      ctx.stroke();
    }
    var gunGripBump = register(c, false, 3, 3);
  }

  // 9. Holographic Reticle Texture
  {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    const cx = 128;
    const cy = 128;

    ctx.strokeStyle = 'rgba(34, 211, 238, 0.96)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0.25, Math.PI * 0.5 - 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 46, Math.PI * 0.5 + 0.25, Math.PI - 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 46, Math.PI + 0.25, Math.PI * 1.5 - 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 46, Math.PI * 1.5 + 0.25, Math.PI * 2 - 0.25);
    ctx.stroke();

    ctx.lineWidth = 3;
    const ticks: [number, number, number, number][] = [
      [cx - 72, cy, cx - 32, cy],
      [cx + 32, cy, cx + 72, cy],
      [cx, cy - 72, cx, cy - 32],
      [cx, cy + 32, cx, cy + 72],
    ];
    for (const [x1, y1, x2, y2] of ticks) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fill();

    var holoReticle = new THREE.CanvasTexture(c);
    holoReticle.colorSpace = THREE.SRGBColorSpace;
    created.push(holoReticle);
  }

  // 10. Radial Contact Shadow
  {
    const [c, ctx] = makeCanvas(128, 128);
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.28)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    var contactShadow = new THREE.CanvasTexture(c);
    created.push(contactShadow);
  }

  // 11. Volumetric Skylight Shaft Gradient
  {
    const [c, ctx] = makeCanvas(128, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(219, 234, 254, 0.35)');
    grad.addColorStop(0.45, 'rgba(186, 230, 253, 0.12)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    var lightShaft = new THREE.CanvasTexture(c);
    lightShaft.colorSpace = THREE.SRGBColorSpace;
    created.push(lightShaft);
  }

  return {
    floorColor,
    floorRoughness,
    wallColor,
    wallRoughness,
    barrierColor,
    crateColor,
    gunMetalRoughness,
    gunGripBump,
    holoReticle,
    contactShadow,
    lightShaft,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
