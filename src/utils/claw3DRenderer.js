// Studio-Smooth 3D Pastel UFO Catcher / Claw Machine Renderer (Zero External Dependencies)
// Grounded in real pastel Japanese UFO Catcher & modern mall claw machine architecture:
// - Backlit pastel stage backdrop panel (perspective-mapped 3D quad)
// - Brushed satin-aluminum corner extrusions + warm vertical interior LED strip lights
// - Crystal-clear beveled acrylic prize chute with corner brackets & cushioned drop pit
// - Dual-axis metallic overhead gantry + iconic coiled spiral power cord + braided steel cable
// - Sculpted 3-prong UFO solenoid claw with curved stainless talons & pastel silicone tip sleeves
// - 256x256 supersampled velvety 3D plushie sprites with subtle yaw parallax & stitched plush details

const CABINET = {
  left: -1.32,
  right: 1.32,
  back: -0.82,
  front: 0.82,
  consoleFront: 1.40,
  consoleTopY: -0.09,
  consoleLipY: -0.25,
  skirtFront: 1.24,
  baseBottom: -0.54,
  floor: 0.0,
  ceiling: 1.52,
  railY: 1.43
};

const CHUTE = {
  x0: -1.24,
  x1: -0.70,
  z0: 0.22,
  z1: 0.78,
  topY: 0.48
};

// Offscreen 256x256 supersampled plushie sprite cache for silky-smooth anti-aliased rendering
const PLUSHIE_CACHE = new Map();
const SPRITE_SIZE = 256;

function drawRoundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function lerpPt(a, b, t) {
  return {
    sx: a.sx + (b.sx - a.sx) * t,
    sy: a.sy + (b.sy - a.sy) * t
  };
}

// Orbiting 3D perspective projector supporting full cabinet + projecting arcade control console
function createProjector(width, height, camYawRad, camPitchRad) {
  const cosY = Math.cos(camYawRad);
  const sinY = Math.sin(camYawRad);
  const cosP = Math.cos(camPitchRad);
  const sinP = Math.sin(camPitchRad);

  const camDist = 4.42;
  const targetY = 0.50;
  const targetZ = 0.18;
  const fovScale = Math.min(width * 0.94, height * 1.32);
  const cx = width * 0.5;
  const cy = height * 0.485;

  return function project(x, y, z) {
    const dy = y - targetY;
    const dz = z - targetZ;
    const rx = x * cosY - dz * sinY;
    const rz = x * sinY + dz * cosY;

    const py = dy * cosP - rz * sinP;
    const pz = dy * sinP + rz * cosP;

    const depth = camDist - pz;
    const safeDepth = Math.max(0.55, depth);
    const scale = fovScale / safeDepth;

    return {
      sx: cx + rx * scale,
      sy: cy - py * scale,
      scale,
      depth: safeDepth,
      rx,
      rz
    };
  };
}

