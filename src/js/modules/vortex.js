/**
 * vortex.js
 * Realistic spiral-arm vortex (accretion-disk style) rendered on a
 * <canvas>. Tuned for performance: capped pixel ratio, no shadowBlur,
 * cached gradients, and fewer strands on touch/low-power devices.
 */


// ========================================
// CONFIGURACIONES VISUALES VORTEX
// ========================================

const VORTEX_PRESETS = {
  home: {
    renderer: 'signature',

    colors: [
      [139, 92, 246],
      [59, 130, 246],
      [230, 41, 122],
      [197, 162, 99],
      [139, 92, 246]
    ],

    arms: 6,
    strands: 4,
    steps: 84,
    chunk: 6,
    coreSize: 0.09,
    radius: 0.95,
    squash: 0.78,
    wind: 3.6,
    rotation: 1.35,
    rotationSpeed: 0.085
  },
  
  essential: {
    renderer: 'spiral',

    colors: [
      [139, 92, 246],
      [168, 85, 247],
      [217, 70, 239],
      [59, 130, 246],
      [139, 92, 246]
    ],

    arms: 4,
    strands: 3,
    steps: 55,
    chunk: 5,

    coreSize: 0.035,
    radius: 0.48,

    squash: 0.82,
    wind: 3.1,
    rotation: 1.4,
    rotationSpeed: 0.16
  },

  business: {
    renderer: 'filament',
    colors: [
      [37, 99, 235],
      [34, 211, 238],
      [96, 165, 250],
      [59, 130, 246],
      [37, 99, 235]
    ],
    arms: 6,
    strands: 3,
    steps: 72,
    chunk: 5,
    coreSize: 0.085,
    radius: 0.88,
    squash: 0.76,
    wind: 3.5,
    rotation: 1.2,
    rotationSpeed: 0.10
  },

  luxury: {
    renderer : 'golden',
    colors: [
      [197, 162, 99],
      [255, 225, 170],
      [217, 200, 178],
      [180, 135, 75],
      [197, 162, 99]
    ],
    arms: 7,
    strands: 3,
    steps: 80,
    chunk: 5,
    coreSize: 0.09,
    radius: 0.92,
    squash: 0.74,
    wind: 3.8,
    rotation: 1.3,
    rotationSpeed: 0.09
  }

};

