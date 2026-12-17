import * as THREE from 'three';

export interface ProceduralTextures {
  floorColor: THREE.CanvasTexture;
  floorRoughness: THREE.CanvasTexture;
  wallColor: THREE.CanvasTexture;
  wallRoughness: THREE.CanvasTexture;
  barrierColor: THREE.CanvasTexture;
  crateColor: THREE.CanvasTexture;
  asphaltColor: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  containerColor: THREE.CanvasTexture;
  containerBump: THREE.CanvasTexture;
  marbleColor: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  woodColor: THREE.CanvasTexture;
  vaultSteelColor: THREE.CanvasTexture;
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
    ctx.fillStyle = '#2d343d';
    for (let x = 0; x < 512; x += 256) {
      for (let y = 0; y < 512; y += 256) {
        ctx.fillRect(x + 116, y + 116, 24, 24);
      }
    }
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
    ctx.strokeStyle = 'rgba(195, 212, 230, 0.12)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < 512; x += 128) {
      for (let y = 0; y < 512; y += 128) {
        ctx.strokeRect(x + 4, y + 4, 120, 120);
      }
    }
    ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.fillRect(251, 0, 10, 512);
    var floorColor = register(c, true, 10, 12);
  }

  // 2. Floor Roughness Map
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#686868';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 68 + Math.floor(Math.random() * 90);
      ctx.fillStyle = `rgba(${v}, ${v}, ${v}, 0.22)`;
      ctx.fillRect(x, y, 10 + Math.random() * 34, 6 + Math.random() * 18);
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
    ctx.strokeStyle = '#586370';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 504, 248);
    ctx.strokeRect(4, 260, 504, 248);
    ctx.beginPath();
    ctx.moveTo(256, 4);
    ctx.lineTo(256, 508);
    ctx.stroke();
    ctx.fillStyle = '#47525e';
    for (let vy = 320; vy < 440; vy += 18) {
      ctx.fillRect(300, vy, 160, 8);
    }
    var wallColor = register(c, true, 4, 2);
  }

  // 4. Wall Roughness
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

  // 5. Tactical Barrier
  {
    const [c, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#cfd5dc';
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 1100; i++) {
      const v = 175 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, 0.16)`;
      ctx.fillRect(Math.random() * 512, Math.random() * 256, 7, 4);
    }
    ctx.fillStyle = '#687380';
    ctx.fillRect(0, 206, 512, 50);
    ctx.strokeStyle = '#5e6874';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 26, 476, 160);
    ctx.fillStyle = '#333c46';
    ctx.fillRect(38, 44, 54, 7);
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(38, 57, 30, 4);
    var barrierColor = register(c, true, 1, 1);
  }

  // 6. Tactical Crate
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

  // 7. GTA-Style Wet Rain-Slicked Asphalt (Neon Harbor Docks)
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#1f242b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      const v = 22 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    // Asphalt expansion cracks
    ctx.strokeStyle = '#111519';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (Math.random() - 0.5) * 60;
        y += (Math.random() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Yellow weathered lane line
    ctx.fillStyle = 'rgba(234, 179, 8, 0.72)';
    ctx.fillRect(248, 24, 14, 180);
    ctx.fillRect(248, 274, 14, 180);
    var asphaltColor = register(c, true, 7, 8);
  }

  // 8. Asphalt Roughness (dark wet reflective puddles vs gritty asphalt)
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, 512, 512);
    // Rain puddles (very low roughness = mirror-like neon reflections!)
    for (let i = 0; i < 18; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const rad = 28 + Math.random() * 68;
      const g = ctx.createRadialGradient(px, py, 4, px, py, rad);
      g.addColorStop(0, 'rgba(18, 18, 18, 0.94)');
      g.addColorStop(0.65, 'rgba(42, 42, 42, 0.75)');
      g.addColorStop(1, 'rgba(180, 180, 180, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    var asphaltRoughness = register(c, false, 7, 8);
  }

  // 9. Asphalt Grain Bump
  {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3200; i++) {
      const v = 90 + Math.floor(Math.random() * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    var asphaltBump = register(c, false, 14, 16);
  }

  // 10. Corrugated Shipping Container Color & Bump
  {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#9aa5b1';
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, 0, 6, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(x + 7, 0, 4, 256);
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, 256, 256);
    var containerColor = register(c, true, 2, 1);

    const [cb, bctx] = makeCanvas(256, 256);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 16) {
      bctx.fillStyle = '#383838';
      bctx.fillRect(x, 0, 7, 256);
      bctx.fillStyle = '#d8d8d8';
      bctx.fillRect(x + 8, 0, 7, 256);
    }
    var containerBump = register(cb, false, 2, 1);
  }

  // 11. Polished Veined Italian Marble (Vice Vault Bank)
  {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#d9d4cb';
    ctx.fillRect(0, 0, 512, 512);
    // Subtle warm-ivory stone variation
    for (let i = 0; i < 900; i++) {
      const v = 198 + Math.floor(Math.random() * 34);
      ctx.fillStyle = `rgba(${v}, ${v - 5}, ${v - 12}, 0.16)`;
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 512, 8 + Math.random() * 26, 0, Math.PI * 2);
      ctx.fill();
    }
    // Marble mineral veins
    ctx.strokeStyle = 'rgba(110, 102, 92, 0.32)';
    ctx.lineWidth = 1.6;
    for (let v = 0; v < 14; v++) {
      ctx.beginPath();
      let x = Math.random() * 512;
      let y = Math.random() * 512;
      ctx.moveTo(x, y);
      for (let s = 0; s < 8; s++) {
        x += (Math.random() - 0.3) * 75;
        y += (Math.random() - 0.4) * 65;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Tile grout seams
    ctx.strokeStyle = 'rgba(85, 78, 70, 0.45)';
    ctx.lineWidth = 3;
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
    var marbleColor = register(c, true, 8, 10);

    const [mr, mctx] = makeCanvas(512, 512);
    mctx.fillStyle = '#363636'; // High gloss polished marble
    mctx.fillRect(0, 0, 512, 512);
    mctx.strokeStyle = '#c8c8c8';
    mctx.lineWidth = 4;
    for (let p = 0; p <= 512; p += 128) {
      mctx.beginPath();
      mctx.moveTo(p, 0);
      mctx.lineTo(p, 512);
      mctx.stroke();
      mctx.beginPath();
      mctx.moveTo(0, p);
      mctx.lineTo(512, p);
      mctx.stroke();
    }
    var marbleRoughness = register(mr, false, 8, 10);
  }

  // 12. Dark Walnut Architectural Wood (Bank Counters & Room Doors)
  {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#4e3322';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 55 + Math.floor(Math.sin(y * 0.14) * 14 + Math.random() * 14);
      ctx.fillStyle = `rgb(${shade + 18}, ${shade - 4}, ${shade - 18})`;
      ctx.fillRect(0, y, 256, 2);
    }
    ctx.strokeStyle = '#2d1c12';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 232, 232);
    var woodColor = register(c, true, 1, 1);
  }

  // 13. Brushed Vault Steel
  {
    const [c, ctx] = makeCanvas(256, 256);
    ctx.fillStyle = '#8b95a1';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 128 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 8})`;
      ctx.fillRect(0, y, 256, 1);
    }
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 240, 240);
    var vaultSteelColor = register(c, true, 2, 2);
  }

  // 14. Gun Metal Roughness & Grip Bump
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

  // 15. Holographic Reticle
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

  // 16. Contact Shadow & Light Shaft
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
    asphaltColor,
    asphaltRoughness,
    asphaltBump,
    containerColor,
    containerBump,
    marbleColor,
    marbleRoughness,
    woodColor,
    vaultSteelColor,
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