function drawQuad(ctx, p0, p1, p2, p3, fillStyle, strokeStyle, lineWidth = 1.4) {
  ctx.beginPath();
  ctx.moveTo(p0.sx, p0.sy);
  ctx.lineTo(p1.sx, p1.sy);
  ctx.lineTo(p2.sx, p2.sy);
  ctx.lineTo(p3.sx, p3.sy);
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function draw3DLine(ctx, a, b, color, width, cap = 'round') {
  ctx.beginPath();
  ctx.moveTo(a.sx, a.sy);
  ctx.lineTo(b.sx, b.sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = cap;
  ctx.stroke();
}

// Smooth satin-aluminum / chrome cylindrical beam (soft shadow edge + brushed metal body + bright specular streak)
function drawSatinRail(ctx, a, b, radiusPx, edgeColor = 'rgba(74, 37, 17, 0.52)', bodyColor = '#D8E0E8', sheenColor = '#FFFFFF') {
  draw3DLine(ctx, a, b, edgeColor, Math.max(3.2, radiusPx * 2.1));
  draw3DLine(ctx, a, b, bodyColor, Math.max(1.8, radiusPx * 1.38));
  const dx = b.sx - a.sx;
  const dy = b.sy - a.sy;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = (-dy / len) * Math.max(0.6, radiusPx * 0.28);
  const ny = (dx / len) * Math.max(0.6, radiusPx * 0.28);
  ctx.beginPath();
  ctx.moveTo(a.sx + nx, a.sy + ny);
  ctx.lineTo(b.sx + nx, b.sy + ny);
  ctx.strokeStyle = sheenColor;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = Math.max(0.9, radiusPx * 0.42);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.globalAlpha = 1;
}

// Draw backlit stage artwork onto the 3D back wall using perspective-subdivided affine strips
function drawPerspectiveBackdrop(ctx, img, project, btl, btr, bbr, bbl) {
  const w = img.naturalWidth || img.width || 1280;
  const h = img.naturalHeight || img.height || 720;
  if (!w || !h) return;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(btl.sx, btl.sy);
  ctx.lineTo(btr.sx, btr.sy);
  ctx.lineTo(bbr.sx, bbr.sy);
  ctx.lineTo(bbl.sx, bbl.sy);
  ctx.closePath();
  ctx.clip();

  const slices = 8;
  for (let i = 0; i < slices; i += 1) {
    const t0 = i / slices;
    const t1 = (i + 1) / slices;
    const x0w = CABINET.left + (CABINET.right - CABINET.left) * t0;
    const x1w = CABINET.left + (CABINET.right - CABINET.left) * t1;

    const pTL = project(x0w, CABINET.ceiling, CABINET.back);
    const pTR = project(x1w, CABINET.ceiling, CABINET.back);
    const pBR = project(x1w, CABINET.floor, CABINET.back);
    const pBL = project(x0w, CABINET.floor, CABINET.back);

    const u0 = t0 * w;
    const u1 = t1 * w;
    const du = Math.max(0.001, u1 - u0);

    // Upper-left triangle (TL, TR, BL)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pTL.sx - 0.6, pTL.sy - 0.6);
    ctx.lineTo(pTR.sx + 0.6, pTR.sy - 0.6);
    ctx.lineTo(pBL.sx - 0.6, pBL.sy + 0.6);
    ctx.closePath();
    ctx.clip();

    const a1 = (pTR.sx - pTL.sx) / du;
    const b1 = (pTR.sy - pTL.sy) / du;
    const c1 = (pBL.sx - pTL.sx) / h;
    const d1 = (pBL.sy - pTL.sy) / h;
    const e1 = pTL.sx - a1 * u0;
    const f1 = pTL.sy - b1 * u0;
    ctx.transform(a1, b1, c1, d1, e1, f1);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();

    // Lower-right triangle (TR, BR, BL) anchored at BR (u1, h)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pTR.sx + 0.6, pTR.sy - 0.6);
    ctx.lineTo(pBR.sx + 0.6, pBR.sy + 0.6);
    ctx.lineTo(pBL.sx - 0.6, pBL.sy + 0.6);
    ctx.closePath();
    ctx.clip();

    const a2 = (pBR.sx - pBL.sx) / du;
    const b2 = (pBR.sy - pBL.sy) / du;
    const c2 = (pBR.sx - pTR.sx) / h;
    const d2 = (pBR.sy - pTR.sy) / h;
    const e2 = pBR.sx - a2 * u1 - c2 * h;
    const f2 = pBR.sy - b2 * u1 - d2 * h;
    ctx.transform(a2, b2, c2, d2, e2, f2);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.restore();
  }

  ctx.restore();
}

// Render a heavy, chunky, deeply sculpted 3D plush/fruit onto a 256x256 supersampled offscreen canvas
function renderPlushieToCanvas(artId, faceShiftNorm) {
  const off = document.createElement('canvas');
  off.width = SPRITE_SIZE;
  off.height = SPRITE_SIZE;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const cx = SPRITE_SIZE * 0.5;
  const cy = SPRITE_SIZE * 0.5;
  const r = SPRITE_SIZE * 0.37;
  const faceShiftX = faceShiftNorm * r;
  // Subtle key-light shift as user orbits around the 3D plushie so highlights wrap across the curved surface
  const lightShiftX = faceShiftNorm * r * 0.45;

  ctx.save();
  ctx.translate(cx, cy);

  // Soft harmonized deep rim stroke (gives solid mass without wireframe harshness)
  const softRim = 'rgba(84, 32, 26, 0.62)';
  const deepBerry = '#5E1A2D';
  const strokeW = r * 0.046;

  // Tiny woven ivory "BP" fabric plush tag tucked on the right hip
  const drawPlushTag = () => {
    ctx.save();
    ctx.translate(r * 0.85, r * 0.30);
    ctx.rotate(0.28);
    ctx.shadowColor = 'rgba(64, 24, 18, 0.25)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = 'rgba(122, 68, 56, 0.45)';
    ctx.lineWidth = 2;
    drawRoundRectPath(ctx, -r * 0.04, -r * 0.11, r * 0.24, r * 0.22, r * 0.05);
    ctx.fill();
    ctx.stroke();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#E11D48';
    ctx.font = `800 ${Math.round(r * 0.12)}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BP', r * 0.09, 0.5);
    ctx.restore();
  };

  // Weighted stuffed legs & chunky 3D shoes with belly-cast occlusion shadow at the top of each leg
  const drawStripedLegs = () => {
    const legW = r * 0.24;
    const legH = r * 0.35;
    const legY = r * 0.69;
    [-0.30, 0.06].forEach((lx) => {
      const x0 = lx * r;
      const lGrad = ctx.createLinearGradient(x0, legY, x0 + legW, legY);
      lGrad.addColorStop(0, '#FFFFFF');
      lGrad.addColorStop(0.62, '#F7E7EB');
      lGrad.addColorStop(1, '#C7A4AE');
      ctx.fillStyle = lGrad;
      ctx.strokeStyle = softRim;
      ctx.lineWidth = strokeW * 0.85;
      drawRoundRectPath(ctx, x0, legY, legW, legH, legW * 0.42);
      ctx.fill();
      ctx.stroke();

      // Knit stripes
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(x0 + 2, legY + legH * 0.32, legW - 4, legH * 0.16);
      ctx.fillRect(x0 + 2, legY + legH * 0.60, legW - 4, legH * 0.16);

      // Deep under-belly cast shadow across upper thigh (grounds legs beneath heavy body!)
      const topSh = ctx.createLinearGradient(x0, legY, x0, legY + legH * 0.42);
      topSh.addColorStop(0, 'rgba(74, 24, 28, 0.52)');
      topSh.addColorStop(1, 'rgba(74, 24, 28, 0)');
      ctx.fillStyle = topSh;
      drawRoundRectPath(ctx, x0, legY, legW, legH * 0.45, legW * 0.35);
      ctx.fill();

      // Chunky 3D rounded plushie shoe with glossy toe & dark sole
      const shoeGrad = ctx.createRadialGradient(
        x0 + legW * 0.36,
        legY + legH - r * 0.03,
        r * 0.02,
        x0 + legW * 0.5,
        legY + legH + r * 0.02,
        legW * 0.92
      );
      shoeGrad.addColorStop(0, '#8E5233');
      shoeGrad.addColorStop(0.55, '#5C2C14');
      shoeGrad.addColorStop(1, '#331507');
      ctx.fillStyle = shoeGrad;
      ctx.beginPath();
      ctx.ellipse(x0 + legW * 0.5, legY + legH + r * 0.02, legW * 0.70, legW * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.beginPath();
      ctx.ellipse(x0 + legW * 0.34, legY + legH - r * 0.03, legW * 0.22, legW * 0.09, -0.2, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  // Sculpted 3D thick felt leaves with midrib ridge & underside depth
  const drawLeaves = () => {
    // Sturdy brown-green stem
    ctx.strokeStyle = '#4D7C0F';
    ctx.lineWidth = r * 0.082;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.70);
    ctx.quadraticCurveTo(-r * 0.04, -r * 0.90, 0, -r * 1.03);
    ctx.stroke();

    // Left thick leaf with bottom core shadow
    const lf1 = ctx.createLinearGradient(-r * 0.48, -r * 1.04, 0, -r * 0.70);
    lf1.addColorStop(0, '#D9F99D');
    lf1.addColorStop(0.45, '#84CC16');
    lf1.addColorStop(0.85, '#3F6212');
    lf1.addColorStop(1, '#365314');
    ctx.fillStyle = lf1;
    ctx.strokeStyle = 'rgba(54, 83, 20, 0.65)';
    ctx.lineWidth = strokeW * 0.78;
    ctx.beginPath();
    ctx.ellipse(-r * 0.23, -r * 0.89, r * 0.28, r * 0.145, -0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right thick leaf
    const lf2 = ctx.createLinearGradient(0, -r * 1.04, r * 0.48, -r * 0.70);
    lf2.addColorStop(0, '#ECFCCB');
    lf2.addColorStop(0.42, '#A3E635');
    lf2.addColorStop(0.84, '#4D7C0F');
    lf2.addColorStop(1, '#365314');
    ctx.fillStyle = lf2;
    ctx.beginPath();
    ctx.ellipse(r * 0.23, -r * 0.89, r * 0.28, r * 0.145, 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular ridge along both leaves
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = r * 0.032;
    ctx.beginPath();
    ctx.moveTo(r * 0.06, -r * 0.87);
    ctx.lineTo(r * 0.35, -r * 0.94);
    ctx.moveTo(-r * 0.08, -r * 0.87);
    ctx.lineTo(-r * 0.34, -r * 0.94);
    ctx.stroke();
  };

  // Heavy, deeply sculpted 3D peach body (full key/midtone/deep core terminator/floor bounce rim + cast leaf shadow!)
  const drawPeachBody = () => {
    ctx.save();
    // Plumper, bottom-heavy settled peach silhouette (wider low belly = unmistakable physical weight!)
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.76);
    ctx.bezierCurveTo(-r * 0.76, -r * 0.92, -r * 1.08, -r * 0.16, -r * 0.98, r * 0.40);
    ctx.bezierCurveTo(-r * 0.88, r * 0.92, -r * 0.34, r * 1.02, 0, r * 0.90);
    ctx.bezierCurveTo(r * 0.34, r * 1.02, r * 0.88, r * 0.92, r * 0.98, r * 0.40);
    ctx.bezierCurveTo(r * 1.08, -r * 0.16, r * 0.76, -r * 0.92, 0, -r * 0.76);
    ctx.closePath();

    // Deep sculptural 3D spherical lighting with strong dark-berry core shadow band
    const grad = ctx.createRadialGradient(
      -r * 0.34 + lightShiftX,
      -r * 0.42,
      r * 0.05,
      r * 0.04,
      r * 0.06,
      r * 1.18
    );
    grad.addColorStop(0, '#FFE0E6');
    grad.addColorStop(0.20, '#FFA8B8');
    grad.addColorStop(0.50, '#F95C7A');
    grad.addColorStop(0.76, '#BE2649');
    grad.addColorStop(0.91, '#8F1634'); // Rich deep core shadow terminator = real 3D mass!
    grad.addColorStop(1, '#CC3B5E'); // Subtle ambient rim lift
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Sculpted 3D vertical peach cleft valley (two plump 3D lobes!)
    const cleftGrad = ctx.createLinearGradient(faceShiftX * 0.25 - r * 0.22, -r * 0.78, faceShiftX * 0.25 + r * 0.22, -r * 0.78);
    cleftGrad.addColorStop(0, 'rgba(130, 18, 44, 0)');
    cleftGrad.addColorStop(0.45, 'rgba(130, 18, 44, 0.26)');
    cleftGrad.addColorStop(0.65, 'rgba(255, 224, 232, 0.18)');
    cleftGrad.addColorStop(1, 'rgba(255, 224, 232, 0)');
    ctx.fillStyle = cleftGrad;
    ctx.fillRect(-r, -r * 0.82, r * 2, r * 0.56);

    // Secondary soft top highlight on right peach lobe for unmistakable 3D form
    const lobe2 = ctx.createRadialGradient(r * 0.42 + lightShiftX * 0.6, -r * 0.46, r * 0.02, r * 0.42, -r * 0.44, r * 0.34);
    lobe2.addColorStop(0, 'rgba(255, 232, 238, 0.38)');
    lobe2.addColorStop(1, 'rgba(255, 232, 238, 0)');
    ctx.fillStyle = lobe2;
    ctx.beginPath();
    ctx.ellipse(r * 0.42 + lightShiftX * 0.5, -r * 0.44, r * 0.30, r * 0.18, 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Grounded underside gravity shadow along very bottom belly
    const botShadow = ctx.createLinearGradient(0, r * 0.46, 0, r * 1.02);
    botShadow.addColorStop(0, 'rgba(74, 14, 28, 0)');
    botShadow.addColorStop(0.65, 'rgba(74, 14, 28, 0.28)');
    botShadow.addColorStop(1, 'rgba(54, 10, 20, 0.46)');
    ctx.fillStyle = botShadow;
    ctx.fillRect(-r * 1.2, r * 0.44, r * 2.4, r * 0.65);

    // Warm reflected pastel floor bounce light glowing softly along the lower-right curve
    const bounceGrad = ctx.createRadialGradient(r * 0.48, r * 0.72, r * 0.04, r * 0.36, r * 0.66, r * 0.60);
    bounceGrad.addColorStop(0, 'rgba(255, 218, 228, 0.50)');
    bounceGrad.addColorStop(1, 'rgba(255, 218, 228, 0)');
    ctx.fillStyle = bounceGrad;
    ctx.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);

    // Soft cast shadow dropped by the top leaves directly onto the peach crown!
    const leafSh = ctx.createRadialGradient(0, -r * 0.76, r * 0.06, 0, -r * 0.74, r * 0.46);
    leafSh.addColorStop(0, 'rgba(74, 20, 24, 0.36)');
    leafSh.addColorStop(0.7, 'rgba(74, 20, 24, 0.14)');
    leafSh.addColorStop(1, 'rgba(74, 20, 24, 0)');
    ctx.fillStyle = leafSh;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.74, r * 0.46, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp studio softbox key highlight on upper-left cheek
    const sheenGrad = ctx.createRadialGradient(
      -r * 0.42 + lightShiftX,
      -r * 0.46,
      r * 0.02,
      -r * 0.40 + lightShiftX,
      -r * 0.44,
      r * 0.38
    );
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
    sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)');
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheenGrad;
    ctx.beginPath();
    ctx.ellipse(-r * 0.40 + lightShiftX, -r * 0.44, r * 0.32, r * 0.18, -0.56, 0, Math.PI * 2);
    ctx.fill();

    // Subtle plush perimeter stitching
    ctx.setLineDash([r * 0.06, r * 0.07]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = r * 0.022;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.strokeStyle = softRim;
    ctx.lineWidth = strokeW;
    ctx.stroke();
    ctx.restore();
  };

  // Glossy embroidered 3D plush eyes with subtle lid depth + airbrushed cheeks
  const drawEmbroideredEyes = (eyeY = -r * 0.05, withCheeks = true) => {
    if (withCheeks) {
      [-0.47, 0.47].forEach((bx) => {
        const cxB = bx * r + faceShiftX;
        const chGrad = ctx.createRadialGradient(cxB, eyeY + r * 0.22, r * 0.02, cxB, eyeY + r * 0.22, r * 0.19);
        chGrad.addColorStop(0, 'rgba(255, 42, 86, 0.50)');
        chGrad.addColorStop(1, 'rgba(255, 42, 86, 0)');
        ctx.fillStyle = chGrad;
        ctx.beginPath();
        ctx.ellipse(cxB, eyeY + r * 0.22, r * 0.19, r * 0.11, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    [-0.27, 0.27].forEach((ex) => {
      const cxE = ex * r + faceShiftX;
      // Subtle recessed socket shadow behind white sclera
      ctx.fillStyle = 'rgba(92, 24, 38, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cxE, eyeY + r * 0.022, r * 0.168, r * 0.215, 0, 0, Math.PI * 2);
      ctx.fill();

      // Curved shaded white eyeball
      const scleraGrad = ctx.createRadialGradient(cxE - r * 0.04, eyeY - r * 0.06, r * 0.02, cxE, eyeY, r * 0.22);
      scleraGrad.addColorStop(0, '#FFFFFF');
      scleraGrad.addColorStop(0.75, '#F8EEF0');
      scleraGrad.addColorStop(1, '#DEC7CE');
      ctx.fillStyle = scleraGrad;
      ctx.strokeStyle = 'rgba(74, 37, 17, 0.36)';
      ctx.lineWidth = strokeW * 0.45;
      ctx.beginPath();
      ctx.ellipse(cxE, eyeY, r * 0.16, r * 0.21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Deep espresso-to-warm-amber iris
      const irisGrad = ctx.createLinearGradient(cxE, eyeY - r * 0.12, cxE, eyeY + r * 0.14);
      irisGrad.addColorStop(0, '#2B1207');
      irisGrad.addColorStop(0.66, '#4A2511');
      irisGrad.addColorStop(1, '#9A542D');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(cxE + r * 0.014, eyeY + r * 0.024, r * 0.104, r * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Double glossy catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cxE + r * 0.048, eyeY - r * 0.042, r * 0.046, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cxE - r * 0.032, eyeY + r * 0.068, r * 0.021, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  if (artId === 'knight') {
    // Polished beveled metallic broadsword behind right shoulder
    ctx.save();
    ctx.translate(r * 0.58, -r * 0.56);
    ctx.rotate(0.42);
    const swGrad = ctx.createLinearGradient(-r * 0.11, 0, r * 0.11, 0);
    swGrad.addColorStop(0, '#FFFFFF');
    swGrad.addColorStop(0.46, '#CBD5E1');
    swGrad.addColorStop(0.52, '#64748B');
    swGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = swGrad;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.65)';
    ctx.lineWidth = strokeW * 0.72;
    drawRoundRectPath(ctx, -r * 0.11, -r * 0.66, r * 0.22, r * 0.90, r * 0.08);
    ctx.fill();
    ctx.stroke();

    const gdGrad = ctx.createLinearGradient(-r * 0.24, r * 0.06, r * 0.24, r * 0.18);
    gdGrad.addColorStop(0, '#FFF5C0');
    gdGrad.addColorStop(0.5, '#FFC700');
    gdGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = gdGrad;
    ctx.strokeStyle = softRim;
    drawRoundRectPath(ctx, -r * 0.24, r * 0.06, r * 0.48, r * 0.13, r * 0.06);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawPlushTag();
    drawStripedLegs();
    drawLeaves();
    drawPeachBody();
    drawEmbroideredEyes(-r * 0.06, true);

    // Friendly eyebrows
    ctx.strokeStyle = '#4A2511';
    ctx.lineWidth = r * 0.044;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.36 + faceShiftX, -r * 0.31);
    ctx.quadraticCurveTo(-r * 0.26 + faceShiftX, -r * 0.36, -r * 0.17 + faceShiftX, -r * 0.30);
    ctx.moveTo(r * 0.17 + faceShiftX, -r * 0.30);
    ctx.quadraticCurveTo(r * 0.26 + faceShiftX, -r * 0.36, r * 0.36 + faceShiftX, -r * 0.31);
    ctx.stroke();

    // Cheerful open smile
    ctx.fillStyle = deepBerry;
    ctx.beginPath();
    ctx.arc(faceShiftX, r * 0.21, r * 0.15, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(faceShiftX, r * 0.31, r * 0.08, r * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cast shadow beneath warrior belt onto lower belly
    ctx.strokeStyle = 'rgba(64, 16, 26, 0.36)';
    ctx.lineWidth = r * 0.15;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.80, r * 0.50);
    ctx.quadraticCurveTo(faceShiftX * 0.6, r * 0.71, r * 0.80, r * 0.47);
    ctx.stroke();

    // Rich 3D leather warrior belt + embossed gold buckle
    ctx.strokeStyle = '#5C2910';
    ctx.lineWidth = r * 0.135;
    ctx.beginPath();
    ctx.moveTo(-r * 0.83, r * 0.45);
    ctx.quadraticCurveTo(faceShiftX * 0.6, r * 0.66, r * 0.83, r * 0.42);
    ctx.stroke();

    const bkGrad = ctx.createLinearGradient(-r * 0.17, r * 0.42, r * 0.17, r * 0.65);
    bkGrad.addColorStop(0, '#FFF8C8');
    bkGrad.addColorStop(0.45, '#FFC700');
    bkGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = bkGrad;
    ctx.strokeStyle = softRim;
    ctx.lineWidth = strokeW * 0.72;
    drawRoundRectPath(ctx, -r * 0.18 + faceShiftX * 0.5, r * 0.42, r * 0.36, r * 0.24, r * 0.06);
    ctx.fill();
    ctx.stroke();

    // Heavy 3D two-facet metallic kite shield casting deep drop shadow on left hip
    ctx.save();
    ctx.shadowColor = 'rgba(58, 16, 24, 0.42)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 7;

    ctx.beginPath();
    ctx.moveTo(-r * 0.94, r * 0.12);
    ctx.lineTo(-r * 0.26, r * 0.12);
    ctx.quadraticCurveTo(-r * 0.24, r * 0.70, -r * 0.60, r * 0.97);
    ctx.quadraticCurveTo(-r * 0.96, r * 0.70, -r * 0.94, r * 0.12);
    ctx.closePath();

    // Left sunlit silver facet
    const shGrad = ctx.createLinearGradient(-r * 0.94, r * 0.12, -r * 0.26, r * 0.97);
    shGrad.addColorStop(0, '#FFFFFF');
    shGrad.addColorStop(0.48, '#E2E8F0');
    shGrad.addColorStop(0.52, '#94A3B8');
    shGrad.addColorStop(1, '#475569');
    ctx.fillStyle = shGrad;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.72)';
    ctx.lineWidth = strokeW * 0.88;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Crisp metallic center ridge + embossed 3D gold rivet emblem
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.lineWidth = r * 0.044;
    ctx.beginPath();
    ctx.moveTo(-r * 0.60, r * 0.18);
    ctx.lineTo(-r * 0.60, r * 0.86);
    ctx.stroke();
    const gDot = ctx.createRadialGradient(-r * 0.62, r * 0.41, r * 0.01, -r * 0.60, r * 0.44, r * 0.095);
    gDot.addColorStop(0, '#FFF7B8');
    gDot.addColorStop(0.5, '#FFC700');
    gDot.addColorStop(1, '#92400E');
    ctx.fillStyle = gDot;
    ctx.beginPath();
    ctx.arc(-r * 0.60, r * 0.44, r * 0.09, 0, Math.PI * 2);
    ctx.fill();
  } else if (artId === 'researcher') {
    drawPlushTag();
    drawStripedLegs();
    drawLeaves();
    drawPeachBody();

    // Soft cast shadow from round glasses onto peach cheeks
    [-0.28, 0.28].forEach((gx) => {
      const cxG = gx * r + faceShiftX;
      ctx.fillStyle = 'rgba(84, 18, 34, 0.24)';
      ctx.beginPath();
      ctx.arc(cxG + r * 0.02, -r * 0.09, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    });

    // Gold-rimmed glossy 3D round explorer glasses
    [-0.28, 0.28].forEach((gx) => {
      const cxG = gx * r + faceShiftX;
      const lensGrad = ctx.createLinearGradient(cxG - r * 0.22, -r * 0.36, cxG + r * 0.22, r * 0.10);
      lensGrad.addColorStop(0, '#FFFFFF');
      lensGrad.addColorStop(0.32, '#E0F2FE');
      lensGrad.addColorStop(1, '#60A5FA');
      ctx.fillStyle = lensGrad;
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = r * 0.072;
      ctx.beginPath();
      ctx.arc(cxG, -r * 0.14, r * 0.245, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2B1207';
      ctx.beginPath();
      ctx.arc(cxG + r * 0.015, -r * 0.13, r * 0.084, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cxG + r * 0.04, -r * 0.165, r * 0.03, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(cxG - r * 0.09, -r * 0.23, r * 0.078, r * 0.035, -0.52, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.beginPath();
    ctx.moveTo(-r * 0.04 + faceShiftX, -r * 0.14);
    ctx.lineTo(r * 0.04 + faceShiftX, -r * 0.14);
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = r * 0.068;
    ctx.stroke();

    // Warm curious smile
    ctx.strokeStyle = '#4A2511';
    ctx.lineWidth = r * 0.05;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(faceShiftX, r * 0.17, r * 0.14, 0.22, Math.PI - 0.22);
    ctx.stroke();

    // Chunky 3D leather explorer satchel with visible 3D top/side depth & cast hip shadow
    ctx.save();
    ctx.shadowColor = 'rgba(64, 16, 24, 0.42)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = -4;
    ctx.shadowOffsetY = 7;

    // 3D top leather thickness lip
    ctx.fillStyle = '#C26720';
    drawRoundRectPath(ctx, r * 0.15, r * 0.20, r * 0.68, r * 0.14, r * 0.08);
    ctx.fill();

    // Main leather satchel body
    const bcGrad = ctx.createLinearGradient(r * 0.14, r * 0.24, r * 0.84, r * 0.80);
    bcGrad.addColorStop(0, '#A84E14');
    bcGrad.addColorStop(0.5, '#78320A');
    bcGrad.addColorStop(1, '#451A03');
    ctx.fillStyle = bcGrad;
    ctx.strokeStyle = softRim;
    ctx.lineWidth = strokeW * 0.82;
    drawRoundRectPath(ctx, r * 0.14, r * 0.25, r * 0.69, r * 0.53, r * 0.11);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Stitched leather flap + shaded flap edge + embossed brass clasp
    ctx.strokeStyle = 'rgba(42, 14, 4, 0.45)';
    ctx.lineWidth = r * 0.036;
    ctx.beginPath();
    ctx.moveTo(r * 0.16, r * 0.49);
    ctx.lineTo(r * 0.80, r * 0.49);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 232, 200, 0.46)';
    ctx.setLineDash([r * 0.05, r * 0.04]);
    ctx.lineWidth = r * 0.022;
    ctx.beginPath();
    ctx.moveTo(r * 0.18, r * 0.45);
    ctx.lineTo(r * 0.78, r * 0.45);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#FFC700';
    ctx.strokeStyle = softRim;
    ctx.lineWidth = strokeW * 0.55;
    drawRoundRectPath(ctx, r * 0.40, r * 0.41, r * 0.18, r * 0.14, r * 0.03);
    ctx.fill();
    ctx.stroke();
  } else if (artId === 'orange') {
    drawPlushTag();
    // Weighted cream legs with belly shadow + chunky little boots
    [-0.25, 0.07].forEach((lx) => {
      const x0 = lx * r;
      const lGrad = ctx.createLinearGradient(x0, r * 0.74, x0 + r * 0.19, r * 0.74);
      lGrad.addColorStop(0, '#FFFFFF');
      lGrad.addColorStop(1, '#D6C4BA');
      ctx.fillStyle = lGrad;
      ctx.strokeStyle = softRim;
      ctx.lineWidth = strokeW * 0.8;
      drawRoundRectPath(ctx, x0, r * 0.74, r * 0.19, r * 0.30, r * 0.08);
      ctx.fill();
      ctx.stroke();

      const legTopSh = ctx.createLinearGradient(x0, r * 0.74, x0, r * 0.90);
      legTopSh.addColorStop(0, 'rgba(92, 30, 8, 0.48)');
      legTopSh.addColorStop(1, 'rgba(92, 30, 8, 0)');
      ctx.fillStyle = legTopSh;
      ctx.fillRect(x0 + 1, r * 0.74, r * 0.17, r * 0.16);
    });

    // Heavy plump 3D spherical citrus body (rich deep burnt-orange core shadow + floor bounce rim!)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, r * 0.03, r * 0.89, r * 0.86, 0, 0, Math.PI * 2);
    ctx.closePath();

    const oGrad = ctx.createRadialGradient(
      -r * 0.34 + lightShiftX,
      -r * 0.38,
      r * 0.05,
      r * 0.05,
      r * 0.06,
      r * 1.02
    );
    oGrad.addColorStop(0, '#FFE6CA');
    oGrad.addColorStop(0.22, '#FFA46B');
    oGrad.addColorStop(0.52, '#F9601D');
    oGrad.addColorStop(0.78, '#B83408');
    oGrad.addColorStop(0.92, '#7C2004'); // Deep dark citrus terminator shadow = heavy 3D mass!
    oGrad.addColorStop(1, '#C24614'); // Reflected warm rim
    ctx.fillStyle = oGrad;
    ctx.fill();

    ctx.save();
    ctx.clip();

    // Recessed 3D stem-crown dimple hollow at top of the orange!
    const dimpleGrad = ctx.createRadialGradient(0, -r * 0.74, r * 0.02, 0, -r * 0.74, r * 0.28);
    dimpleGrad.addColorStop(0, 'rgba(92, 24, 4, 0.56)');
    dimpleGrad.addColorStop(0.6, 'rgba(138, 42, 8, 0.20)');
    dimpleGrad.addColorStop(1, 'rgba(138, 42, 8, 0)');
    ctx.fillStyle = dimpleGrad;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.74, r * 0.30, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bottom gravity shade + warm pink bounce reflection
    const botO = ctx.createLinearGradient(0, r * 0.44, 0, r * 0.92);
    botO.addColorStop(0, 'rgba(74, 18, 4, 0)');
    botO.addColorStop(1, 'rgba(64, 14, 4, 0.44)');
    ctx.fillStyle = botO;
    ctx.fillRect(-r, r * 0.44, r * 2, r * 0.52);

    const bounceO = ctx.createRadialGradient(r * 0.48, r * 0.62, r * 0.04, r * 0.38, r * 0.56, r * 0.52);
    bounceO.addColorStop(0, 'rgba(255, 210, 190, 0.42)');
    bounceO.addColorStop(1, 'rgba(255, 210, 190, 0)');
    ctx.fillStyle = bounceO;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Dewy studio softbox highlight
    const gloss = ctx.createRadialGradient(
      -r * 0.38 + lightShiftX,
      -r * 0.38,
      r * 0.02,
      -r * 0.36 + lightShiftX,
      -r * 0.36,
      r * 0.36
    );
    gloss.addColorStop(0, 'rgba(255, 255, 255, 0.68)');
    gloss.addColorStop(0.5, 'rgba(255, 255, 255, 0.20)');
    gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.ellipse(-r * 0.36 + lightShiftX, -r * 0.36, r * 0.29, r * 0.15, -0.58, 0, Math.PI * 2);
    ctx.fill();

    // Subtle 3D citrus peel pores wrapping across the sunlit & shaded flanks
    [
      [0.44, 0.38, 0.24],
      [0.58, 0.22, 0.22],
      [0.36, 0.54, 0.22],
      [-0.56, 0.38, 0.18],
      [-0.48, 0.52, 0.16],
      [0.50, -0.26, 0.14]
    ].forEach(([dx, dy, a]) => {
      ctx.fillStyle = `rgba(112, 32, 6, ${a})`;
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, r * 0.032, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    ctx.strokeStyle = 'rgba(116, 36, 8, 0.62)';
    ctx.lineWidth = strokeW;
    ctx.stroke();
    ctx.restore();

    // Thick 3D citrus leaf anchored in the top dimple
    ctx.strokeStyle = '#3F6212';
    ctx.lineWidth = r * 0.075;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.78);
    ctx.lineTo(r * 0.02, -r * 0.96);
    ctx.stroke();

    const olGrad = ctx.createLinearGradient(0, -r * 1.02, r * 0.46, -r * 0.72);
    olGrad.addColorStop(0, '#D9F99D');
    olGrad.addColorStop(0.5, '#65A30D');
    olGrad.addColorStop(1, '#365314');
    ctx.fillStyle = olGrad;
    ctx.strokeStyle = 'rgba(54, 83, 20, 0.65)';
    ctx.lineWidth = strokeW * 0.75;
    ctx.beginPath();
    ctx.ellipse(r * 0.20, -r * 0.87, r * 0.29, r * 0.145, 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawEmbroideredEyes(-r * 0.04, true);
    ctx.strokeStyle = '#4A2511';
    ctx.lineWidth = r * 0.052;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(faceShiftX, r * 0.24, r * 0.16, 0.22, Math.PI - 0.22);
    ctx.stroke();
  } else if (artId === 'banana') {
    const drawSculptedBanana = (offsetX, offsetY, isFront) => {
      ctx.save();
      if (isFront) {
        // Front banana casts a deep curved occlusion shadow directly onto the back banana!
        ctx.shadowColor = 'rgba(92, 46, 6, 0.46)';
        ctx.shadowBlur = 11;
        ctx.shadowOffsetX = -6;
        ctx.shadowOffsetY = -5;
      }

      ctx.beginPath();
      ctx.moveTo(r * 0.42 + offsetX, -r * 0.76 + offsetY);
      ctx.bezierCurveTo(r * 0.80 + offsetX, -r * 0.08 + offsetY, r * 0.24 + offsetX, r * 0.78 + offsetY, -r * 0.76 + offsetX, r * 0.65 + offsetY);
      ctx.bezierCurveTo(-r * 0.96 + offsetX, r * 0.58 + offsetY, -r * 0.90 + offsetX, r * 0.34 + offsetY, -r * 0.64 + offsetX, r * 0.28 + offsetY);
      ctx.bezierCurveTo(r * 0.02 + offsetX, r * 0.22 + offsetY, r * 0.34 + offsetX, -r * 0.24 + offsetY, r * 0.20 + offsetX, -r * 0.72 + offsetY);
      ctx.closePath();

      // Rich multi-plane 3D banana shading (sunlit upper facet -> golden midtone -> deep amber core shadow!)
      const bGrad = ctx.createLinearGradient(-r * 0.5 + offsetX, -r * 0.65 + offsetY, r * 0.65 + offsetX, r * 0.75 + offsetY);
      if (isFront) {
        bGrad.addColorStop(0, '#FEFCE8');
        bGrad.addColorStop(0.32, '#FDE047');
        bGrad.addColorStop(0.68, '#EAB308');
        bGrad.addColorStop(0.92, '#9A5B06');
        bGrad.addColorStop(1, '#B4690E');
      } else {
        bGrad.addColorStop(0, '#FEF9C3');
        bGrad.addColorStop(0.4, '#FACC15');
        bGrad.addColorStop(0.8, '#B45309');
        bGrad.addColorStop(1, '#78350F');
      }
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = 'rgba(116, 62, 8, 0.64)';
      ctx.lineWidth = strokeW;
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Clipped 3D longitudinal peel facet shadow along the lower belly + bright specular ridge!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(r * 0.42 + offsetX, -r * 0.76 + offsetY);
      ctx.bezierCurveTo(r * 0.80 + offsetX, -r * 0.08 + offsetY, r * 0.24 + offsetX, r * 0.78 + offsetY, -r * 0.76 + offsetX, r * 0.65 + offsetY);
      ctx.bezierCurveTo(-r * 0.96 + offsetX, r * 0.58 + offsetY, -r * 0.90 + offsetX, r * 0.34 + offsetY, -r * 0.64 + offsetX, r * 0.28 + offsetY);
      ctx.bezierCurveTo(r * 0.02 + offsetX, r * 0.22 + offsetY, r * 0.34 + offsetX, -r * 0.24 + offsetY, r * 0.20 + offsetX, -r * 0.72 + offsetY);
      ctx.closePath();
      ctx.clip();

      // Shaded lower underside plane of the curved banana
      ctx.strokeStyle = 'rgba(116, 56, 4, 0.34)';
      ctx.lineWidth = r * 0.16;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r * 0.56 + offsetX, -r * 0.12 + offsetY);
      ctx.quadraticCurveTo(r * 0.32 + offsetX, r * 0.56 + offsetY, -r * 0.62 + offsetX, r * 0.64 + offsetY);
      ctx.stroke();

      // Bright glossy upper peel ridge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = r * 0.068;
      ctx.beginPath();
      ctx.moveTo(r * 0.35 + offsetX, -r * 0.46 + offsetY);
      ctx.quadraticCurveTo(r * 0.24 + offsetX, r * 0.20 + offsetY, -r * 0.42 + offsetX, r * 0.44 + offsetY);
      ctx.stroke();
      ctx.restore();

      // Fibrous 3D dark cocoa stem cap & bottom blossom nub
      ctx.fillStyle = '#5C290B';
      ctx.beginPath();
      ctx.ellipse(r * 0.31 + offsetX, -r * 0.75 + offsetY, r * 0.115, r * 0.06, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-r * 0.85 + offsetX, r * 0.48 + offsetY, r * 0.055, 0, Math.PI * 2);
      ctx.fill();
    };

    drawPlushTag();
    drawSculptedBanana(-r * 0.08, -r * 0.06, false);
    drawSculptedBanana(r * 0.14, r * 0.14, true);

    // Cute glossy 3D eyes + smile on front banana
    [-0.08, 0.22].forEach((bx) => {
      const cxB = bx * r + faceShiftX * 0.7;
      ctx.fillStyle = 'rgba(116, 56, 4, 0.24)';
      ctx.beginPath();
      ctx.arc(cxB, r * 0.30, r * 0.145, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(74, 37, 17, 0.42)';
      ctx.lineWidth = strokeW * 0.5;
      ctx.beginPath();
      ctx.arc(cxB, r * 0.28, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#2B1207';
      ctx.beginPath();
      ctx.arc(cxB + r * 0.012, r * 0.285, r * 0.068, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cxB + r * 0.036, r * 0.255, r * 0.028, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.strokeStyle = '#4A2511';
    ctx.lineWidth = r * 0.044;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(r * 0.08 + faceShiftX * 0.7, r * 0.44, r * 0.085, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else {
    // Peach Buddy
    drawPlushTag();
    drawStripedLegs();
    drawLeaves();
    drawPeachBody();
    drawEmbroideredEyes(-r * 0.04, true);

    // Joyful open smile with soft coral tongue
    ctx.fillStyle = deepBerry;
    ctx.beginPath();
    ctx.arc(faceShiftX, r * 0.21, r * 0.165, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(faceShiftX, r * 0.31, r * 0.09, r * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return off;
}

function getPlushieSprite(artId, camYaw) {
  const yawBucket = Math.max(-2, Math.min(2, Math.round(-Math.sin(camYaw) * 2.2)));
  const key = `${artId}:${yawBucket}`;
  let sprite = PLUSHIE_CACHE.get(key);
  if (!sprite && typeof document !== 'undefined') {
    sprite = renderPlushieToCanvas(artId, yawBucket * 0.075);
    PLUSHIE_CACHE.set(key, sprite);
  }
  return sprite;
}

function drawPlushieBillboard(
  ctx,
  artId,
  sx,
  sy,
  r,
  tiltRad,
  depthFactor,
  camYaw,
  scaleX = 1,
  scaleY = 1,
  anchorBottom = true
) {
  const sprite = getPlushieSprite(artId, camYaw);
  if (!sprite) return;

  const drawSize = r / 0.37; // matches SPRITE_SIZE ratio
  ctx.save();
  if (anchorBottom) {
    // Anchor squash/rock to the heavy seated base so plushies press into and rock on the floor!
    ctx.translate(sx, sy + r * 0.85);
    ctx.rotate(tiltRad);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5 - r * 0.85, drawSize, drawSize);
  } else {
    // Center-of-mass pivot for airborne tumbling or claw-carried plushies
    ctx.translate(sx, sy);
    ctx.rotate(tiltRad);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
  }
  ctx.restore();
}

// Two-layer grounding shadow (soft offset cast shadow + tight dark ambient-occlusion contact crevice!)
function drawWeightedGroundShadow(ctx, sx, sy, rx, rz, intensity = 1) {
  // 1. Wide soft directional cast shadow offset slightly away from the overhead left-center lights
  const castGrad = ctx.createRadialGradient(
    sx + rx * 0.14,
    sy + rz * 0.18,
    rx * 0.08,
    sx + rx * 0.14,
    sy + rz * 0.18,
    rx * 1.18
  );
  castGrad.addColorStop(0, `rgba(74, 28, 22, ${(0.32 * intensity).toFixed(3)})`);
  castGrad.addColorStop(0.58, `rgba(74, 28, 22, ${(0.13 * intensity).toFixed(3)})`);
  castGrad.addColorStop(1, 'rgba(74, 28, 22, 0)');
  ctx.fillStyle = castGrad;
  ctx.beginPath();
  ctx.ellipse(sx + rx * 0.14, sy + rz * 0.18, rx * 1.18, rz * 1.12, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Tight dark ambient-occlusion contact crease right where the heavy plushie presses into the surface
  const aoGrad = ctx.createRadialGradient(sx, sy, rx * 0.04, sx, sy, rx * 0.78);
  aoGrad.addColorStop(0, `rgba(54, 18, 12, ${(0.52 * intensity).toFixed(3)})`);
  aoGrad.addColorStop(0.62, `rgba(54, 18, 12, ${(0.22 * intensity).toFixed(3)})`);
  aoGrad.addColorStop(1, 'rgba(54, 18, 12, 0)');
  ctx.fillStyle = aoGrad;
  ctx.beginPath();
  ctx.ellipse(sx, sy, rx * 0.78, rz * 0.68, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Smooth tempered glass side panel with soft specular sheen & clean edge polish
function drawGlassSidePanel(ctx, tFront, tBack, bBack, bFront, tintAlpha, highlightOffset = 0.28) {
  const grad = ctx.createLinearGradient(tFront.sx, tFront.sy, bBack.sx, bBack.sy);
  grad.addColorStop(0, `rgba(255, 255, 255, ${(tintAlpha + 0.09).toFixed(3)})`);
  grad.addColorStop(0.5, `rgba(255, 244, 246, ${tintAlpha.toFixed(3)})`);
  grad.addColorStop(1, `rgba(250, 214, 222, ${(tintAlpha + 0.04).toFixed(3)})`);
  drawQuad(ctx, tFront, tBack, bBack, bFront, grad, 'rgba(255, 255, 255, 0.55)', 1.2);

  // Diagonal crystal glass sheen streak
  const s0 = lerpPt(tFront, tBack, highlightOffset);
  const s1 = lerpPt(tFront, tBack, Math.min(0.95, highlightOffset + 0.17));
  const s2 = lerpPt(bFront, bBack, Math.max(0.05, highlightOffset - 0.05));
  const s3 = lerpPt(bFront, bBack, Math.max(0.0, highlightOffset - 0.18));
  drawQuad(ctx, s0, s1, s2, s3, 'rgba(255, 255, 255, 0.18)', null);
}

// Draw the iconic coiled spiral arcade power cord draping in 3D from the overhead bridge to the claw hub
function drawCoiledPowerCord(ctx, project, startX, startY, startZ, endX, endY, endZ) {
  const steps = 38;
  const dist = Math.hypot(endX - startX, endY - startY, endZ - startZ);
  const coilLoops = 10.5;
  const coilRadius = Math.max(0.014, 0.026 - dist * 0.006);
  const sag = Math.max(0.06, 0.20 - dist * 0.08);

  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const bx = startX + (endX - startX) * t;
    const bz = startZ + (endZ - startZ) * t;
    const by = startY + (endY - startY) * t - Math.sin(t * Math.PI) * sag;

    const env = Math.sin(t * Math.PI);
    const phase = t * Math.PI * 2 * coilLoops;
    const cx = bx + Math.cos(phase) * coilRadius * env;
    const cz = bz + Math.sin(phase) * coilRadius * env;
    pts.push(project(cx, by, cz));
  }

  ctx.save();
  ctx.beginPath();
  pts.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.sx, p.sy);
    else ctx.lineTo(p.sx, p.sy);
  });
  ctx.strokeStyle = 'rgba(74, 37, 17, 0.78)';
  ctx.lineWidth = Math.max(2.1, pts[0].scale * 0.014);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 240, 244, 0.32)';
  ctx.lineWidth = Math.max(0.8, pts[0].scale * 0.0045);
  ctx.stroke();
  ctx.restore();
}

export function renderClawMachine3D(ctx, width, height, state) {
  ctx.clearRect(0, 0, width, height);

  const camYaw = state.camYaw || 0;
  const camPitch = state.camPitch ?? 0.19;
  const project = createProjector(width, height, camYaw, camPitch);

  // Soft studio ambient backdrop behind the floating 3D pastel cabinet
  const bgGlow = ctx.createRadialGradient(width * 0.5, height * 0.42, width * 0.04, width * 0.5, height * 0.52, width * 0.68);
  bgGlow.addColorStop(0, 'rgba(255, 253, 253, 0.92)');
  bgGlow.addColorStop(0.55, 'rgba(252, 236, 240, 0.55)');
  bgGlow.addColorStop(1, 'rgba(244, 202, 212, 0.52)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  // 1. PROJECT 3D CABINET CORNERS (Room + Powder-Coated Base Plinth)
  const bbl = project(CABINET.left, CABINET.floor, CABINET.back);
  const bbr = project(CABINET.right, CABINET.floor, CABINET.back);
  const btl = project(CABINET.left, CABINET.ceiling, CABINET.back);
  const btr = project(CABINET.right, CABINET.ceiling, CABINET.back);

  const fbl = project(CABINET.left, CABINET.floor, CABINET.front);
  const fbr = project(CABINET.right, CABINET.floor, CABINET.front);
  const ftl = project(CABINET.left, CABINET.ceiling, CABINET.front);
  const ftr = project(CABINET.right, CABINET.ceiling, CABINET.front);

  // Lower Cabinet Skirt Base corners + watertight L-profiled arcade side panel
  const pbl = project(CABINET.left, CABINET.baseBottom, CABINET.back);
  const pbr = project(CABINET.right, CABINET.baseBottom, CABINET.back);
  const sfl = project(CABINET.left, CABINET.baseBottom, CABINET.skirtFront);
  const sfr = project(CABINET.right, CABINET.baseBottom, CABINET.skirtFront);
  const stfl = project(CABINET.left, CABINET.consoleLipY, CABINET.skirtFront);
  const stfr = project(CABINET.right, CABINET.consoleLipY, CABINET.skirtFront);
  const deckFL = project(CABINET.left, CABINET.consoleTopY, CABINET.consoleFront);
  const deckFR = project(CABINET.right, CABINET.consoleTopY, CABINET.consoleFront);
  const lipFL = project(CABINET.left, CABINET.consoleLipY, CABINET.consoleFront - 0.04);
  const lipFR = project(CABINET.right, CABINET.consoleLipY, CABINET.consoleFront - 0.04);

  // Soft multi-layer studio floor contact shadow beneath the entire 3D arcade machine
  const baseCenter = project(0, CABINET.baseBottom - 0.03, 0.22);
  const shadowRadX = baseCenter.scale * 1.62;
  const shadowRadY = baseCenter.scale * (0.30 + Math.sin(camPitch) * 0.46);
  const studioSh = ctx.createRadialGradient(
    baseCenter.sx,
    baseCenter.sy + baseCenter.scale * 0.03,
    shadowRadX * 0.14,
    baseCenter.sx,
    baseCenter.sy + baseCenter.scale * 0.03,
    shadowRadX
  );
  studioSh.addColorStop(0, 'rgba(74, 37, 17, 0.22)');
  studioSh.addColorStop(0.65, 'rgba(74, 37, 17, 0.09)');
  studioSh.addColorStop(1, 'rgba(74, 37, 17, 0)');
  ctx.fillStyle = studioSh;
  ctx.beginPath();
  ctx.ellipse(baseCenter.sx, baseCenter.sy + baseCenter.scale * 0.03, shadowRadX, shadowRadY, 0, 0, Math.PI * 2);
  ctx.fill();

  // Watertight L-shaped arcade cabinet side wall (connects glass floor, projecting console cheek & lower skirt seamlessly!)
  const drawSideProfile = (pts, topY, botY) => {
    const sideGrad = ctx.createLinearGradient(0, topY, 0, botY);
    sideGrad.addColorStop(0, '#F05673');
    sideGrad.addColorStop(1, '#C9314F');
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.sx, pt.sy);
      else ctx.lineTo(pt.sx, pt.sy);
    });
    ctx.closePath();
    ctx.fillStyle = sideGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 37, 17, 0.55)';
    ctx.lineWidth = 1.7;
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  if (camYaw > 0.01) {
    drawSideProfile([bbr, fbr, deckFR, lipFR, stfr, sfr, pbr], bbr.sy, pbr.sy);
  } else if (camYaw < -0.01) {
    drawSideProfile([bbl, fbl, deckFL, lipFL, stfl, sfl, pbl], bbl.sy, pbl.sy);
  }

  const skirtFrontGrad = ctx.createLinearGradient(0, stfl.sy, 0, sfl.sy);
  skirtFrontGrad.addColorStop(0, '#FF6B84');
  skirtFrontGrad.addColorStop(0.6, '#F44F6D');
  skirtFrontGrad.addColorStop(1, '#D63858');
  drawQuad(ctx, stfl, stfr, sfr, sfl, skirtFrontGrad, 'rgba(74, 37, 17, 0.58)', 1.8);

  // Subtle recessed cast shadow under overhanging console lip onto the front cabinet skirt
  const overhangBL = project(CABINET.left + 0.02, CABINET.consoleLipY - 0.075, CABINET.skirtFront + 0.002);
  const overhangBR = project(CABINET.right - 0.02, CABINET.consoleLipY - 0.075, CABINET.skirtFront + 0.002);
  drawQuad(ctx, stfl, stfr, overhangBR, overhangBL, 'rgba(74, 20, 32, 0.24)', null);

  // 3D Prize Retrieval Flap ("PRIZE" Push Door) on Front-Left Lower Cabinet Skirt
  const doorTL = project(-1.14, -0.28, CABINET.skirtFront + 0.006);
  const doorTR = project(-0.56, -0.28, CABINET.skirtFront + 0.006);
  const doorBR = project(-0.56, -0.50, CABINET.skirtFront + 0.006);
  const doorBL = project(-1.14, -0.50, CABINET.skirtFront + 0.006);
  drawQuad(ctx, doorTL, doorTR, doorBR, doorBL, '#3E1C0E', 'rgba(255, 240, 244, 0.72)', 1.8);
  // Translucent smoked-acrylic swing flap + chrome handle bar
  const flapTL = project(-1.10, -0.30, CABINET.skirtFront + 0.012);
  const flapTR = project(-0.60, -0.30, CABINET.skirtFront + 0.012);
  const flapBR = project(-0.60, -0.47, CABINET.skirtFront + 0.012);
  const flapBL = project(-1.10, -0.47, CABINET.skirtFront + 0.012);
  drawQuad(ctx, flapTL, flapTR, flapBR, flapBL, 'rgba(255, 232, 236, 0.16)', 'rgba(255, 255, 255, 0.35)', 1);
  const handleL = project(-0.98, -0.43, CABINET.skirtFront + 0.016);
  const handleR = project(-0.72, -0.43, CABINET.skirtFront + 0.016);
  drawSatinRail(ctx, handleL, handleR, Math.max(1.5, handleL.scale * 0.01), 'rgba(74, 37, 17, 0.5)', '#E2E8F0', '#FFFFFF');

  // 3D Interactive Coin Acceptor Mechanism on Front-Right Lower Cabinet Skirt (click to open Earn Coins!)
  const coinTL = project(0.76, -0.28, CABINET.skirtFront + 0.008);
  const coinTR = project(1.16, -0.28, CABINET.skirtFront + 0.008);
  const coinBR = project(1.16, -0.50, CABINET.skirtFront + 0.008);
  const coinBL = project(0.76, -0.50, CABINET.skirtFront + 0.008);
  const isCoinHover = state.hoverControl === 'coinSlot';
  const coinPlateGrad = ctx.createLinearGradient(coinTL.sx, coinTL.sy, coinBR.sx, coinBR.sy);
  coinPlateGrad.addColorStop(0, isCoinHover ? '#FFF5CC' : '#F1F5F9');
  coinPlateGrad.addColorStop(0.55, isCoinHover ? '#FFE066' : '#CBD5E1');
  coinPlateGrad.addColorStop(1, '#94A3B8');
  drawQuad(ctx, coinTL, coinTR, coinBR, coinBL, coinPlateGrad, 'rgba(74, 37, 17, 0.68)', 1.6);

  // Vertical metallic coin entry slit + warm yellow return bezel
  const slitT = project(0.90, -0.32, CABINET.skirtFront + 0.014);
  const slitB = project(0.90, -0.40, CABINET.skirtFront + 0.014);
  draw3DLine(ctx, slitT, slitB, '#2B1207', Math.max(2.4, slitT.scale * 0.018));

  const retTL = project(0.99, -0.32, CABINET.skirtFront + 0.014);
  const retTR = project(1.11, -0.32, CABINET.skirtFront + 0.014);
  const retBR = project(1.11, -0.40, CABINET.skirtFront + 0.014);
  const retBL = project(0.99, -0.40, CABINET.skirtFront + 0.014);
  drawQuad(
    ctx,
    retTL,
    retTR,
    retBR,
    retBL,
    state.coins > 0 ? '#FFC700' : '#FF5370',
    '#4A2511',
    1.2
  );

  const coinCenter = project(0.96, -0.39, CABINET.skirtFront + 0.012);
  const coinTextPt = project(0.96, -0.455, CABINET.skirtFront + 0.014);
  const coinW = Math.hypot(coinTR.sx - coinTL.sx, coinTR.sy - coinTL.sy);
  if (coinW > 22) {
    ctx.save();
    ctx.translate(coinTextPt.sx, coinTextPt.sy);
    ctx.rotate(Math.atan2(coinTR.sy - coinTL.sy, coinTR.sx - coinTL.sx));
    ctx.fillStyle = '#4A2511';
    ctx.font = `800 ${Math.max(7, Math.round(coinW * 0.16))}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.coins > 0 ? 'COINS +' : 'GET COINS', 0, 0);
    ctx.restore();
  }

  // Ceiling Light Diffuser Canopy (smoothly becomes crystal-clear skylight when pitched overhead!)
  const roofClearT = Math.max(0, Math.min(1, (camPitch - 0.19) / 0.16));
  const ceilAlpha = +(0.94 - roofClearT * 0.80).toFixed(3);
  const ceilGrad = ctx.createLinearGradient(0, ftl.sy, 0, btl.sy);
  ceilGrad.addColorStop(0, `rgba(247, 212, 220, ${ceilAlpha})`);
  ceilGrad.addColorStop(0.5, `rgba(253, 236, 240, ${ceilAlpha})`);
  ceilGrad.addColorStop(1, `rgba(255, 248, 250, ${ceilAlpha})`);
  drawQuad(ctx, ftl, ftr, btr, btl, ceilGrad, `rgba(140, 82, 92, ${(0.35 - roofClearT * 0.15).toFixed(2)})`, 1.4);

  // Recessed Overhead Softbox LED Light Diffusers
  if (roofClearT < 0.78) {
    ctx.save();
    ctx.globalAlpha = 1 - roofClearT * 0.92;
    [-0.58, 0.58].forEach((lx) => {
      const l0 = project(lx - 0.28, CABINET.ceiling - 0.008, -0.46);
      const l1 = project(lx + 0.28, CABINET.ceiling - 0.008, -0.46);
      const l2 = project(lx + 0.28, CABINET.ceiling - 0.008, -0.32);
      const l3 = project(lx - 0.28, CABINET.ceiling - 0.008, -0.32);
      drawQuad(ctx, l0, l1, l2, l3, '#FFFDF2', 'rgba(255, 199, 0, 0.45)', 1.1);
    });
    ctx.restore();
  }

  // Illuminated Backlit Graphic Panel on the Back Wall (Real Japanese UFO Catcher Poster!)
  if (
    state.backdropImage &&
    state.backdropImage.complete &&
    (state.backdropImage.naturalWidth > 0 || state.backdropImage.width > 0)
  ) {
    drawPerspectiveBackdrop(ctx, state.backdropImage, project, btl, btr, bbr, bbl);
    // Soft ambient-occlusion shadow frame around the recessed back wall
    drawQuad(ctx, btl, btr, bbr, bbl, null, 'rgba(140, 82, 92, 0.30)', 1.4);
  } else {
    const backGrad = ctx.createLinearGradient(0, btl.sy, 0, bbl.sy);
    backGrad.addColorStop(0, '#FFFDFB');
    backGrad.addColorStop(0.5, '#FFF3F6');
    backGrad.addColorStop(1, '#FADCE3');
    drawQuad(ctx, btl, btr, bbr, bbl, backGrad, 'rgba(140, 82, 92, 0.30)', 1.4);
  }

  // Soft interior back-wall corner ambient occlusion shading for rich depth
  const bwAoBot = ctx.createLinearGradient(0, bbl.sy - 36, 0, bbl.sy);
  bwAoBot.addColorStop(0, 'rgba(74, 37, 17, 0)');
  bwAoBot.addColorStop(1, 'rgba(74, 37, 17, 0.08)');
  drawQuad(ctx, btl, btr, bbr, bbl, bwAoBot, null);

  // Far Side Tempered Glass Wall (drawn before plushies)
  if (camYaw >= 0) {
    drawGlassSidePanel(ctx, ftl, btl, bbl, fbl, 0.32, 0.30);
  } else {
    drawGlassSidePanel(ctx, ftr, btr, bbr, fbr, 0.32, 0.30);
  }

  // Brushed Satin-Aluminum Back Corner Extrusions
  drawSatinRail(ctx, btl, bbl, Math.max(1.8, btl.scale * 0.014), 'rgba(92, 54, 48, 0.42)', '#E8EDF2', '#FFFFFF');
  drawSatinRail(ctx, btr, bbr, Math.max(1.8, btr.scale * 0.014), 'rgba(92, 54, 48, 0.42)', '#E8EDF2', '#FFFFFF');

  // Cushioned Pastel Felt Display Stage Floor + Recessed Plush Mat
  const floorGrad = ctx.createLinearGradient(0, bbl.sy, 0, fbl.sy);
  floorGrad.addColorStop(0, '#F6CCD5');
  floorGrad.addColorStop(0.5, '#FCE2E7');
  floorGrad.addColorStop(1, '#F3C1CC');
  drawQuad(ctx, bbl, bbr, fbr, fbl, floorGrad, 'rgba(128, 72, 82, 0.38)', 1.6);

  // Soft cream-blush inner velvet display pad (real UFO Catcher stage mat!)
  const mBL = project(-1.18, 0.002, -0.70);
  const mBR = project(1.18, 0.002, -0.70);
  const mFR = project(1.18, 0.002, 0.68);
  const mFL = project(-1.18, 0.002, 0.68);
  const matGrad = ctx.createLinearGradient(0, mBL.sy, 0, mFL.sy);
  matGrad.addColorStop(0, 'rgba(255, 250, 251, 0.56)');
  matGrad.addColorStop(1, 'rgba(255, 236, 241, 0.34)');
  drawQuad(ctx, mBL, mBR, mFR, mFL, matGrad, 'rgba(255, 255, 255, 0.65)', 1.2);

  // 2. REAL OVERHEAD DUAL-AXIS BELT-DRIVE GANTRY (Brushed Aluminum + Chrome Shafts)
  const railLeftBack = project(CABINET.left + 0.06, CABINET.railY, CABINET.back + 0.06);
  const railLeftFront = project(CABINET.left + 0.06, CABINET.railY, CABINET.front - 0.06);
  const railRightBack = project(CABINET.right - 0.06, CABINET.railY, CABINET.back + 0.06);
  const railRightFront = project(CABINET.right - 0.06, CABINET.railY, CABINET.front - 0.06);

  drawSatinRail(ctx, railLeftBack, railLeftFront, Math.max(2.1, railLeftBack.scale * 0.017));
  drawSatinRail(ctx, railRightBack, railRightFront, Math.max(2.1, railRightBack.scale * 0.017));

  // Rubber rail end-bumpers
  [railLeftBack, railLeftFront, railRightBack, railRightFront].forEach((cap) => {
    ctx.fillStyle = '#5C2A1A';
    ctx.beginPath();
    ctx.arc(cap.sx, cap.sy, Math.max(2.8, cap.scale * 0.022), 0, Math.PI * 2);
    ctx.fill();
  });

  // Moving Z-Crossbar Bridge (Twin parallel polished chrome guide shafts + molded cream/yellow trucks)
  const bridgeL = project(CABINET.left + 0.06, CABINET.railY, state.clawZ);
  const bridgeR = project(CABINET.right - 0.06, CABINET.railY, state.clawZ);
  const bridgeL2 = project(CABINET.left + 0.06, CABINET.railY + 0.024, state.clawZ - 0.036);
  const bridgeR2 = project(CABINET.right - 0.06, CABINET.railY + 0.024, state.clawZ - 0.036);
  drawSatinRail(ctx, bridgeL2, bridgeR2, Math.max(1.7, bridgeL2.scale * 0.014), 'rgba(74, 37, 17, 0.45)', '#CBD5E1', '#FFFFFF');
  drawSatinRail(ctx, bridgeL, bridgeR, Math.max(2.4, bridgeL.scale * 0.019), 'rgba(74, 37, 17, 0.52)', '#E2E8F0', '#FFFFFF');

  [bridgeL, bridgeR].forEach((truck) => {
    const cw = Math.max(8, truck.scale * 0.056);
    ctx.fillStyle = '#FFF7E0';
    ctx.strokeStyle = 'rgba(74, 37, 17, 0.55)';
    ctx.lineWidth = 1.5;
    drawRoundRectPath(ctx, truck.sx - cw * 0.5, truck.sy - cw * 0.42, cw, cw * 0.84, 3.5);
    ctx.fill();
    ctx.stroke();
  });

  // Molded 3D Cream & Butter-Yellow Winch Trolley Carriage
  const tHalfX = 0.11;
  const tHalfZ = 0.072;
  const tTop = CABINET.railY + 0.054;
  const tBot = CABINET.railY - 0.052;
  const tFL = project(state.clawX - tHalfX, tBot, state.clawZ + tHalfZ);
  const tFR = project(state.clawX + tHalfX, tBot, state.clawZ + tHalfZ);
  const tTR = project(state.clawX + tHalfX, tTop, state.clawZ + tHalfZ);
  const tTL = project(state.clawX - tHalfX, tTop, state.clawZ + tHalfZ);
  const tBL = project(state.clawX - tHalfX, tTop, state.clawZ - tHalfZ);
  const tBR = project(state.clawX + tHalfX, tTop, state.clawZ - tHalfZ);
  const tBBL = project(state.clawX - tHalfX, tBot, state.clawZ - tHalfZ);
  const tBBR = project(state.clawX + tHalfX, tBot, state.clawZ - tHalfZ);

  // Underside aluminum cable pulley spool
  const spool = project(state.clawX, tBot - 0.018, state.clawZ);
  ctx.fillStyle = '#64748B';
  ctx.strokeStyle = 'rgba(74, 37, 17, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(spool.sx, spool.sy, spool.scale * 0.044, spool.scale * 0.024, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawQuad(ctx, tTL, tTR, tBR, tBL, '#FFF4B8', 'rgba(74, 37, 17, 0.52)', 1.6);
  if (camYaw > 0.01) {
    drawQuad(ctx, tTR, tBR, tBBR, tFR, '#E5A900', 'rgba(74, 37, 17, 0.52)', 1.6);
  } else if (camYaw < -0.01) {
    drawQuad(ctx, tBL, tTL, tFL, tBBL, '#E5A900', 'rgba(74, 37, 17, 0.52)', 1.6);
  }
  const tFrontGrad = ctx.createLinearGradient(tTL.sx, tTL.sy, tFL.sx, tFL.sy);
  tFrontGrad.addColorStop(0, '#FFE066');
  tFrontGrad.addColorStop(0.55, '#FFC700');
  tFrontGrad.addColorStop(1, '#E5A800');
  drawQuad(ctx, tTL, tTR, tFR, tFL, tFrontGrad, 'rgba(74, 37, 17, 0.58)', 1.8);

  // Specular top bevel strip on front of carriage
  const tGlossL = lerpPt(tTL, tFL, 0.18);
  const tGlossR = lerpPt(tTR, tFR, 0.18);
  draw3DLine(ctx, tGlossL, tGlossR, 'rgba(255, 255, 255, 0.65)', 1.6);

  // 3. COMPUTE 3D CLAW GEOMETRY (Compound Spherical Pendulum)
  const anchorY = tBot - 0.01;
  const cableLen = Math.max(0.14, anchorY - state.clawY);
  const sinX = Math.sin(state.cableAngleX);
  const cosX = Math.cos(state.cableAngleX);
  const sinZ = Math.sin(state.cableAngleZ);
  const cosZ = Math.cos(state.cableAngleZ);

  const hubX = state.clawX + sinX * cableLen;
  const hubZ = state.clawZ + sinZ * cableLen;
  const hubY = anchorY - cosX * cosZ * cableLen;

  const totalAngleX = state.cableAngleX + state.headAngleX;
  const totalAngleZ = state.cableAngleZ + state.headAngleZ;
  const prongLen = 0.24;
  const tipCenterX = hubX + Math.sin(totalAngleX) * prongLen;
  const tipCenterZ = hubZ + Math.sin(totalAngleZ) * prongLen;
  const tipCenterY = hubY - Math.cos(totalAngleX) * Math.cos(totalAngleZ) * prongLen;

  // 4. SOFT REAL 3D FLOOR SHADOW + GENTLE DEPTH RING UNDER CLAW TIP
  const shadowFloor = project(tipCenterX, CABINET.floor + 0.004, tipCenterZ);
  const tipProj = project(tipCenterX, Math.max(0.06, tipCenterY), tipCenterZ);
  const heightNorm = Math.max(0, Math.min(1, (tipCenterY - 0.1) / 1.1));
  const shadowRx = (0.14 + heightNorm * 0.085) * shadowFloor.scale;
  const shadowRz = shadowRx * Math.max(0.24, Math.min(0.68, Math.sin(camPitch) * 1.45 + 0.08));

  ctx.save();
  const shGrad = ctx.createRadialGradient(
    shadowFloor.sx,
    shadowFloor.sy,
    shadowRx * 0.08,
    shadowFloor.sx,
    shadowFloor.sy,
    shadowRx
  );
  shGrad.addColorStop(0, `rgba(92, 42, 34, ${(0.28 - heightNorm * 0.11).toFixed(3)})`);
  shGrad.addColorStop(0.65, `rgba(92, 42, 34, ${(0.10 - heightNorm * 0.04).toFixed(3)})`);
  shGrad.addColorStop(1, 'rgba(92, 42, 34, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(shadowFloor.sx, shadowFloor.sy, shadowRx, shadowRz, 0, 0, Math.PI * 2);
  ctx.fill();

  if (state.phase === 'idle') {
    ctx.strokeStyle = 'rgba(255, 83, 112, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(shadowFloor.sx, shadowFloor.sy, shadowRx * 0.84, shadowRz * 0.84, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(92, 42, 34, 0.15)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(tipProj.sx, tipProj.sy);
    ctx.lineTo(shadowFloor.sx, shadowFloor.sy);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  // 5. DEPTH-SORTED 3D SCENE ITEMS (Crystal Acrylic Chute + Plushies + Claw + Coiled Cord)
  const drawList = [];

  // Crystal-Clear Beveled Acrylic Prize Chute Partition (real mall / UFO Catcher style!)
  const c000 = project(CHUTE.x0, 0, CHUTE.z0);
  const c100 = project(CHUTE.x1, 0, CHUTE.z0);
  const c101 = project(CHUTE.x1, 0, CHUTE.z1);
  const c001 = project(CHUTE.x0, 0, CHUTE.z1);
  const c010 = project(CHUTE.x0, CHUTE.topY, CHUTE.z0);
  const c110 = project(CHUTE.x1, CHUTE.topY, CHUTE.z0);
  const c111 = project(CHUTE.x1, CHUTE.topY, CHUTE.z1);
  const c011 = project(CHUTE.x0, CHUTE.topY, CHUTE.z1);

  const chuteBackProj = project((CHUTE.x0 + CHUTE.x1) * 0.5, CHUTE.topY * 0.5, CHUTE.z0);
  const chuteFrontProj = project((CHUTE.x0 + CHUTE.x1) * 0.5, CHUTE.topY * 0.5, CHUTE.z1);
  const chuteLeftProj = project(CHUTE.x0, CHUTE.topY * 0.5, (CHUTE.z0 + CHUTE.z1) * 0.5);
  const chuteRightProj = project(CHUTE.x1, CHUTE.topY * 0.5, (CHUTE.z0 + CHUTE.z1) * 0.5);

  // Dark cushioned drop hole on floor inside chute (always behind falling doll)
  const hole0 = project(CHUTE.x0 + 0.04, 0.005, CHUTE.z0 + 0.04);
  const hole1 = project(CHUTE.x1 - 0.04, 0.005, CHUTE.z0 + 0.04);
  const hole2 = project(CHUTE.x1 - 0.04, 0.005, CHUTE.z1 - 0.04);
  const hole3 = project(CHUTE.x0 + 0.04, 0.005, CHUTE.z1 - 0.04);
  drawQuad(ctx, hole0, hole1, hole2, hole3, '#3A1A0C', 'rgba(74, 37, 17, 0.65)', 1.5);

  // Chute Back Clear Acrylic Wall (behind falling prize)
  drawList.push({
    depth: chuteBackProj.depth + 0.04,
    draw: () => {
      const gBack = ctx.createLinearGradient(c010.sx, c010.sy, c100.sx, c100.sy);
      gBack.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      gBack.addColorStop(1, 'rgba(252, 224, 232, 0.24)');
      drawQuad(ctx, c010, c110, c100, c000, gBack, 'rgba(255, 255, 255, 0.85)', 1.6);
      draw3DLine(ctx, c010, c110, '#FFFFFF', 2.4);
    }
  });

  // Chute Left Acrylic Wall (visible when user drags camera left)
  if (camYaw < -0.02) {
    drawList.push({
      depth: chuteLeftProj.depth,
      draw: () => {
        drawQuad(ctx, c010, c011, c001, c000, 'rgba(255, 246, 248, 0.26)', 'rgba(255, 255, 255, 0.85)', 1.6);
        draw3DLine(ctx, c010, c011, '#FFFFFF', 2.4);
      }
    });
  }

  // Chute Right Clear Acrylic Partition Wall (transparent so plushies behind it remain visible!)
  drawList.push({
    depth: chuteRightProj.depth,
    draw: () => {
      const rwGrad = ctx.createLinearGradient(c110.sx, c110.sy, c101.sx, c101.sy);
      rwGrad.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      rwGrad.addColorStop(0.5, 'rgba(255, 240, 244, 0.20)');
      rwGrad.addColorStop(1, 'rgba(252, 212, 222, 0.32)');
      drawQuad(ctx, c110, c111, c101, c100, rwGrad, 'rgba(130, 76, 86, 0.34)', 1.3);
      // Thick glossy white polished acrylic top edge!
      draw3DLine(ctx, c110, c111, '#FFFFFF', 2.8);
      // Tiny brushed silver L-bracket at top-right corner
      ctx.fillStyle = '#CBD5E1';
      ctx.strokeStyle = 'rgba(74, 37, 17, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(c111.sx, c111.sy, Math.max(2.6, c111.scale * 0.018), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });

  // Chute Front Frosted-Acrylic Wall + Perspective-Mapped "PRIZE" Emblem (strictly in front of falling doll)
  drawList.push({
    depth: chuteFrontProj.depth - 0.02,
    draw: () => {
      const fwGrad = ctx.createLinearGradient(c011.sx, c011.sy, c001.sx, c001.sy);
      fwGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      fwGrad.addColorStop(0.45, 'rgba(255, 242, 245, 0.28)');
      fwGrad.addColorStop(1, 'rgba(250, 214, 224, 0.48)');
      drawQuad(ctx, c011, c111, c101, c001, fwGrad, 'rgba(130, 76, 86, 0.36)', 1.5);
      // Polished glowing white acrylic top rim
      draw3DLine(ctx, c011, c111, '#FFFFFF', 3.0);

      // Perspective-mapped 3D badge quad sitting flush on the front acrylic panel
      const bx0 = CHUTE.x0 + 0.10;
      const bx1 = CHUTE.x1 - 0.10;
      const by0 = CHUTE.topY * 0.42;
      const by1 = CHUTE.topY * 0.72;
      const bpTL = project(bx0, by1, CHUTE.z1 + 0.005);
      const bpTR = project(bx1, by1, CHUTE.z1 + 0.005);
      const bpBR = project(bx1, by0, CHUTE.z1 + 0.005);
      const bpBL = project(bx0, by0, CHUTE.z1 + 0.005);
      drawQuad(ctx, bpTL, bpTR, bpBR, bpBL, '#4A2511', 'rgba(255, 199, 0, 0.85)', 1.4);

      const bCx = (bpTL.sx + bpTR.sx + bpBR.sx + bpBL.sx) * 0.25;
      const bCy = (bpTL.sy + bpTR.sy + bpBR.sy + bpBL.sy) * 0.25;
      const ux = bpTR.sx - bpTL.sx;
      const uy = bpTR.sy - bpTL.sy;
      const faceW = Math.hypot(ux, uy);
      const faceH = Math.hypot(bpBL.sx - bpTL.sx, bpBL.sy - bpTL.sy);
      if (faceW > 14) {
        ctx.save();
        ctx.translate(bCx, bCy);
        ctx.rotate(Math.atan2(uy, ux));
        ctx.scale(Math.min(1, faceW / Math.max(24, faceH * 2.55)), 1);
        ctx.fillStyle = '#FFC700';
        ctx.font = `800 ${Math.max(8, Math.round(faceH * 0.62))}px "Bricolage Grotesque", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PRIZE', 0, 0.5);
        ctx.restore();
      }
    }
  });

  // Floor & Mound Heavy 3D Plushie Dolls
  const pitchForeshorten = 1 - Math.max(0, (camPitch - 0.19) * 0.14);
  state.prizes.forEach((doll) => {
    if (state.caughtIds.includes(doll.id)) return;
    if (state.grabbedId === doll.id) return;
    if (state.slippedPrize && state.slippedPrize.id === doll.id) return;

    const impulse = state.dollSquash?.[doll.id];
    const dynSquash = impulse ? impulse.squash : 0; // negative on thud impact -> wider & shorter!
    const dynRock = impulse ? impulse.rock : 0;
    const baseProj = project(doll.x, doll.y, doll.z);
    const centerProj = project(doll.x, doll.y + 0.142, doll.z);
    const r = centerProj.scale * 0.15;

    drawList.push({
      depth: centerProj.depth,
      draw: () => {
        const pitchRatio = Math.max(0.28, Math.min(0.66, Math.sin(camPitch) * 1.45 + 0.1));
        if (doll.y > 0.04) {
          // Top-mound plushie casts a soft shadow on the floor AND a direct contact crease on the pile beneath it
          const floorShadow = project(doll.x, 0.003, doll.z);
          drawWeightedGroundShadow(
            ctx,
            floorShadow.sx,
            floorShadow.sy,
            floorShadow.scale * 0.175,
            floorShadow.scale * 0.175 * pitchRatio,
            0.55
          );
          const moundShadow = project(doll.x, Math.max(0.01, doll.y - 0.01), doll.z);
          drawWeightedGroundShadow(
            ctx,
            moundShadow.sx,
            moundShadow.sy,
            moundShadow.scale * 0.155,
            moundShadow.scale * 0.155 * pitchRatio,
            0.95
          );
        } else {
          // Base floor plushie presses heavily into the felt display mat
          const floorShadow = project(doll.x, 0.003, doll.z);
          const rx = floorShadow.scale * (0.162 - dynSquash * 0.06);
          drawWeightedGroundShadow(ctx, floorShadow.sx, floorShadow.sy, rx, rx * pitchRatio, 1.0);
        }

        // Seated gravity weight (subtle bottom settle + live thud squash & rock)
        const sxScale = 1.035 - dynSquash * 0.55;
        const syScale = (0.965 + dynSquash * 0.55) * pitchForeshorten;
        drawPlushieBillboard(
          ctx,
          doll.artId,
          centerProj.sx,
          centerProj.sy,
          r,
          doll.tilt + dynRock,
          baseProj.depth,
          camYaw,
          sxScale,
          syScale
        );
      }
    });
  });

  // Falling Released Plushie Dropping into the Clear Acrylic Chute
  if (state.grabbedPrize && state.phase === 'releasing') {
    const fProj = project(state.releaseX, state.releaseY, state.releaseZ);
    const r = fProj.scale * 0.142;
    drawList.push({
      depth: fProj.depth,
      draw: () => {
        // Subtle vertical stretch as gravity accelerates the falling plushie
        drawPlushieBillboard(ctx, state.grabbedPrize.artId, fProj.sx, fProj.sy, r, 0, fProj.depth, camYaw, 0.96, 1.06, false);
      }
    });
  }

  // Tumbling Slipped Plushie Falling Heavily Back onto the Mound (with live intensifying ground shadow!)
  if (state.slippedPrize) {
    const sProj = project(state.slippedPrize.x, state.slippedPrize.y, state.slippedPrize.z);
    const r = sProj.scale * 0.146;
    drawList.push({
      depth: sProj.depth,
      draw: () => {
        const dropShadow = project(state.slippedPrize.x, 0.004, state.slippedPrize.z);
        const dropHeight = Math.max(0, state.slippedPrize.y);
        const shadowScale = Math.max(0.55, 1.15 - dropHeight * 0.45);
        const pitchRatio = Math.max(0.28, Math.min(0.66, Math.sin(camPitch) * 1.45 + 0.1));
        drawWeightedGroundShadow(
          ctx,
          dropShadow.sx,
          dropShadow.sy,
          dropShadow.scale * 0.15 * shadowScale,
          dropShadow.scale * 0.15 * shadowScale * pitchRatio,
          Math.max(0.25, 0.95 - dropHeight * 0.55)
        );
        drawPlushieBillboard(
          ctx,
          state.slippedPrize.artId,
          sProj.sx,
          sProj.sy,
          r,
          state.slippedPrize.rot,
          sProj.depth,
          camYaw,
          0.97,
          1.04,
          false
        );
      }
    });
  }

  // 3D Braided Winch Wire + Iconic Coiled Spiral Power Cord + Sculpted UFO Solenoid Hub
  const hubProj = project(hubX, hubY, hubZ);
  const anchorProj = project(state.clawX, anchorY, state.clawZ);

  drawList.push({
    depth: hubProj.depth + 0.002,
    draw: () => {
      // Iconic coiled spiral crane cord draping organically from carriage edge to solenoid crown
      drawCoiledPowerCord(
        ctx,
        project,
        state.clawX + 0.065,
        anchorY + 0.01,
        state.clawZ - 0.03,
        hubX + 0.035,
        hubY + 0.045,
        hubZ - 0.01
      );

      // Taut braided stainless steel lift cable
      drawSatinRail(
        ctx,
        anchorProj,
        hubProj,
        Math.max(1.25, hubProj.scale * 0.0085),
        'rgba(74, 37, 17, 0.58)',
        '#CBD5E1',
        '#FFFFFF'
      );

      // Sculpted UFO Solenoid Housing (domed cream saucer cap + butter-yellow collar + brushed chrome barrel)
      const hubW = hubProj.scale * 0.145;
      const hubH = hubProj.scale * 0.092;
      ctx.save();
      ctx.translate(hubProj.sx, hubProj.sy);
      ctx.rotate(totalAngleX * 0.65);

      // Upper brushed stainless solenoid neck
      const neckGrad = ctx.createLinearGradient(-hubW * 0.28, 0, hubW * 0.28, 0);
      neckGrad.addColorStop(0, '#94A3B8');
      neckGrad.addColorStop(0.42, '#FFFFFF');
      neckGrad.addColorStop(1, '#64748B');
      ctx.fillStyle = neckGrad;
      ctx.strokeStyle = 'rgba(74, 37, 17, 0.55)';
      ctx.lineWidth = Math.max(1.2, hubProj.scale * 0.009);
      drawRoundRectPath(ctx, -hubW * 0.26, -hubH * 0.88, hubW * 0.52, hubH * 0.52, hubH * 0.16);
      ctx.fill();
      ctx.stroke();

      // Domed UFO pastel-yellow/cream saucer housing
      const ufoGrad = ctx.createLinearGradient(-hubW * 0.52, -hubH * 0.45, hubW * 0.52, hubH * 0.48);
      ufoGrad.addColorStop(0, '#FFF6C4');
      ufoGrad.addColorStop(0.45, '#FFC700');
      ufoGrad.addColorStop(1, '#D49600');
      ctx.fillStyle = ufoGrad;
      ctx.strokeStyle = 'rgba(74, 37, 17, 0.62)';
      ctx.lineWidth = Math.max(1.5, hubProj.scale * 0.011);
      drawRoundRectPath(ctx, -hubW * 0.52, -hubH * 0.44, hubW * 1.04, hubH * 0.88, hubH * 0.44);
      ctx.fill();
      ctx.stroke();

      // Soft glossy arc highlight across saucer crown
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-hubW * 0.16, -hubH * 0.20, hubW * 0.22, hubH * 0.13, -0.15, 0, Math.PI * 2);
      ctx.fill();

      // Glowing status LED jewel (soft warm gold idle, bright coral while dropping/grabbing)
      const isActiveGrab = state.phase === 'dropping' || state.phase === 'closing';
      ctx.fillStyle = isActiveGrab ? '#FF5370' : '#4A2511';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, hubH * 0.04, Math.max(2.4, hubH * 0.19), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  });

  // Carried Plushie hanging heavily under gravity inside the 3 prongs
  if (state.grabbedPrize && state.phase !== 'releasing') {
    const cProj = project(tipCenterX, tipCenterY - 0.032, tipCenterZ);
    const r = cProj.scale * 0.145;
    const carryTilt = totalAngleX * 1.18 + (state.gripShaky ? 0.28 : 0);
    drawList.push({
      depth: cProj.depth,
      draw: () => {
        // Subtle gravity stretch as the heavy plushie hangs suspended from the claw talons
        drawPlushieBillboard(
          ctx,
          state.grabbedPrize.artId,
          cProj.sx,
          cProj.sy,
          r,
          carryTilt,
          cProj.depth,
          camYaw,
          0.96,
          1.05,
          false
        );
      }
    });
  }

  // 3 Smooth Curved Stainless-Steel Prongs + Pastel Silicone Tip Sleeves (Japanese UFO Catcher style!)
  const prongAngles = [0.52, 2.62, 4.71];
  const spreadRad = (state.clawOpen * Math.PI) / 180;
  const upperArm = 0.14;
  const lowerArm = 0.135;

  prongAngles.forEach((az) => {
    const dirX = Math.cos(az);
    const dirZ = Math.sin(az);

    const j0x = hubX + dirX * 0.048;
    const j0y = hubY - 0.024;
    const j0z = hubZ + dirZ * 0.048;

    const elbowOut = 0.048 + Math.sin(spreadRad + 0.26) * upperArm;
    const elbowDown = Math.cos(spreadRad + 0.26) * upperArm;
    const j1x = hubX + dirX * elbowOut + Math.sin(totalAngleX) * elbowDown;
    const j1y = hubY - 0.024 - elbowDown * Math.cos(totalAngleX) * Math.cos(totalAngleZ);
    const j1z = hubZ + dirZ * elbowOut + Math.sin(totalAngleZ) * elbowDown;

    const tipOut = Math.max(0.025, elbowOut - Math.cos(spreadRad) * lowerArm * 0.68);
    const tipDown = elbowDown + lowerArm * 0.88;
    const j2x = hubX + dirX * tipOut + Math.sin(totalAngleX) * tipDown;
    const j2y = hubY - 0.024 - tipDown * Math.cos(totalAngleX) * Math.cos(totalAngleZ);
    const j2z = hubZ + dirZ * tipOut + Math.sin(totalAngleZ) * tipDown;

    const p0 = project(j0x, j0y, j0z);
    const p1 = project(j1x, j1y, j1z);
    const p2 = project(j2x, j2y, j2z);
    const sleeveStart = lerpPt(p1, p2, 0.58);
    const avgDepth = (p1.depth + p2.depth) * 0.5;

    drawList.push({
      depth: avgDepth,
      draw: () => {
        const outerW = Math.max(3.8, p1.scale * 0.027);
        const innerW = Math.max(1.9, p1.scale * 0.015);
        const isBackProng = avgDepth > hubProj.depth;

        // Smooth curved stainless steel talon (quadratic curve through elbow for fluid arcade look!)
        ctx.beginPath();
        ctx.moveTo(p0.sx, p0.sy);
        ctx.quadraticCurveTo(p1.sx, p1.sy, p2.sx, p2.sy);
        ctx.strokeStyle = isBackProng ? 'rgba(71, 85, 105, 0.68)' : 'rgba(74, 37, 17, 0.65)';
        ctx.lineWidth = outerW;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.strokeStyle = isBackProng ? '#94A3B8' : '#F8FAFC';
        ctx.lineWidth = innerW;
        ctx.stroke();

        // Pastel coral silicone rubber tip sleeve (real Japanese pastel UFO Catcher touch!)
        ctx.beginPath();
        ctx.moveTo(sleeveStart.sx, sleeveStart.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.strokeStyle = isBackProng ? '#D94B68' : '#FF5370';
        ctx.lineWidth = outerW * 0.92;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Tiny brass pivot joint pin at the elbow
        ctx.fillStyle = '#FFE066';
        ctx.strokeStyle = 'rgba(74, 37, 17, 0.62)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p1.sx, p1.sy, Math.max(2.2, outerW * 0.44), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });
  });

  // Painter's algorithm: farthest depth drawn first, nearest drawn last
  drawList.sort((a, b) => b.depth - a.depth);
  drawList.forEach((item) => item.draw());

  // 6. NEAR-SIDE TEMPERED GLASS + VERTICAL INTERIOR WARM LED STRIPS + FRONT GLASS REFLECTIONS
  if (camYaw >= 0) {
    drawGlassSidePanel(ctx, ftr, btr, bbr, fbr, 0.12, 0.44);
  } else {
    drawGlassSidePanel(ctx, ftl, btl, bbl, fbl, 0.12, 0.44);
  }

  // Smooth front glass specular sheen shifting dynamically with drag angle
  const glareShift = Math.sin(camYaw) * 0.18;
  const g0 = lerpPt(ftl, ftr, Math.max(0.04, 0.13 + glareShift));
  const g1 = lerpPt(ftl, ftr, Math.min(0.96, 0.26 + glareShift));
  const g2 = lerpPt(fbl, fbr, Math.min(0.96, 0.11 + glareShift));
  const g3 = lerpPt(fbl, fbr, Math.max(0.02, 0.01 + glareShift));
  drawQuad(ctx, g0, g1, g2, g3, 'rgba(255, 255, 255, 0.18)', null);

  // Subtle top & bottom tempered glass chrome bevels
  draw3DLine(ctx, ftl, ftr, 'rgba(255, 255, 255, 0.82)', 2.4);
  draw3DLine(ctx, ftl, ftr, 'rgba(130, 76, 86, 0.34)', 1.2);
  draw3DLine(ctx, fbl, fbr, 'rgba(74, 37, 17, 0.48)', 1.8);

  // Vertical Interior Warm-White LED Light Tubes lining front-left & front-right posts (Real UFO Catcher Signature!)
  const ledLTop = project(CABINET.left + 0.045, CABINET.ceiling - 0.06, CABINET.front - 0.02);
  const ledLBot = project(CABINET.left + 0.045, CABINET.floor + 0.06, CABINET.front - 0.02);
  const ledRTop = project(CABINET.right - 0.045, CABINET.ceiling - 0.06, CABINET.front - 0.02);
  const ledRBot = project(CABINET.right - 0.045, CABINET.floor + 0.06, CABINET.front - 0.02);

  [
    [ledLTop, ledLBot],
    [ledRTop, ledRBot]
  ].forEach(([topP, botP]) => {
    draw3DLine(ctx, topP, botP, 'rgba(255, 248, 220, 0.32)', Math.max(7, topP.scale * 0.042));
    draw3DLine(ctx, topP, botP, 'rgba(255, 253, 244, 0.92)', Math.max(2.2, topP.scale * 0.013));
  });

  // Powder-Coated Glossy Coral Front Corner Pillars (sleek pastel frame, no heavy harsh wireframe ink!)
  drawSatinRail(ctx, ftl, fbl, Math.max(2.6, ftl.scale * 0.02), 'rgba(74, 37, 17, 0.52)', '#FF6680', '#FFD8E0');
  drawSatinRail(ctx, ftr, fbr, Math.max(2.6, ftr.scale * 0.02), 'rgba(74, 37, 17, 0.52)', '#FF6680', '#FFD8E0');

  // 7. PROJECTING 3D ARCADE CONTROL CONSOLE DECK + INTERACTIVE 3D JOYSTICK & DOME BUTTONS!
  // Front glossy coral lip fascia of the projecting control deck + butter-yellow trim strip
  const lipGrad = ctx.createLinearGradient(0, deckFL.sy, 0, lipFL.sy);
  lipGrad.addColorStop(0, '#FF6B84');
  lipGrad.addColorStop(1, '#DF3E5C');
  drawQuad(ctx, deckFL, deckFR, lipFR, lipFL, lipGrad, 'rgba(74, 37, 17, 0.58)', 1.8);

  const lipTrimL = project(CABINET.left + 0.05, (CABINET.consoleTopY + CABINET.consoleLipY) * 0.5, CABINET.consoleFront - 0.016);
  const lipTrimR = project(CABINET.right - 0.05, (CABINET.consoleTopY + CABINET.consoleLipY) * 0.5, CABINET.consoleFront - 0.016);
  draw3DLine(ctx, lipTrimL, lipTrimR, '#FFE066', Math.max(2.2, lipTrimL.scale * 0.018));

  // Ergonomic sloped cream-blush top control panel surface (where joystick & buttons sit!)
  const deckTopGrad = ctx.createLinearGradient(0, fbl.sy, 0, deckFL.sy);
  deckTopGrad.addColorStop(0, '#FFF8F9');
  deckTopGrad.addColorStop(0.55, '#FDECEF');
  deckTopGrad.addColorStop(1, '#F8D4DC');
  drawQuad(ctx, fbl, fbr, deckFR, deckFL, deckTopGrad, 'rgba(74, 37, 17, 0.52)', 1.6);

  // Subtle recessed inner cream control bezel plate on the sloped console surface
  const plateBL = project(-1.22, -0.008, 0.87);
  const plateBR = project(1.22, -0.008, 0.87);
  const plateFR = project(1.22, -0.080, 1.33);
  const plateFL = project(-1.22, -0.080, 1.33);
  drawQuad(ctx, plateBL, plateBR, plateFR, plateFL, 'rgba(255, 255, 255, 0.52)', 'rgba(138, 76, 86, 0.24)', 1.2);
  // Crisp white highlight along front lip crease
  draw3DLine(ctx, deckFL, deckFR, 'rgba(255, 255, 255, 0.78)', 1.8);

  // Helper to compute exact surface Y on the gently sloped console deck at any Z in [0.82, 1.40]
  const deckYAt = (z) => {
    const t = (z - CABINET.front) / (CABINET.consoleFront - CABINET.front);
    return CABINET.floor + (CABINET.consoleTopY - CABINET.floor) * t;
  };

  // Helper to draw a real sculpted 3D cylindrical arcade push-button on the console deck
  const drawArcadeButton3D = ({
    x,
    z,
    radius,
    maxHeight,
    pressAmount,
    capTop,
    capSide,
    capRim,
    label,
    labelColor,
    hovered,
    disabled,
    glowColor
  }) => {
    const baseY = deckYAt(z);
    const baseP = project(x, baseY, z);
    const currentH = maxHeight * (1 - pressAmount * 0.72);
    const topP = project(x, baseY + currentH, z);
    const rx = baseP.scale * radius;
    const flatRatio = Math.max(0.32, Math.min(0.76, Math.sin(camPitch + 0.16) * 1.35 + 0.14));
    const ry = rx * flatRatio;

    ctx.save();
    if (disabled) ctx.globalAlpha = 0.58;

    // Optional soft LED under-glow when active/hovered
    if ((hovered || glowColor) && !disabled) {
      const gRad = ctx.createRadialGradient(baseP.sx, baseP.sy, rx * 0.4, baseP.sx, baseP.sy, rx * 1.45);
      gRad.addColorStop(0, hovered ? 'rgba(255, 199, 0, 0.45)' : glowColor);
      gRad.addColorStop(1, 'rgba(255, 199, 0, 0)');
      ctx.fillStyle = gRad;
      ctx.beginPath();
      ctx.ellipse(baseP.sx, baseP.sy, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cast contact shadow + outer recessed dark espresso arcade collar bezel
    ctx.fillStyle = 'rgba(74, 28, 22, 0.28)';
    ctx.beginPath();
    ctx.ellipse(baseP.sx + rx * 0.08, baseP.sy + ry * 0.18, rx * 1.24, ry * 1.24, 0, 0, Math.PI * 2);
    ctx.fill();

    const collarGrad = ctx.createLinearGradient(baseP.sx - rx * 1.18, baseP.sy, baseP.sx + rx * 1.18, baseP.sy);
    collarGrad.addColorStop(0, '#6B381E');
    collarGrad.addColorStop(0.5, '#4A2511');
    collarGrad.addColorStop(1, '#2D1408');
    ctx.fillStyle = collarGrad;
    ctx.strokeStyle = hovered && !disabled ? '#FFC700' : 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = hovered && !disabled ? 2.0 : 1.2;
    ctx.beginPath();
    ctx.ellipse(baseP.sx, baseP.sy, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cylindrical 3D button plunger skirt connecting base ellipse to raised top ellipse
    const capRx = rx * 0.94;
    const capRy = ry * 0.94;
    const wallGrad = ctx.createLinearGradient(baseP.sx - capRx, 0, baseP.sx + capRx, 0);
    wallGrad.addColorStop(0, capSide[0]);
    wallGrad.addColorStop(0.55, capSide[1]);
    wallGrad.addColorStop(1, capSide[2]);
    ctx.fillStyle = wallGrad;
    ctx.beginPath();
    ctx.ellipse(baseP.sx, baseP.sy, capRx, capRy, 0, 0, Math.PI);
    ctx.lineTo(topP.sx - capRx, topP.sy);
    ctx.ellipse(topP.sx, topP.sy, capRx, capRy, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = capRim;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Raised glossy 3D dome cap face
    const domeGrad = ctx.createRadialGradient(
      topP.sx - capRx * 0.28,
      topP.sy - capRy * 0.34,
      capRx * 0.08,
      topP.sx,
      topP.sy,
      capRx * 1.05
    );
    domeGrad.addColorStop(0, capTop[0]);
    domeGrad.addColorStop(0.58, capTop[1]);
    domeGrad.addColorStop(1, capTop[2]);
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = capRim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(topP.sx, topP.sy, capRx, capRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular glossy crescent highlight on top-left of button cap
    ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
    ctx.beginPath();
    ctx.ellipse(topP.sx - capRx * 0.26, topP.sy - capRy * 0.28, capRx * 0.34, capRy * 0.24, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // Crisp button label centered on top cap
    if (label && capRx > 10) {
      ctx.fillStyle = labelColor;
      ctx.font = `800 ${Math.max(8, Math.round(capRx * 0.56))}px "Bricolage Grotesque", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, topP.sx, topP.sy + 0.5);
    }

    ctx.restore();
    return { sx: topP.sx, sy: topP.sy, hitRadius: Math.max(24, rx * 1.38) };
  };

  // Build depth-sorted 3D console controls list so rotating sideways overlaps joystick & buttons in exact 3D order!
  const hitTargets = {
    joystick: null,
    dropBtn: null,
    viewBtn: null,
    shuffleBtn: null,
    coinSlot: { sx: coinCenter.sx, sy: coinCenter.sy, hitRadius: Math.max(24, coinW * 0.65) }
  };

  const consoleItems = [];

  // A. 3D Ball-Top Arcade Joystick (left side of projecting console)
  const joyXPos = -0.66;
  const joyZPos = 1.11;
  const joyBaseY = deckYAt(joyZPos);
  const joyBaseP = project(joyXPos, joyBaseY, joyZPos);

  consoleItems.push({
    depth: joyBaseP.depth,
    draw: () => {
      const rx = joyBaseP.scale * 0.19;
      const flatRatio = Math.max(0.32, Math.min(0.76, Math.sin(camPitch + 0.16) * 1.35 + 0.14));
      const ry = rx * flatRatio;
      const isJoyHover = state.hoverControl === 'joystick' || state.isDraggingJoystick;
      const joyDisabled = state.controlsDisabled;

      ctx.save();
      if (joyDisabled) ctx.globalAlpha = 0.62;

      // Subtle engraved 4-way directional arrows printed around joystick gate on the console deck
      const gateDirs = [
        { dx: 0, dz: -0.25 },
        { dx: 0, dz: 0.24 },
        { dx: -0.27, dz: 0 },
        { dx: 0.27, dz: 0 }
      ];
      gateDirs.forEach(({ dx, dz }) => {
        const pt = project(joyXPos + dx, deckYAt(joyZPos + dz) + 0.004, joyZPos + dz);
        ctx.fillStyle = isJoyHover ? '#FF5370' : 'rgba(74, 37, 17, 0.36)';
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, Math.max(2.2, pt.scale * 0.018), 0, Math.PI * 2);
        ctx.fill();
      });

      // Dust washer circular plate + dark recessed rubber boot
      ctx.fillStyle = 'rgba(74, 28, 22, 0.25)';
      ctx.beginPath();
      ctx.ellipse(joyBaseP.sx + rx * 0.08, joyBaseP.sy + ry * 0.16, rx * 1.16, ry * 1.16, 0, 0, Math.PI * 2);
      ctx.fill();

      const washerGrad = ctx.createRadialGradient(joyBaseP.sx, joyBaseP.sy, rx * 0.2, joyBaseP.sx, joyBaseP.sy, rx * 1.12);
      washerGrad.addColorStop(0, '#36190B');
      washerGrad.addColorStop(0.62, '#5C2C14');
      washerGrad.addColorStop(1, '#3D1C0B');
      ctx.fillStyle = washerGrad;
      ctx.strokeStyle = isJoyHover && !joyDisabled ? '#FFC700' : 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = isJoyHover && !joyDisabled ? 2.0 : 1.2;
      ctx.beginPath();
      ctx.ellipse(joyBaseP.sx, joyBaseP.sy, rx * 1.06, ry * 1.06, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner dust cap ring
      ctx.fillStyle = '#241006';
      ctx.beginPath();
      ctx.ellipse(joyBaseP.sx, joyBaseP.sy, rx * 0.46, ry * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tilting 3D stainless steel shaft + glossy coral-red spherical ball-top!
      const tiltX = (state.joyX || 0) * 0.46; // radians
      const tiltZ = (state.joyZ || 0) * 0.46;
      const shaftLen = 0.24;
      const tipX = joyXPos + Math.sin(tiltX) * shaftLen;
      const tipZ = joyZPos + Math.sin(tiltZ) * shaftLen;
      const tipY = joyBaseY + Math.cos(tiltX) * Math.cos(tiltZ) * shaftLen;
      const tipP = project(tipX, tipY, tipZ);

      // Brushed stainless steel shaft
      drawSatinRail(
        ctx,
        joyBaseP,
        tipP,
        Math.max(3.2, joyBaseP.scale * 0.024),
        'rgba(74, 37, 17, 0.62)',
        '#E2E8F0',
        '#FFFFFF'
      );

      // Soft cast shadow of the ball-top onto the dust washer
      ctx.fillStyle = 'rgba(42, 14, 10, 0.28)';
      ctx.beginPath();
      ctx.ellipse(
        joyBaseP.sx + (tipP.sx - joyBaseP.sx) * 0.55 + rx * 0.14,
        joyBaseP.sy + (tipP.sy - joyBaseP.sy) * 0.25 + ry * 0.12,
        rx * 0.54,
        ry * 0.54,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Glossy 3D Coral-Red Arcade Ball-Top Sphere
      const ballR = Math.max(13, tipP.scale * 0.118);
      const ballGrad = ctx.createRadialGradient(
        tipP.sx - ballR * 0.34,
        tipP.sy - ballR * 0.38,
        ballR * 0.06,
        tipP.sx,
        tipP.sy,
        ballR * 1.05
      );
      ballGrad.addColorStop(0, isJoyHover ? '#FFDCE4' : '#FFC4D0');
      ballGrad.addColorStop(0.28, isJoyHover ? '#FF7D96' : '#FF6482');
      ballGrad.addColorStop(0.68, '#E63256');
      ballGrad.addColorStop(0.92, '#8F1230');
      ballGrad.addColorStop(1, '#BD264A');
      ctx.fillStyle = ballGrad;
      ctx.strokeStyle = 'rgba(74, 20, 32, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tipP.sx, tipP.sy, ballR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Studio softbox glossy reflection on the spherical ball-top
      ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.beginPath();
      ctx.ellipse(tipP.sx - ballR * 0.32, tipP.sy - ballR * 0.34, ballR * 0.28, ballR * 0.16, -0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      hitTargets.joystick = {
        sx: tipP.sx,
        sy: tipP.sy,
        baseSx: joyBaseP.sx,
        baseSy: joyBaseP.sy,
        hitRadius: Math.max(32, ballR * 2.15)
      };
    }
  });

  // B. 3D Chunky Yellow "DROP" Arcade Dome Button (center-right)
  const dropP = project(0.12, deckYAt(1.12), 1.12);
  consoleItems.push({
    depth: dropP.depth,
    draw: () => {
      hitTargets.dropBtn = drawArcadeButton3D({
        x: 0.12,
        z: 1.12,
        radius: 0.185,
        maxHeight: 0.088,
        pressAmount: state.dropBtnPress || 0,
        capTop: ['#FFF5B0', '#FFC700', '#D99900'],
        capSide: ['#FFE066', '#E6A800', '#A66F00'],
        capRim: 'rgba(74, 37, 17, 0.65)',
        label: state.isBusy ? '...' : 'DROP',
        labelColor: '#4A2511',
        hovered: state.hoverControl === 'dropBtn',
        disabled: state.controlsDisabled,
        glowColor: 'rgba(255, 199, 0, 0.30)'
      });
    }
  });

  // C. 3D "VIEW" Camera Angle Push-Button
  const viewP = project(0.70, deckYAt(1.07), 1.07);
  consoleItems.push({
    depth: viewP.depth,
    draw: () => {
      const active = state.isRotatedView;
      hitTargets.viewBtn = drawArcadeButton3D({
        x: 0.70,
        z: 1.07,
        radius: 0.115,
        maxHeight: 0.064,
        pressAmount: state.viewBtnPress || 0,
        capTop: active ? ['#7A4225', '#4A2511', '#2B1207'] : ['#FFFFFF', '#FFF1F3', '#E8C5CD'],
        capSide: active ? ['#5C2E16', '#3A1C0B', '#220E04'] : ['#FDE8EC', '#DFB6C0', '#B88D98'],
        capRim: 'rgba(74, 37, 17, 0.62)',
        label: active ? 'RESET' : 'VIEW',
        labelColor: active ? '#FFC700' : '#4A2511',
        hovered: state.hoverControl === 'viewBtn',
        disabled: false,
        glowColor: active ? 'rgba(255, 199, 0, 0.28)' : null
      });
    }
  });

  // D. 3D "MIX" (Shuffle Pile) Push-Button
  const shufP = project(1.04, deckYAt(1.07), 1.07);
  consoleItems.push({
    depth: shufP.depth,
    draw: () => {
      hitTargets.shuffleBtn = drawArcadeButton3D({
        x: 1.04,
        z: 1.07,
        radius: 0.115,
        maxHeight: 0.064,
        pressAmount: state.shuffleBtnPress || 0,
        capTop: ['#FFFFFF', '#FFF5F7', '#E6C2CA'],
        capSide: ['#FDE8EC', '#DFB6C0', '#B88D98'],
        capRim: 'rgba(74, 37, 17, 0.62)',
        label: 'MIX',
        labelColor: '#4A2511',
        hovered: state.hoverControl === 'shuffleBtn',
        disabled: state.isBusy,
        glowColor: null
      });
    }
  });

  consoleItems.sort((a, b) => b.depth - a.depth);
  consoleItems.forEach((item) => item.draw());

  // Subtle top-right 3D Camera Orbit Indicator Pill
  const yawDeg = Math.round((camYaw * 180) / Math.PI);
  const isRotated = Math.abs(yawDeg) >= 3 || Math.abs(camPitch - 0.19) >= 0.05;
  const tagText = isRotated ? `3D ANGLE ${yawDeg > 0 ? `+${yawDeg}` : yawDeg}°` : 'DRAG GLASS TO ROTATE';
  ctx.font = '800 10px "Bricolage Grotesque", sans-serif';
  const tagW = Math.max(118, Math.ceil(ctx.measureText(tagText).width) + 20);
  const tagH = 22;
  const tagX = width - tagW - 12;
  const tagY = 12;
  ctx.fillStyle = isRotated ? '#4A2511' : 'rgba(74, 37, 17, 0.84)';
  drawRoundRectPath(ctx, tagX, tagY, tagW, tagH, 8);
  ctx.fill();
  ctx.fillStyle = '#FFC700';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, tagX + tagW / 2, tagY + tagH / 2 + 0.5);

  return hitTargets;
}