export function initVortex(
  canvasId = 'vortex-canvas',
  presetName = 'essential'
) {
  
  // Seleccionar configuración visual
  const config = VORTEX_PRESETS[presetName] || VORTEX_PRESETS.essential;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let W, H, cx, cy, coreR, maxR, DPR;
  let mouseX = 0, mouseY = 0;
  let time = 0;
  let coreGrad, rimGrad, vignetteGrad;

  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  const isSmall = window.innerWidth < 900;
  const LOW_POWER = isTouch || isSmall;

  // Small ambient star field behind the vortex
  const stars = [];
  function buildStars() {
    stars.length = 0;
    const n = LOW_POWER ? 35 : 90;
    for (let i = 0; i < n; i++) {
      stars.push({
        x: Math.random(), y: Math.random(),
        r: Math.random() * 1.4 + 0.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.5 + Math.random() * 1.2
      });
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, LOW_POWER ? 1 : 1.25);
    W = canvas.width = canvas.offsetWidth * DPR;
    H = canvas.height = canvas.offsetHeight * DPR;
    cx = W * 0.68;
    cy = H * 0.5;
    coreR = Math.min(W, H) * config.coreSize;
    maxR = Math.max(W, H) * config.radius; // bigger, fills most of the hero
    buildStars();

    // Cache gradients here instead of rebuilding every frame (expensive).
    rimGrad = ctx.createRadialGradient(cx, cy, coreR * 0.7, cx, cy, coreR * 1.5);
    rimGrad.addColorStop(0, 'rgba(255,255,255,0)');
    rimGrad.addColorStop(0.6, 'rgba(255,255,255,0.10)');
    rimGrad.addColorStop(1, 'rgba(255,255,255,0)');

    coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
    coreGrad.addColorStop(0, 'rgba(0,0,0,1)');
    coreGrad.addColorStop(0.85, 'rgba(0,0,0,1)');
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');

    vignetteGrad = ctx.createRadialGradient(cx, cy, maxR * 0.35, cx, cy, maxR * 1.05);
    vignetteGrad.addColorStop(0, 'rgba(7,7,11,0)');
    vignetteGrad.addColorStop(1, 'rgba(7,7,11,0.9)');
  }
  window.addEventListener('resize', resize);
  resize();

  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 26;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 26;
  });

  // Cyclic palette: red -> magenta -> violet -> blue -> back to red
  const stops = config.colors;
  function paletteColor(t) {
    t = ((t % 1) + 1) % 1;
    const seg = t * (stops.length - 1);
    const i = Math.floor(seg);
    const f = seg - i;
    const a = stops[i], b = stops[Math.min(i + 1, stops.length - 1)];
    const r = Math.round(a[0] + (b[0] - a[0]) * f);
    const g = Math.round(a[1] + (b[1] - a[1]) * f);
    const bl = Math.round(a[2] + (b[2] - a[2]) * f);
    return [r, g, bl];
  }
  function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

  const ARMS = LOW_POWER ? Math.max(3, config.arms - 1)
  : config.arms;

  const STRANDS_PER_ARM = LOW_POWER ? Math.max(2, config.strands - 1)
  : config.strands;
  const strands = [];
  for (let a = 0; a < ARMS; a++) {
    for (let s = 0; s < STRANDS_PER_ARM; s++) {
      strands.push({
        baseAngle: (Math.PI * 2 / ARMS) * a + s * 0.09,
        colorT: a / ARMS + s * 0.02,
        wobbleFreq: 2.5 + Math.random() * 2.5,
        wobbleAmp: 0.06 + Math.random() * 0.10,
        wobblePhase: Math.random() * Math.PI * 2,
        widthMul: 0.6 + Math.random() * 0.8
      });
    }
  }

  const STEPS = LOW_POWER ? 40 :config.steps;
  const CHUNK = LOW_POWER ? 3 :config.chunk;


// ========================================
// PARTÍCULAS DE LA GALAXIA BUSINESS
// ========================================

const filamentParticles = [];

if (config.renderer === 'filament') {

  const PARTICLE_COUNT = LOW_POWER ? 900 : 1400;

  for (let i = 0; i < PARTICLE_COUNT; i++) {

    filamentParticles.push({
      arm: Math.floor(Math.random() * config.arms),

      progress: Math.random(),

      offset: (Math.random() - 0.5) * 0.55,

      size: Math.random() * 1.5 + 0.3,

      phase: Math.random() * Math.PI * 2,

      speed: Math.random() * 0.15 + 0.04,

      colorT: Math.random()
    });

  }
}

// ========================================
// PARTÍCULAS DE COSMIC SPIRAL — ESSENTIAL
// ========================================

const spiralParticles = [];

if (config.renderer === 'spiral') {

  const PARTICLE_COUNT = LOW_POWER ? 90 : 160;

  for (let i = 0; i < PARTICLE_COUNT; i++) {

    spiralParticles.push({

      arm: Math.floor(Math.random() * config.arms),

      progress: Math.random(),

      offset: (Math.random() - 0.5) * 0.7,

      size: Math.random() * 1.5 + 0.3,

      phase: Math.random() * Math.PI * 2,

      speed: Math.random() * 0.12 + 0.03,

      colorT: Math.random()

    });

  }

}


// ========================================
// PARTÍCULAS DORADAS — LUXURY
// ========================================

const goldenParticles = [];

if (config.renderer === 'golden') {

  const PARTICLE_COUNT = LOW_POWER ? 160 : 360;

  for (let particleIndex = 0; particleIndex < PARTICLE_COUNT; particleIndex++) {

    goldenParticles.push({
      arm: Math.floor(Math.random() * config.arms),

      progress: Math.random(),

      offset: (Math.random() - 0.5) * 0.65,

      size: Math.random() * 1.3 + 0.35,

      phase: Math.random() * Math.PI * 2,

      speed: Math.random() * 0.45 + 0.15,

      colorT: Math.random()
    });

  }
}



// ========================================
// NUBES DE POLVO CÓSMICO — BUSINESS
// ========================================

const dustClouds = [];

if (config.renderer === 'filament') {

  const DUST_COUNT = LOW_POWER ? 180 : 300;

  for (let i = 0; i < DUST_COUNT; i++) {

    dustClouds.push({

      arm: Math.floor(Math.random() * config.arms),

      progress: Math.random(),

      spread: (Math.random() - 0.5) * 0.9,

      size: Math.random() * 2.5 + 0.5,

      opacity: Math.random() * 0.12 + 0.025,

      phase: Math.random() * Math.PI * 2

    });
  }
}

// ========================================
// PARTÍCULAS DE PROFUNDIDAD GALÁCTICA
// ========================================

const depthParticles = [];

if (config.renderer === 'filament') {

  const DEPTH_COUNT = LOW_POWER ? 250 : 400;

  for (let i = 0; i < DEPTH_COUNT; i++) {

    depthParticles.push({

      x: Math.random(),
      y: Math.random(),

      size: Math.random() * 1.2 + 0.2,

      opacity: Math.random() * 0.35 + 0.05,

      phase: Math.random() * Math.PI * 2,

      speed: Math.random() * 0.2 + 0.05

    });
  }
}

// ========================================
// REGIONES LUMINOSAS DE LOS BRAZOS
// ========================================

const armHighlights = [];

if (config.renderer === 'filament') {

  const HIGHLIGHT_COUNT = LOW_POWER ? 45 : 65;

  for (let i = 0; i < HIGHLIGHT_COUNT; i++) {

    armHighlights.push({

      arm: Math.floor(Math.random() * config.arms),

      progress: Math.random() * 0.75 + 0.15,

      offset: (Math.random() - 0.5) * 0.3,

      size: Math.random() * 2.5 + 1,

      phase: Math.random() * Math.PI * 2,

      speed: Math.random() * 0.5 + 0.2,

      color: Math.random()

    });

  }

}

  function drawStrand(strand) {
    const pointsPerChunk = STEPS / CHUNK;
    const pts = [];

    for (let i = 0; i <= STEPS; i++) {
      const tt = i / STEPS; // 0 near core -> 1 at outer edge
      const r = coreR + (maxR - coreR) * Math.pow(tt, 0.92);
      // logarithmic spiral winding
      const wind = config.wind * Math.log(r / coreR);
      // differential rotation: inner sections sweep faster (Keplerian feel)
      const diffRotation = 
      (config.rotation / Math.sqrt(tt + 0.06))*
      (time * config.rotationSpeed);
      // organic wobble so arms look like turbulent filaments, not perfect curves
      const wobble = Math.sin(tt * strand.wobbleFreq * Math.PI + strand.wobblePhase + time * 0.4) * strand.wobbleAmp * (1 - tt * 0.6);
      const theta = strand.baseAngle + wind + diffRotation + wobble;

      const squash = config.squash; // slight ellipse for perspective
      const x = cx + Math.cos(theta) * r + mouseX * DPR * tt;
      const y = cy + Math.sin(theta) * r * squash + mouseY * DPR * tt;
      pts.push({ x, y, tt });
    }

    // Cheap glow: one soft wide pass + one crisp bright pass, no shadowBlur
    // (that's the expensive part on tablets/GPUs).
    for (let c = 0; c < CHUNK; c++) {
      const start = Math.floor(c * pointsPerChunk);
      const end = Math.min(STEPS, Math.floor((c + 1) * pointsPerChunk) + 1);
      const midT = (pts[start].tt + pts[end - 1].tt) / 2;
      const color = paletteColor(strand.colorT + midT * 0.35);
      const baseWidth = (0.8 + midT * 3.4) * strand.widthMul * DPR;
      const alpha = 0.16 + midT * 0.55;

      ctx.beginPath();
      ctx.moveTo(pts[start].x, pts[start].y);
      for (let i = start + 1; i < end; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (!LOW_POWER) {
        ctx.strokeStyle = rgba(color, alpha * 0.35);
        ctx.lineWidth = baseWidth * 2.4;
        ctx.stroke();
      }
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = baseWidth;
      ctx.stroke();
    }
  }

// ========================================
// GALAXIA BUSINESS — FILAMENTOS CÓSMICOS
// ========================================

function drawFilamentGalaxy() {

  // ========================================
  // DIBUJAR PARTÍCULAS DE PROFUNDIDAD
  // ========================================

  depthParticles.forEach(particle => {

  const twinkle =
    0.5 + Math.sin(
      time * particle.speed + particle.phase
    ) * 0.5;

  const alpha =
    particle.opacity * twinkle;

    const x = particle.x * W;
    const y = particle.y * H;

    ctx.beginPath();

    ctx.fillStyle = `rgba(180, 210, 255, ${alpha})`;

    ctx.arc(
      x,
      y,
      particle.size * DPR,
      0,
      Math.PI * 2
    );

    ctx.fill();
  });

  const rotation = time * config.rotationSpeed;

// ========================================
// BRAZOS LUMINOSOS DE LA GALAXIA
// ========================================

for (let arm = 0; arm < config.arms; arm++) {

  ctx.beginPath();

  for (let step = 0; step <= 100; step++) {

    const progress = step / 100;

    const radius =
      coreR + (maxR - coreR) * progress;

    const angle =
      (arm / config.arms) * Math.PI * 2 +
      config.wind * Math.log(radius / coreR + 1) +
      time * config.rotationSpeed;

    const irregularity =
      Math.sin(progress * 24 + time * 0.5 + arm) * 0.035;

    const finalRadius =
      radius * (1 + irregularity);

    const x =
      cx + Math.cos(angle) * finalRadius;

    const y =
      cy + Math.sin(angle) * finalRadius * config.squash;

    if (step === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }

  }

  const color = paletteColor(arm / config.arms);

  ctx.strokeStyle = rgba(color, 0.13);
  ctx.lineWidth = 2.2 * DPR;
  ctx.stroke();

}

// ========================================
// DIBUJAR NUBES DE POLVO CÓSMICO
// ========================================

dustClouds.forEach(cloud => {

  const progress = cloud.progress;

  const radius =
    coreR + (maxR - coreR) * Math.pow(progress, 0.85);

  const armAngle =
    (cloud.arm / config.arms) * Math.PI * 2;

  const spiralAngle =
    armAngle +
    config.wind * Math.log(radius / coreR + 1) +
    time * config.rotationSpeed;

  const angle =
    spiralAngle + cloud.spread;

  const x =
    cx + Math.cos(angle) * radius;

  const y =
    cy + Math.sin(angle) * radius * config.squash;

  const pulse =
    0.75 + Math.sin(time * 0.25 + cloud.phase) * 0.25;

  const color = paletteColor(cloud.progress);

  ctx.beginPath();

  ctx.fillStyle = rgba(color, cloud.opacity * pulse);

  ctx.arc(
    x,
    y,
    cloud.size * DPR,
    0,
    Math.PI * 2
  );

  ctx.fill();

});

// ========================================
// DESTELLOS LUMINOSOS DE LOS BRAZOS
// ========================================

armHighlights.forEach(highlight => {

  const progress = highlight.progress;

  const radius =
    coreR + (maxR - coreR) * Math.pow(progress, 0.85);

  const armAngle =
    (highlight.arm / config.arms) * Math.PI * 2;

  const spiralAngle =
    armAngle +
    config.wind * Math.log(radius / coreR + 1) +
    time * config.rotationSpeed;

  const angle =
    spiralAngle + highlight.offset;

  const x =
    cx + Math.cos(angle) * radius;

  const y =
    cy + Math.sin(angle) * radius * config.squash;

  const pulse =
    0.5 + Math.sin(
      time * highlight.speed + highlight.phase
    ) * 0.5;

  const color = paletteColor(highlight.color);

  const glowRadius = highlight.size * 5 * DPR;

  const gradient = ctx.createRadialGradient(
    x, y, 0,
    x, y, glowRadius
  );

  gradient.addColorStop(0, rgba(color, 0.5 * pulse));
  gradient.addColorStop(0.35, rgba(color, 0.2 * pulse));
  gradient.addColorStop(1, rgba(color, 0));

  ctx.beginPath();
  ctx.fillStyle = gradient;
  ctx.arc(x, y, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.fillStyle = rgba(color, 0.65 * pulse);
  ctx.arc(x, y, highlight.size * DPR, 0, Math.PI * 2);
  ctx.fill();

});

// ========================================
// FILAMENTOS IRREGULARES Y TURBULENTOS
// ========================================

for (let arm = 0; arm < config.arms; arm++) {

  const FILAMENT_COUNT = 5;
  const SEGMENTS = 70;

  for (let strand = 0; strand < FILAMENT_COUNT; strand++) {

    const phase = strand * 2.4 + arm * 1.7;

    ctx.beginPath();

    for (let step = 0; step <= SEGMENTS; step++) {

      const progress = step / SEGMENTS;

      const radius =
        coreR + (maxR - coreR) * progress;

      const baseAngle =
        (arm / config.arms) * Math.PI * 2 +
        config.wind * Math.log(radius / coreR + 1) +
        time * config.rotationSpeed;

      // Turbulencia angular.
      const turbulence =
        Math.sin(progress * 22 + phase + time * 0.5) * 0.09 +
        Math.sin(progress * 47 - phase + time * 0.3) * 0.035;

      // Variaciones en el radio.
      const radialNoise =
        Math.sin(progress * 30 + phase + time * 0.4) * 0.035;

      const angle =
        baseAngle + turbulence + (strand - 2) * 0.035;

      const finalRadius =
        radius * (1 + radialNoise);

      const x =
        cx + Math.cos(angle) * finalRadius;

      const y =
        cy + Math.sin(angle) * finalRadius * config.squash;

      if (step === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

    }

    const color =
      paletteColor((arm + strand / FILAMENT_COUNT) / config.arms);

    ctx.strokeStyle = rgba(color, 0.10);
    ctx.lineWidth = (0.6 + strand * 0.16) * DPR;
    ctx.lineCap = 'round';
    ctx.stroke();

  }

}

  // ========================================
  // CORRIENTES DE GAS CÓSMICO
  // ========================================

  const gasColors = [
    [34, 211, 238],  // Cian
    [59, 130, 246],  // Azul
    [249, 115, 22],  // Naranja
    [96, 165, 250]   // Azul claro
  ];

  for (let arm = 0; arm < config.arms; arm++) {

    for (let stream = 0; stream < 4; stream++) {

      const progress = 0.2 + stream * 0.17;
      const radius =
      coreR + (maxR - coreR) * progress;

      const angle =
        (arm / config.arms) * Math.PI * 2 +
        config.wind * Math.log(radius / coreR + 1) +
        time * config.rotationSpeed;

      const color = gasColors[
        (arm + stream) % gasColors.length
      ];

      const pulse =
        0.65 + Math.sin(time * 0.8 + arm + stream) * 0.35;

      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius * config.squash;

      const gradient = ctx.createRadialGradient(
        x, y, 0,
        x, y, 28 * DPR
      );

      gradient.addColorStop(0, rgba(color, 0.16 * pulse));
      gradient.addColorStop(0.4, rgba(color, 0.07 * pulse));
      gradient.addColorStop(1, rgba(color, 0));

      ctx.beginPath();
      ctx.fillStyle = gradient;
      ctx.arc(x, y, 28 * DPR, 0, Math.PI * 2);
      ctx.fill();
  }
}

  // ========================================
  // NÚCLEO AZUL-BLANCO LUMINOSO
  // ========================================

  const glowRadius = coreR * 5;

  const nucleusGradient = ctx.createRadialGradient(
    cx, cy, 0,
    cx, cy, glowRadius
  );

  nucleusGradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  nucleusGradient.addColorStop(0.12, 'rgba(186, 230, 253, 0.85)');
  nucleusGradient.addColorStop(0.35, 'rgba(59, 130, 246, 0.35)');
  nucleusGradient.addColorStop(0.7, 'rgba(37, 99, 235, 0.10)');
  nucleusGradient.addColorStop(1, 'rgba(37, 99, 235, 0)');

  ctx.beginPath();
  ctx.fillStyle = nucleusGradient;
  ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Centro brillante.
  ctx.beginPath();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.arc(cx, cy, coreR * 0.38, 0, Math.PI * 2);
  ctx.fill();

  filamentParticles.forEach(particle => {

    const progress = particle.progress;

    // Distancia de la partícula respecto al núcleo.
    const radius =
      coreR + (maxR - coreR) * Math.pow(progress, 0.85);

    // Distribución de los brazos espirales.
    const armAngle =
      (particle.arm / config.arms) * Math.PI * 2;

    // Curvatura de la espiral.
    const spiralAngle =
      armAngle +
      config.wind * Math.log(radius / coreR + 1) +
      rotation;

    // Pequeñas irregularidades para evitar brazos perfectos.
    const wobble =
      Math.sin(progress * 18 + particle.phase + time * 0.4) * 0.12;

    const angle =
      spiralAngle + particle.offset + wobble;

    const x =
      cx + Math.cos(angle) * radius;

    const y =
      cy + Math.sin(angle) * radius * config.squash;

    // Brillo variable de las partículas.
    const pulse =
      0.55 + Math.sin(time * particle.speed + particle.phase) * 0.35;

    const alpha =
      pulse * (1 - progress * 0.45);

    const color = paletteColor(particle.colorT);

    ctx.beginPath();

    ctx.fillStyle = rgba(color, alpha);

    ctx.arc(
      x,
      y,
      particle.size * DPR,
      0,
      Math.PI * 2
    );

    ctx.fill();

  });

}


// ========================================
// ESSENTIAL — COSMIC SPIRAL OPTIMIZADA
// ========================================

function drawSpiralGalaxy() {

  const rotation = time * config.rotationSpeed;
  const SEGMENTS = LOW_POWER ? 32 : 42;

  // 1. Brazos espirales
  for (let arm = 0; arm < config.arms; arm++) {

    ctx.beginPath();

    for (let step = 0; step <= SEGMENTS; step++) {

      const progress = step / SEGMENTS;

      const radius =
        coreR + (maxR - coreR) * progress;

      const armAngle =
        (arm / config.arms) * Math.PI * 2;

      const spiralAngle =
        armAngle +
        config.wind * Math.log(radius / coreR + 1) +
        rotation;

      const irregularity =
        Math.sin(progress * 16 + arm * 2.3 + time * 0.2) * 0.12;

      const angle = spiralAngle + irregularity;

      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius * config.squash;

      if (step === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    const color = paletteColor(arm / config.arms);

    ctx.strokeStyle = rgba(color, 0.24);
    ctx.lineWidth = 1.5 * DPR;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // 2. Partículas cósmicas
  spiralParticles.forEach(particle => {

    const progress = particle.progress;

    const radius =
      coreR + (maxR - coreR) * progress;

    const armAngle =
      (particle.arm / config.arms) * Math.PI * 2;

    const spiralAngle =
      armAngle +
      config.wind * Math.log(radius / coreR + 1) +
      rotation;

    const irregularity =
      Math.sin(progress * 20 + particle.phase + time * 0.2) * 0.12;

    const angle =
      spiralAngle + particle.offset + irregularity;

    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius * config.squash;

    const pulse =
      0.5 + Math.sin(time * particle.speed + particle.phase) * 0.25;

    const color = paletteColor(particle.colorT);

    ctx.beginPath();
    ctx.fillStyle = rgba(color, pulse * (1 - progress * 0.3));
    ctx.arc(x, y, particle.size * DPR, 0, Math.PI * 2);
    ctx.fill();

  });

  // 3. Núcleo pequeño y luminoso
  const glowRadius = coreR * 2.2;

  const nucleusGradient = ctx.createRadialGradient(
    cx, cy, 0,
    cx, cy, glowRadius
  );

  nucleusGradient.addColorStop(0, 'rgba(255,255,255,0.65)');
  nucleusGradient.addColorStop(0.2, 'rgba(216,180,254,0.35)');
  nucleusGradient.addColorStop(0.55, 'rgba(139,92,246,0.12)');
  nucleusGradient.addColorStop(1, 'rgba(59,130,246,0)');

  ctx.beginPath();
  ctx.fillStyle = nucleusGradient;
  ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.fillStyle = 'rgba(245,243,255,0.8)';
  ctx.arc(cx, cy, Math.max(1.5, coreR * 0.18), 0, Math.PI * 2);
  ctx.fill();

}


// ========================================
// LUXURY — GOLDEN GALAXY
// ========================================

function drawGoldenGalaxy() {

  const rotation = time * config.rotationSpeed;
  const SEGMENTS = LOW_POWER ? 42 : 64;

  // ========================================
  // 1. BRAZOS ESPIRALES DORADOS
  // ========================================

  for (let arm = 0; arm < config.arms; arm++) {

    ctx.beginPath();

    for (let step = 0; step <= SEGMENTS; step++) {

      const progress = step / SEGMENTS;

      const radius =
        coreR + (maxR - coreR) * progress;

      const baseAngle =
        (arm / config.arms) * Math.PI * 2;

      const spiralAngle =
        baseAngle +
        config.wind * Math.log(radius / coreR + 1) +
        rotation;

      // Irregularidad orgánica.
      const turbulence =
        Math.sin(progress * 19 + arm * 2.1 + time * 0.3) * 0.075 +
        Math.sin(progress * 37 - arm + time * 0.2) * 0.025;

      const radialVariation =
        Math.sin(progress * 23 + arm * 1.8) * 0.018;

      const angle = spiralAngle + turbulence;

      const finalRadius =
        radius * (1 + radialVariation);

      const x =
        cx + Math.cos(angle) * finalRadius;

      const y =
        cy + Math.sin(angle) * finalRadius * config.squash;

      if (step === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

    }

    const color = paletteColor(arm / config.arms);

    // Primera capa: filamento suave.
    ctx.strokeStyle = rgba(color, 0.38);
    ctx.lineWidth = 4 * DPR;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Segunda capa: núcleo del filamento.
    ctx.strokeStyle = rgba(color, 0.42);
    ctx.lineWidth = 1.6 * DPR;
    ctx.shadowColor = 'rgba(197, 162, 99, 0.35)';
    ctx.shadowBlur = LOW_POWER ? 2 : 5;
    ctx.shadowBlur = 0;
    ctx.stroke();

  }
  // ========================================
  // 2. PARTÍCULAS DE POLVO ESTELAR
  // ========================================

  goldenParticles.forEach(particle => {

    const progress = particle.progress;

    const radius =
      coreR + (maxR - coreR) * Math.pow(progress, 0.88);

    const armAngle =
      (particle.arm / config.arms) * Math.PI * 2;

    const spiralAngle =
      armAngle +
      config.wind * Math.log(radius / coreR + 1) +
      rotation;

    const irregularity =
      Math.sin(
      progress * 21 +
      particle.phase +
      time * 0.25
    ) * 0.14;

    const angle =
      spiralAngle + particle.offset + irregularity;

    const x =
      cx + Math.cos(angle) * radius;

    const y =
      cy + Math.sin(angle) * radius * config.squash;

    const pulse =
      0.40 +
      Math.sin(time * particle.speed + particle.phase) * 0.45;

    const alpha =
      pulse * (1 - progress * 0.35);

    const color = paletteColor(particle.colorT);

    ctx.beginPath();

    ctx.fillStyle = rgba(color, alpha);

    ctx.arc(
      x,
      y,
      particle.size * DPR,
      0,
      Math.PI * 2
    );

    ctx.fill();

  });

  // ========================================
  // 3. NÚCLEO DORADO
  // ========================================

  const glowRadius = coreR * 3.2;

  const nucleusGradient = ctx.createRadialGradient(
    cx, cy, 0,
    cx, cy, glowRadius
  );

  nucleusGradient.addColorStop(
    0,
    'rgba(255, 225, 170, 0.48)'
  );

  nucleusGradient.addColorStop(
    0.18,
    'rgba(214, 189, 145, 0.28)'
  );

  nucleusGradient.addColorStop(
    0.48,
    'rgba(177, 138, 80, 0.12)'
  );

  nucleusGradient.addColorStop(
    1,
    'rgba(177, 138, 80, 0)'
  );

  ctx.beginPath();
  ctx.fillStyle = nucleusGradient;
  ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Centro cálido y pequeño.
  ctx.beginPath();

  ctx.fillStyle = 'rgba(255, 225, 170, 0.65)';

  ctx.arc(
    cx,
    cy,
    Math.max(1.5 * DPR, coreR * 0.16),
    0,
    Math.PI * 2
  );

  ctx.fill();

}

  const FRAME_INTERVAL = 1000 / 30;
  let lastFrame = 0;
  let rafId = 0;
  let canvasVisible = true;
  let pageVisible = !document.hidden;

  function scheduleDraw() {
    if (!rafId && canvasVisible && pageVisible) {
      rafId = requestAnimationFrame(draw);
    }
  }

  function draw(now) {
    rafId = 0;
    if (!canvasVisible || !pageVisible) return;

    if (FRAME_INTERVAL && now - lastFrame < FRAME_INTERVAL) {
      scheduleDraw();
      return;
    }
    const elapsed = lastFrame ? Math.min((now - lastFrame) / 1000, 0.1) : 0;
    lastFrame = now;

    time += elapsed;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    // background stars
    stars.forEach(s => {
      const tw = 0.4 + Math.abs(Math.sin(time * s.speed + s.phase)) * 0.6;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r * DPR, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${0.25 * tw})`;
      ctx.fill();
    });


    if (config.renderer === 'filament') {

      drawFilamentGalaxy();

    } else if (config.renderer === 'spiral') {

      drawSpiralGalaxy();

    } else if (config.renderer === 'golden') {

      drawGoldenGalaxy();

    } else {

    strands.forEach(drawStrand);

    }

    ctx.globalCompositeOperation = 'source-over';

    // event horizon rim + solid core + vignette, all pre-built in resize()
    // ========================================
    // EFECTOS DEL VÓRTICE CLÁSICO — HOME
    // ========================================

  if (config.renderer === 'signature') {

    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = vignetteGrad;
    ctx.fillRect(0, 0, W, H);

    }

    scheduleDraw();
  }

  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    if (!pageVisible && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (pageVisible) {
      lastFrame = 0;
      scheduleDraw();
    }
  });

  if ('IntersectionObserver' in window) {
    const canvasObserver = new IntersectionObserver(entries => {
      canvasVisible = entries[0].isIntersecting;
      if (!canvasVisible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (canvasVisible) {
        lastFrame = 0;
        scheduleDraw();
      }
    }, { threshold: 0.01 });
    canvasObserver.observe(canvas);
  }

  scheduleDraw();
}
