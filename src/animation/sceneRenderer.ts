// 1280x720 Cinema 2D Canvas Renderer for "Strings & Whiskers"
// Renders the cozy blanket hill, 6 macro wound phosphor-bronze guitar strings with strict
// 1-string-1-pitch wave physics, realistic articulated feline IK leg-to-string contacts,
// sunlit dust motes, floating musical notes, and interactive string plucking.

import { drawFluffyKitten, KittenFootTargets, KittenRenderState } from './kittenRenderer';
import { drawRoomAndGuitarWorld } from './roomRevealRenderer';
import { CatLimb, FILM_DURATION, GUITAR_STRINGS, STORY_AUDIO_CUES } from './timeline';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;

export interface StringWaveState {
  amplitude: number;
  phase: number;
  frequency: number;
  glow: number;
  thickness: number;
  colorLight: string;
  colorMid: string;
  colorDark: string;
  noteName: string;
  sag: number;
  sagX: number;
}

export interface FloatingNote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  symbol: string;
  life: number;
  maxLife: number;
  size: number;
  rotation: number;
  color: string;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  heavy: boolean;
}

export interface DustMote {
  x: number;
  y: number;
  r: number;
  speedX: number;
  speedY: number;
  alpha: number;
  phase: number;
}

export interface SceneEffects {
  strings: StringWaveState[];
  notes: FloatingNote[];
  rings: ShockwaveRing[];
  motes: DustMote[];
  cameraShake: number;
  lastPluckTime: number;
  lastPluckString: number;
  lastPluckX: number;
  lastLimb: CatLimb;
}

export function createInitialSceneEffects(): SceneEffects {
  const motes: DustMote[] = [];
  for (let i = 0; i < 42; i++) {
    motes.push({
      x: Math.random() * STAGE_WIDTH,
      y: Math.random() * STAGE_HEIGHT,
      r: 1.5 + Math.random() * 4.2,
      speedX: 6 + Math.random() * 14,
      speedY: -4 - Math.random() * 10,
      alpha: 0.14 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return {
    strings: GUITAR_STRINGS.map((spec) => ({
      amplitude: 0,
      phase: 0,
      frequency: spec.visualFreq,
      glow: 0,
      thickness: spec.thickness,
      colorLight: spec.colorLight,
      colorMid: spec.colorMid,
      colorDark: spec.colorDark,
      noteName: spec.noteName,
      sag: 0,
      sagX: 640,
    })),
    notes: [],
    rings: [],
    motes,
    cameraShake: 0,
    lastPluckTime: -10,
    lastPluckString: 2,
    lastPluckX: 640,
    lastLimb: 'fr',
  };
}

export function triggerVisualStringPluck(
  effects: SceneEffects,
  stringIndex: number,
  x: number,
  y: number,
  intensity = 1,
  heavy = false,
  noteLabel?: string,
  currentTime = 0,
  limb: CatLimb = 'fr'
) {
  const idx = Math.max(0, Math.min(effects.strings.length - 1, stringIndex));
  const str = effects.strings[idx];
  str.amplitude = Math.max(str.amplitude, (heavy ? 38 : 18) * intensity);
  str.phase = 0;
  str.glow = Math.min(1, str.glow + (heavy ? 1.0 : 0.85) * intensity);

  effects.lastPluckTime = currentTime;
  effects.lastPluckString = idx;
  effects.lastPluckX = x;
  effects.lastLimb = limb;

  if (heavy) {
    effects.cameraShake = Math.max(effects.cameraShake, 16);
  }

  effects.rings.push({
    x,
    y,
    radius: 16,
    maxRadius: heavy ? 420 : 175,
    alpha: heavy ? 0.92 : 0.65,
    heavy,
  });

  if (heavy) {
    effects.rings.push({
      x,
      y,
      radius: 44,
      maxRadius: 530,
      alpha: 0.68,
      heavy: true,
    });
  }

  if (noteLabel) {
    const count = heavy ? 3 : 1;
    const colors = ['#FFE27A', '#FFD066', '#FFF3C4', '#F7B06E'];
    for (let i = 0; i < count; i++) {
      effects.notes.push({
        x: x + (Math.random() - 0.5) * 36,
        y: y - 16 - i * 14,
        vx: (Math.random() - 0.5) * 32,
        vy: -56 - Math.random() * 34,
        symbol: i === 0 ? noteLabel : i === 1 ? '♪' : '♫',
        life: 0,
        maxLife: 1.85 + Math.random() * 0.65,
        size: heavy ? 36 + Math.random() * 10 : 24 + Math.random() * 9,
        rotation: (Math.random() - 0.5) * 0.3,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
  }
}

export function stepSceneEffects(effects: SceneEffects, dt: number) {
  const safeDt = Math.min(0.05, Math.max(0.001, dt));

  for (const s of effects.strings) {
    s.phase += safeDt * s.frequency;
    s.amplitude *= Math.pow(0.14, safeDt);
    if (s.amplitude < 0.08) s.amplitude = 0;
    s.glow = Math.max(0, s.glow - safeDt * 0.92);
  }

  effects.cameraShake *= Math.pow(0.015, safeDt);
  if (effects.cameraShake < 0.1) effects.cameraShake = 0;

  for (let i = effects.notes.length - 1; i >= 0; i--) {
    const n = effects.notes[i];
    n.life += safeDt;
    n.x += n.vx * safeDt + Math.sin(n.life * 4) * 14 * safeDt;
    n.y += n.vy * safeDt;
    n.vy *= Math.pow(0.82, safeDt);
    if (n.life >= n.maxLife) {
      effects.notes.splice(i, 1);
    }
  }

  for (let i = effects.rings.length - 1; i >= 0; i--) {
    const r = effects.rings[i];
    const speed = r.heavy ? 480 : 250;
    r.radius += speed * safeDt;
    r.alpha = Math.max(0, (1 - r.radius / r.maxRadius) * (r.heavy ? 0.85 : 0.6));
    if (r.radius >= r.maxRadius) {
      effects.rings.splice(i, 1);
    }
  }

  for (const m of effects.motes) {
    m.x += m.speedX * safeDt;
    m.y += m.speedY * safeDt;
    m.phase += safeDt * 1.4;
    if (m.x > STAGE_WIDTH + 20) m.x = -20;
    if (m.y < -20) m.y = STAGE_HEIGHT + 20;
  }
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function easeInOutCubic(t: number) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t: number) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * clamp01(t);
}

function getBlanketHillY(x: number): number {
  if (x <= 910) {
    const u = x / 910;
    return 190 + u * 270 + Math.sin(u * Math.PI * 2.5) * 28;
  }
  const drop = (x - 910) / 140;
  return 460 + drop * drop * 210;
}

function drawWarmMacroBackdrop(ctx: CanvasRenderingContext2D, time: number, act2Reveal: number) {
  const bgGrad = ctx.createRadialGradient(
    STAGE_WIDTH * 0.52,
    STAGE_HEIGHT * 0.34,
    60,
    STAGE_WIDTH * 0.5,
    STAGE_HEIGHT * 0.55,
    STAGE_WIDTH * 0.85
  );
  bgGrad.addColorStop(0, '#3C2314');
  bgGrad.addColorStop(0.45, '#22130B');
  bgGrad.addColorStop(1, '#110906');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.14 * act2Reveal;
  for (let i = 0; i < 9; i++) {
    const y = 70 + i * 82 + Math.sin(time * 0.35 + i) * 6;
    const g = ctx.createLinearGradient(0, y - 24, 0, y + 24);
    g.addColorStop(0, 'rgba(210, 145, 76, 0)');
    g.addColorStop(0.5, 'rgba(210, 145, 76, 0.35)');
    g.addColorStop(1, 'rgba(210, 145, 76, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y - 24, STAGE_WIDTH, 48);
  }
  ctx.restore();

  ctx.save();
  const beamAlpha = 0.08 + Math.sin(time * 0.7) * 0.015;
  for (let i = 0; i < 3; i++) {
    const bx = 220 + i * 320;
    const beamGrad = ctx.createLinearGradient(bx, 0, bx + 260, STAGE_HEIGHT);
    beamGrad.addColorStop(0, `rgba(255, 224, 150, ${beamAlpha * 1.4})`);
    beamGrad.addColorStop(0.65, `rgba(255, 200, 110, ${beamAlpha * 0.5})`);
    beamGrad.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 60, 0);
    ctx.lineTo(bx + 120, 0);
    ctx.lineTo(bx + 420, STAGE_HEIGHT);
    ctx.lineTo(bx + 170, STAGE_HEIGHT);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const bokehs = [
    { x: 180, y: 160, r: 72, a: 0.08 },
    { x: 1060, y: 190, r: 95, a: 0.09 },
    { x: 890, y: 560, r: 110, a: 0.06 },
    { x: 310, y: 590, r: 84, a: 0.07 },
    { x: 640, y: 130, r: 64, a: 0.08 },
  ];
  for (let i = 0; i < bokehs.length; i++) {
    const b = bokehs[i];
    const ox = Math.sin(time * 0.4 + i * 1.7) * 14;
    const oy = Math.cos(time * 0.35 + i * 1.2) * 10;
    const g = ctx.createRadialGradient(b.x + ox, b.y + oy, 2, b.x + ox, b.y + oy, b.r);
    g.addColorStop(0, `rgba(255, 218, 140, ${b.a})`);
    g.addColorStop(1, 'rgba(255, 218, 140, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x + ox, b.y + oy, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBlanketHillScene(ctx: CanvasRenderingContext2D, offsetY: number, time: number) {
  ctx.save();
  ctx.translate(0, offsetY);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
  skyGrad.addColorStop(0, '#FCECD8');
  skyGrad.addColorStop(0.55, '#F4D7BC');
  skyGrad.addColorStop(1, '#3D2415');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, -120, STAGE_WIDTH, STAGE_HEIGHT + 160);

  ctx.fillStyle = '#EED0B4';
  ctx.beginPath();
  ctx.moveTo(-40, 340);
  ctx.quadraticCurveTo(260, 120, 620, 260);
  ctx.quadraticCurveTo(860, 340, 1080, 460);
  ctx.lineTo(1080, 740);
  ctx.lineTo(-40, 740);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-20, getBlanketHillY(0));
  for (let x = 0; x <= 1040; x += 18) {
    ctx.lineTo(x, getBlanketHillY(x));
  }
  ctx.lineTo(1040, 820);
  ctx.lineTo(-20, 820);
  ctx.closePath();

  const blanketGrad = ctx.createLinearGradient(120, 140, 880, 680);
  blanketGrad.addColorStop(0, '#FFF8EE');
  blanketGrad.addColorStop(0.42, '#F7E3CC');
  blanketGrad.addColorStop(0.78, '#DFBE9D');
  blanketGrad.addColorStop(1, '#B38967');
  ctx.fillStyle = blanketGrad;
  ctx.fill();

  ctx.save();
  ctx.clip();

  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = 'rgba(170, 122, 82, 0.16)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    const sx = 60 + i * 165;
    ctx.moveTo(sx, 140 + i * 40);
    ctx.quadraticCurveTo(sx - 60, 420 + i * 22, sx + 45, 760);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(164, 114, 78, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 6]);
  for (let d = -300; d < 1100; d += 76) {
    ctx.beginPath();
    ctx.moveTo(d, 120);
    ctx.lineTo(d + 360, 760);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(d + 360, 120);
    ctx.lineTo(d, 760);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255, 253, 245, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let x = 0; x <= 980; x += 16) {
    const y = getBlanketHillY(x) + 3;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.restore();

  ctx.fillStyle = 'rgba(255, 250, 240, 0.75)';
  for (let i = 0; i < 8; i++) {
    const fx = 140 + i * 110 + Math.sin(time * 2 + i) * 14;
    const fy = getBlanketHillY(fx) - 24 - Math.abs(Math.sin(time * 1.5 + i)) * 28;
    ctx.beginPath();
    ctx.arc(fx, fy, 3 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMacroGuitarString(
  ctx: CanvasRenderingContext2D,
  str: StringWaveState,
  yPos: number,
  alpha: number,
  time: number,
  hoverGlow = 0,
  showPitchLabel = false,
  startX = 0,
  endX = STAGE_WIDTH
) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;

  const totalGlow = Math.min(1, str.glow + hoverGlow * 0.55);
  const segs = 72;
  const spanW = endX - startX;

  const evalY = (x: number) => {
    const u = (x - startX) / spanW;
    const env = Math.sin(u * Math.PI);
    const wave =
      Math.sin(str.phase) * env * str.amplitude +
      Math.sin(str.phase * 2.1 + 0.7) * Math.sin(u * Math.PI * 2) * str.amplitude * 0.25;

    const dist = Math.abs(x - str.sagX) / (STAGE_WIDTH * 0.55);
    const sagPull = str.sag * Math.max(0, 1 - dist * dist) * env;
    return yPos + wave + sagPull;
  };

  if (str.amplitude > 1.8) {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const x = startX + u * spanW;
        const env = Math.sin(u * Math.PI);
        const gy = evalY(x) + dir * str.amplitude * 0.52 * env;
        if (i === 0) ctx.moveTo(x, gy);
        else ctx.lineTo(x, gy);
      }
      ctx.strokeStyle = `rgba(255, 226, 130, ${Math.min(0.45, str.amplitude * 0.02)})`;
      ctx.lineWidth = str.thickness * 0.85;
      ctx.stroke();
    }
  }

  if (totalGlow > 0.03) {
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const x = startX + (i / segs) * spanW;
      const y = evalY(x);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(242, 183, 5, ${totalGlow * 0.42})`;
    ctx.lineWidth = str.thickness + 16 * totalGlow;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Deep wood shadow
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const x = startX + (i / segs) * spanW;
    const y = evalY(x) + 13;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = str.thickness * 1.12;
  ctx.stroke();

  const drawPath = () => {
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const x = startX + (i / segs) * spanW;
      const y = evalY(x);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  };

  drawPath();
  ctx.strokeStyle = str.colorDark;
  ctx.lineWidth = str.thickness;
  ctx.stroke();

  drawPath();
  ctx.strokeStyle = str.colorMid;
  ctx.lineWidth = str.thickness * 0.72;
  ctx.stroke();

  // Wound bronze coil texture on thicker strings
  if (str.thickness >= 11) {
    ctx.save();
    drawPath();
    ctx.strokeStyle = 'rgba(72, 40, 12, 0.32)';
    ctx.lineWidth = str.thickness * 0.85;
    ctx.setLineDash([2, str.thickness > 16 ? 5 : 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Top sunlight specular gleam
  ctx.beginPath();
  for (let i = 0; i <= segs; i++) {
    const x = startX + (i / segs) * spanW;
    const y = evalY(x) - str.thickness * 0.24;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  const shimmer = 0.72 + 0.28 * Math.sin(time * 2.4);
  ctx.strokeStyle = totalGlow > 0.1 ? '#FFFCE8' : str.colorLight;
  ctx.globalAlpha = alpha * (0.72 + totalGlow * 0.28) * shimmer;
  ctx.lineWidth = Math.max(2, str.thickness * 0.22);
  ctx.stroke();

  // Subtle note name on far left in Interactive Pluck Mode
  if (showPitchLabel) {
    ctx.globalAlpha = alpha * (0.45 + totalGlow * 0.55);
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillStyle = totalGlow > 0.15 ? '#FFE588' : '#C8B9A6';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str.noteName, 26, yPos - 16);
  }

  ctx.restore();
}

function drawDustAndNotes(ctx: CanvasRenderingContext2D, effects: SceneEffects) {
  for (const m of effects.motes) {
    const twinkle = 0.55 + 0.45 * Math.sin(m.phase);
    ctx.fillStyle = `rgba(255, 236, 180, ${m.alpha * twinkle})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const r of effects.rings) {
    ctx.save();
    ctx.strokeStyle = r.heavy
      ? `rgba(247, 196, 66, ${r.alpha})`
      : `rgba(255, 235, 165, ${r.alpha})`;
    ctx.lineWidth = r.heavy ? 4.5 : 2.2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const n of effects.notes) {
    const progress = n.life / n.maxLife;
    const alpha =
      progress < 0.15
        ? progress / 0.15
        : Math.max(0, 1 - (progress - 0.15) / 0.85);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(n.x, n.y);
    ctx.rotate(n.rotation + Math.sin(n.life * 5) * 0.12);
    ctx.font = `600 ${Math.round(n.size)}px "Fraunces", serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = n.color;
    ctx.shadowColor = 'rgba(242, 183, 5, 0.65)';
    ctx.shadowBlur = 12;
    ctx.fillText(n.symbol, 0, 0);
    ctx.restore();
  }
}

function drawCinemaVignette(ctx: CanvasRenderingContext2D, strength: number) {
  const vig = ctx.createRadialGradient(
    STAGE_WIDTH * 0.5,
    STAGE_HEIGHT * 0.48,
    STAGE_WIDTH * 0.32,
    STAGE_WIDTH * 0.5,
    STAGE_HEIGHT * 0.5,
    STAGE_WIDTH * 0.68
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, `rgba(7, 5, 4, ${strength})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
}

export interface RenderOptions {
  interactiveMode: boolean;
  hoveredStringIndex: number;
  cursorX: number;
  cursorY: number;
}

// 6 strings layout: indices 0..5 = C5, A4, G4, E4, D4, C3
export function getStringScreenY(stringIndex: number, time: number, interactiveMode: boolean): number {
  if (interactiveMode) {
    return [190, 275, 360, 445, 530, 620][stringIndex] ?? 360;
  }

  // Act 2 (5.2–13.6): ONLY String 2 (G4) sits across center stage
  if (time < 13.6) {
    return [140, 240, 365, 520, 620, 720][stringIndex] ?? 365;
  }

  // Act 3 (13.6–18.6): Strings 2 (G4) and 3 (E4) nicely spaced so front paws rest on 2 & hind paws on 3!
  if (time < 18.6) {
    const p = easeInOutCubic((time - 13.6) / 1.1);
    const starts = [140, 240, 365, 520, 620, 720];
    const targets = [140, 245, 380, 452, 575, 695];
    return lerp(starts[stringIndex], targets[stringIndex], p);
  }

  // Act 4 (18.6–22.0): Huge thick bass String 5 (C3) enters prominently below for the loud roll!
  if (time < 22.0) {
    const p = easeInOutCubic((time - 18.6) / 0.85);
    const starts = [140, 245, 380, 452, 575, 695];
    const targets = [130, 210, 315, 385, 465, 550];
    return lerp(starts[stringIndex], targets[stringIndex], p);
  }

  // Act 5 (22.0–38.0): All 6 giant strings clearly visible in comfortable cat-stride spacing (56px apart)!
  const p = easeInOutCubic((time - 22.0) / 1.05);
  const starts = [130, 210, 315, 385, 465, 550];
  const targets = [275, 332, 389, 446, 503, 565];
  return lerp(starts[stringIndex], targets[stringIndex], p);
}

// Look up the active & upcoming musical pluck cue so the kitten smoothly positions its body
// and extends the EXACT cat limb onto the EXACT string as it plays!
function findMelodyChoreography(time: number) {
  const pluckCues = STORY_AUDIO_CUES.filter(
    (c) => c.type === 'pluck' && c.time >= 22.0 && c.stringIndex !== undefined
  );
  let prev = pluckCues[0];
  let next = pluckCues[0];
  for (let i = 0; i < pluckCues.length; i++) {
    if (pluckCues[i].time <= time) {
      prev = pluckCues[i];
      next = pluckCues[Math.min(pluckCues.length - 1, i + 1)];
    } else {
      next = pluckCues[i];
      break;
    }
  }
  return { prev, next };
}

export function renderAnimationFrame(
  ctx: CanvasRenderingContext2D,
  time: number,
  effects: SceneEffects,
  options: RenderOptions
) {
  ctx.save();

  if (effects.cameraShake > 0.2) {
    const sx = (Math.random() - 0.5) * effects.cameraShake;
    const sy = (Math.random() - 0.5) * effects.cameraShake;
    ctx.translate(sx, sy);
  }

  // ==================== INTERACTIVE ENCORE MODE (6 FIXED-PITCH STRINGS) ====================
  if (options.interactiveMode) {
    drawWarmMacroBackdrop(ctx, time, 1);

    const stringYs = [0, 1, 2, 3, 4, 5].map((i) => getStringScreenY(i, time, true));
    const sincePluck = time - effects.lastPluckTime;
    const isBatting = sincePluck >= 0 && sincePluck < 0.42;
    const batCurve = isBatting ? Math.sin((sincePluck / 0.42) * Math.PI) : 0;

    const activeStrIdx = effects.lastPluckString;
    const targetStrY = stringYs[activeStrIdx] ?? stringYs[2];
    const kittenX = lerp(610, Math.max(360, Math.min(920, effects.lastPluckX - 24)), isBatting ? 0.55 : 0.2);
    const kittenY = isBatting
      ? lerp(targetStrY - 62, 345, easeInOutCubic(sincePluck / 0.42))
      : 345;

    for (let i = 0; i < 6; i++) {
      effects.strings[i].sag = i === activeStrIdx && isBatting ? 10 * batCurve : 0;
      effects.strings[i].sagX = effects.lastPluckX;
      drawMacroGuitarString(
        ctx,
        effects.strings[i],
        stringYs[i],
        1,
        time,
        options.hoveredStringIndex === i ? 1 : 0,
        true
      );
    }

    const lookX = clamp01(options.cursorX / STAGE_WIDTH) * 2 - 1;
    const lookY = clamp01(options.cursorY / STAGE_HEIGHT) * 2 - 1;
    const facing: 1 | -1 = effects.lastPluckX >= kittenX ? 1 : -1;

    // Build exact IK foot targets so the active cat paw physically touches the plucked string!
    const standFrontStr = Math.max(0, Math.min(4, Math.round((kittenY + 58 - 190) / 85)));
    const standBackStr = Math.min(5, standFrontStr + 1);
    const strikeX = Math.max(kittenX - 75, Math.min(kittenX + 75, effects.lastPluckX));
    const strikeY = targetStrY + batCurve * 12;

    const footTargets: KittenFootTargets = {
      fl: { x: kittenX + facing * 22, y: stringYs[standFrontStr] },
      fr: { x: kittenX + facing * 38, y: stringYs[standFrontStr] },
      bl: { x: kittenX - facing * 42, y: stringYs[standBackStr] },
      br: { x: kittenX - facing * 24, y: stringYs[standBackStr] },
    };

    if (isBatting) {
      if (effects.lastLimb === 'fl') footTargets.fl = { x: strikeX, y: strikeY };
      else if (effects.lastLimb === 'fr') footTargets.fr = { x: strikeX, y: strikeY };
      else if (effects.lastLimb === 'bl') footTargets.bl = { x: strikeX, y: strikeY };
      else if (effects.lastLimb === 'br') footTargets.br = { x: strikeX, y: strikeY };
    }

    const kittenState: KittenRenderState = {
      x: kittenX,
      y: kittenY,
      scale: 1.24,
      facing,
      rotation: isBatting ? facing * batCurve * 0.06 : Math.sin(time * 1.8) * 0.02,
      squashX: 1,
      squashY: 1,
      pose: isBatting ? 'quadruped' : 'proud',
      expression: isBatting ? 'singing' : 'proud',
      time,
      lookX,
      lookY,
      headTilt: lookX * 0.14,
      earPerk: isBatting ? 0.92 : 0.65,
      tailWag: time * 1.2,
      puffiness: 1.04,
      spineArch: isBatting ? 0.12 : 0,
      climbProgress: 0,
      bodyBounce: Math.sin(time * 3.1) * 2,
      blink: Math.sin(time * 0.9) > 0.97 ? 1 : 0,
      footTargets,
      activeLimb: isBatting && effects.lastLimb !== 'body' ? effects.lastLimb : null,
      symbol: isBatting ? 'sparkle' : null,
      symbolAlpha: isBatting ? 1 - sincePluck / 0.42 : 0,
    };

    drawFluffyKitten(ctx, kittenState);
    drawDustAndNotes(ctx, effects);
    drawCinemaVignette(ctx, 0.34);
    ctx.restore();
    return;
  }

  // ==================== STORY FILM RENDERING (0.0s to 43.5s) ====================
  const stringYs = [0, 1, 2, 3, 4, 5].map((i) => getStringScreenY(i, time, false));

  // Camera transform:
  // 1) 33.2s -> 35.8s: Proud close-up push-in (zoom 1.0 -> 1.32)
  // 2) 36.2s -> 41.8s: Seamless logarithmic zoom-out (zoom 1.32 -> 0.245) revealing the full
  //    acoustic guitar, tumbled quilted blanket, cozy sofa, and sunlit living room!
  const revealBlend = clamp01((time - 36.0) / 1.4);
  const zoomOutProgress = easeInOutCubic((time - 36.2) / 5.4);

  let camZoom = 1.0;
  let camX = STAGE_WIDTH * 0.5;
  let camY = STAGE_HEIGHT * 0.5;

  if (time > 33.2 && time <= 36.2) {
    const pushT = easeInOutCubic((time - 33.2) / 2.6);
    camZoom = lerp(1.0, 1.32, pushT);
    camX = 640;
    camY = lerp(360, 392, pushT);
  } else if (time > 36.2) {
    // Logarithmic zoom for authentic silky-smooth cinema dolly pullback
    camZoom = Math.exp(lerp(Math.log(1.32), Math.log(0.245), zoomOutProgress));
    camX = lerp(640, 290, zoomOutProgress);
    camY = lerp(392, -170, zoomOutProgress);
  }

  // Draw world inside camera transform
  ctx.save();
  if (camZoom !== 1.0 || camX !== STAGE_WIDTH * 0.5 || camY !== STAGE_HEIGHT * 0.5) {
    ctx.translate(STAGE_WIDTH * 0.5, STAGE_HEIGHT * 0.5);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-camX, -camY);
  }

  const macroReveal = clamp01((time - 4.2) / 1.0);
  if (revealBlend < 0.99) {
    drawWarmMacroBackdrop(ctx, time, macroReveal);
  }

  // Paint full sunlit living room, sofa, quilted blanket, and spruce acoustic guitar right behind the 6 strings!
  if (revealBlend > 0.005) {
    drawRoomAndGuitarWorld(ctx, stringYs, easeInOutCubic(revealBlend), time);
  }

  if (time < 5.5) {
    const dropSlide = time < 4.3 ? 0 : easeInOutCubic((time - 4.3) / 1.05) * -820;
    drawBlanketHillScene(ctx, dropSlide, time);
  }

  // Progressive macro string visibility matching the story strictly:
  // Act 2 (5.2–13.6s): ONLY String 2 (G4) visible!
  // Act 3 (13.6–18.6s): Strings 2 (G4) & 3 (E4) visible!
  // Act 4 (18.6–22.0s): Thick Bass String 5 (C3) revealed when kitten slips & rolls!
  // Act 5–6 (22.0–43.5s): All 6 parallel strings (C5, A4, G4, E4, D4, C3) visible!
  const stringAlphas = [
    clamp01((time - 21.8) / 0.9), // 0: C5
    clamp01((time - 21.8) / 0.9), // 1: A4
    clamp01((time - 4.55) / 0.6), // 2: G4 (Act 2 single hero string!)
    clamp01((time - 13.6) / 0.9), // 3: E4 (Act 3 second string!)
    clamp01((time - 21.8) / 0.9), // 4: D4
    clamp01((time - 18.6) / 0.7), // 5: C3 (Act 4 loud thick bass string!)
  ];

  for (const s of effects.strings) {
    s.sag = 0;
    s.sagX = 640;
  }

  const blink = Math.sin(time * 1.15 + 0.6) > 0.975 ? 1 : 0;
  let kitten: KittenRenderState = {
    x: 640,
    y: 360,
    scale: 1.14,
    facing: 1,
    rotation: 0,
    squashX: 1,
    squashY: 1,
    pose: 'quadruped',
    expression: 'playful',
    time,
    lookX: 0,
    lookY: 0,
    headTilt: 0,
    earPerk: 0.45,
    tailWag: 0,
    puffiness: 1.0,
    spineArch: 0,
    climbProgress: 0,
    bodyBounce: 0,
    blink,
    symbol: null,
    symbolAlpha: 0,
  };

  let drawString2InFrontOfBody = false;

  if (time < 5.2) {
    // ===== ACT 1: TUMBLING DOWN THE SOFT BLANKET HILL =====
    if (time < 0.95) {
      const p = time / 0.95;
      const kx = lerp(115, 185, easeInOutCubic(p));
      const ky = getBlanketHillY(kx) - 52;
      const stride = Math.sin(p * Math.PI * 3.5);
      kitten = {
        ...kitten,
        x: kx,
        y: ky,
        scale: 1.02,
        facing: 1,
        rotation: 0.22 + p * 0.22,
        pose: 'quadruped',
        expression: p > 0.72 ? 'surprised' : 'playful',
        lookX: 0.6,
        lookY: 0.35,
        earPerk: 0.75,
        footTargets: {
          fl: { x: kx + 18 + stride * 12, y: getBlanketHillY(kx + 18) },
          fr: { x: kx + 34 - stride * 12, y: getBlanketHillY(kx + 34) },
          bl: { x: kx - 34 - stride * 10, y: getBlanketHillY(kx - 34) },
          br: { x: kx - 18 + stride * 10, y: getBlanketHillY(kx - 18) },
        },
      };
    } else if (time < 4.3) {
      const p = (time - 0.95) / 3.35;
      const kx = lerp(185, 925, Math.pow(p, 1.08));
      const bounce = Math.abs(Math.sin(p * Math.PI * 5.2)) * 22;
      const ky = getBlanketHillY(kx) - 38 - bounce;
      const squash = 1 + Math.sin(p * Math.PI * 10.4) * 0.08;
      kitten = {
        ...kitten,
        x: kx,
        y: ky,
        scale: 1.05,
        rotation: p * Math.PI * 8.5,
        squashX: squash,
        squashY: 2 - squash,
        pose: 'tumble',
        expression: p > 0.75 ? 'surprised' : 'playful',
        earPerk: -0.2,
      };
    } else {
      const p = (time - 4.3) / 0.9;
      const kx = lerp(925, 640, easeInOutCubic(p));
      const ky = lerp(190, stringYs[2] + 34, p * p);
      kitten = {
        ...kitten,
        x: kx,
        y: ky,
        scale: lerp(1.05, 1.2, p),
        rotation: lerp(Math.PI * 0.5, 0, easeInOutCubic(p)),
        squashX: 0.92,
        squashY: 1.1,
        pose: 'tumble',
        expression: 'surprised',
        earPerk: 0.9,
        symbol: '!',
        symbolAlpha: clamp01(p * 2) * (1 - clamp01((p - 0.65) * 3)),
      };
    }
  } else if (time < 10.2) {
    // ===== ACT 2: HANGING ON ONE GIANT STRING (STRING 2 = G4 ONLY!) =====
    const t2 = time - 5.2;
    const strY = stringYs[2];
    const impactBounce = Math.exp(-t2 * 2.2) * Math.sin(t2 * 13) * 26;
    const gentleSway = Math.sin(t2 * 2.3) * (t2 < 2.2 ? 0.13 : 0.05);
    effects.strings[2].sag = 24 + impactBounce * 0.65;
    effects.strings[2].sagX = 640;

    const isSurprised = t2 < 2.45;
    const lookAround = isSurprised ? Math.sin(t2 * 4.6) * 0.95 : 0;

    kitten = {
      ...kitten,
      x: 640,
      y: strY + 46 + impactBounce + Math.sin(t2 * 2.3) * 3,
      scale: 1.22,
      rotation: gentleSway,
      pose: 'hanging',
      expression: isSurprised ? 'surprised' : t2 < 3.6 ? 'relieved' : 'delighted',
      lookX: lookAround,
      lookY: isSurprised ? -0.35 : 0.1,
      headTilt: lookAround * 0.18,
      earPerk: isSurprised ? 1.0 : 0.45,
      puffiness: isSurprised ? 1.12 : 1.0,
      symbol: t2 < 1.25 ? '!' : t2 > 3.1 && t2 < 4.5 ? 'heart' : null,
      symbolAlpha:
        t2 < 1.25
          ? clamp01(1 - t2 / 1.25)
          : t2 > 3.1 && t2 < 4.5
          ? Math.sin(((t2 - 3.1) / 1.4) * Math.PI)
          : 0,
    };
    drawString2InFrontOfBody = true;
  } else if (time < 16.2) {
    // ===== ACT 3: CLIMB ON STRING 2, SWING & SOMERSAULT ONTO STRINGS 2 & 3 =====
    const t3 = time - 10.2;
    const str2Y = stringYs[2];
    const str3Y = stringYs[3];

    if (t3 < 2.0) {
      // Pulling up onto String 2!
      const p = easeInOutCubic(t3 / 2.0);
      effects.strings[2].sag = lerp(24, 16, p);
      effects.strings[2].sagX = 640;

      if (p < 0.78) {
        kitten = {
          ...kitten,
          x: 640,
          y: lerp(str2Y + 44, str2Y - 12, p / 0.78),
          scale: 1.22,
          rotation: Math.sin(t3 * 13) * (1 - p) * 0.08,
          pose: 'climbing',
          expression: 'determined',
          climbProgress: p / 0.78,
          earPerk: 0.75,
          lookY: -0.25,
        };
      } else {
        // Steps cleanly up onto all 4 paws along String 2!
        const sp = (p - 0.78) / 0.22;
        const kx = 640;
        const ky = lerp(str2Y - 34, str2Y - 56, sp);
        kitten = {
          ...kitten,
          x: kx,
          y: ky,
          scale: 1.18,
          facing: 1,
          pose: 'quadruped',
          expression: 'delighted',
          earPerk: 0.85,
          footTargets: {
            fl: { x: kx + 20, y: str2Y + 12 },
            fr: { x: kx + 36, y: str2Y + 12 },
            bl: { x: kx - 40, y: str2Y + 12 },
            br: { x: kx - 22, y: str2Y + 12 },
          },
        };
      }
    } else if (t3 < 3.6) {
      // Swinging & crouching along String 2 to build somersault momentum!
      const p = (t3 - 2.0) / 1.6;
      const swing = Math.sin(p * Math.PI * 2.5);
      const crouch = p > 0.75 ? (p - 0.75) / 0.25 : 0;
      const kx = 640 + swing * 26;
      const sagNow = 14 + Math.abs(swing) * 14 + crouch * 12;
      effects.strings[2].sag = sagNow;
      effects.strings[2].sagX = kx;

      kitten = {
        ...kitten,
        x: kx,
        y: str2Y - 54 + sagNow * 0.75 + crouch * 14,
        scale: 1.18,
        facing: 1,
        rotation: swing * 0.14,
        pose: 'quadruped',
        expression: 'playful',
        spineArch: crouch * 0.45,
        lookX: swing * 0.45,
        earPerk: 0.85,
        footTargets: {
          fl: { x: kx + 22, y: str2Y + sagNow * 0.9 },
          fr: { x: kx + 38, y: str2Y + sagNow * 0.9 },
          bl: { x: kx - 40, y: str2Y + sagNow * 0.9 },
          br: { x: kx - 22, y: str2Y + sagNow * 0.9 },
        },
      };
    } else if (t3 < 4.75) {
      // Sleek mid-air feline somersault!
      const p = (t3 - 3.6) / 1.15;
      const arc = Math.sin(p * Math.PI) * 200;
      const targetY = lerp(str2Y - 52, str2Y - 12, p);

      kitten = {
        ...kitten,
        x: lerp(640, 625, p),
        y: targetY - arc,
        scale: 1.16,
        facing: 1,
        rotation: p * Math.PI * 2,
        pose: 'somersault',
        expression: 'delighted',
        earPerk: 0.9,
        symbol: 'sparkle',
        symbolAlpha: Math.sin(p * Math.PI),
      };
    } else {
      // Lands cleanly on TOP OF TWO STRINGS (front paws on String 2 = G4, hind paws on String 3 = E4)!
      const p = (t3 - 4.75) / 1.25;
      const sincePluck = time - effects.lastPluckTime;
      const hop = Math.abs(Math.sin(p * Math.PI * 2.2)) * 18;
      const kx = 625 + Math.sin(p * Math.PI * 2) * 14;
      const ky = (str2Y + str3Y) * 0.5 - 52 - hop * 0.6;

      effects.strings[2].sag = 10;
      effects.strings[3].sag = 12;
      effects.strings[2].sagX = kx + 28;
      effects.strings[3].sagX = kx - 28;

      const liftFL = effects.lastLimb === 'fl' && sincePluck < 0.25 ? 24 * Math.sin((sincePluck / 0.25) * Math.PI) : 0;
      const liftBR = effects.lastLimb === 'br' && sincePluck < 0.25 ? 24 * Math.sin((sincePluck / 0.25) * Math.PI) : 0;

      kitten = {
        ...kitten,
        x: kx,
        y: ky,
        scale: 1.18,
        facing: 1,
        rotation: -0.14 + Math.sin(p * Math.PI * 2.2) * 0.06,
        pose: 'quadruped',
        expression: 'delighted',
        earPerk: 0.95,
        activeLimb: sincePluck < 0.28 && effects.lastLimb !== 'body' ? effects.lastLimb : null,
        footTargets: {
          fl: { x: kx + 22, y: str2Y + 6 - liftFL },
          fr: { x: kx + 40, y: str2Y + 8 },
          bl: { x: kx - 42, y: str3Y + 8 },
          br: { x: kx - 22, y: str3Y + 8 - liftBR },
        },
        symbol: 'sparkle',
        symbolAlpha: clamp01(Math.sin(p * Math.PI)),
      };
    }
  } else if (time < 22.0) {
    // ===== ACT 4: PRANCING DANCE ON 2 STRINGS -> SLIP -> LOUD ROLL ONTO BASS STRING 5 (C3) =====
    const t4 = time - 16.2;
    const str2Y = stringYs[2];
    const str3Y = stringYs[3];
    const str5Y = stringYs[5];

    if (t4 < 2.4) {
      // Cute real-cat prancing dance across Strings 2 (front paws) and 3 (hind paws)!
      const sincePluck = time - effects.lastPluckTime;
      const tapCurve = sincePluck >= 0 && sincePluck < 0.28 ? Math.sin((sincePluck / 0.28) * Math.PI) : 0;
      const sway = Math.sin(t4 * 7.0);
      const kx = 625 + sway * 26;
      const ky = (str2Y + str3Y) * 0.5 - 52 - Math.abs(sway) * 8;

      effects.strings[2].sag = 9;
      effects.strings[3].sag = 11;
      effects.strings[2].sagX = kx + 30;
      effects.strings[3].sagX = kx - 30;

      const footTargets: KittenFootTargets = {
        fl: { x: kx + 20, y: str2Y + 6 - (effects.lastLimb === 'fl' ? tapCurve * 20 : 0) },
        fr: { x: kx + 38, y: str2Y + 6 - (effects.lastLimb === 'fr' ? tapCurve * 20 : 0) },
        bl: { x: kx - 42, y: str3Y + 8 - (effects.lastLimb === 'bl' ? tapCurve * 20 : 0) },
        br: { x: kx - 22, y: str3Y + 8 - (effects.lastLimb === 'br' ? tapCurve * 20 : 0) },
      };

      kitten = {
        ...kitten,
        x: kx,
        y: ky,
        scale: 1.18,
        facing: 1,
        rotation: -0.12 + sway * 0.1,
        pose: 'quadruped',
        expression: 'singing',
        headTilt: -sway * 0.14,
        earPerk: 0.88,
        tailWag: t4 * 4,
        footTargets,
        activeLimb: tapCurve > 0.1 && effects.lastLimb !== 'body' ? effects.lastLimb : null,
      };
    } else if (t4 < 3.35) {
      // Clumsy slip off String 3 & tumble down onto giant Bass String 5 (C3)!
      const p = (t4 - 2.4) / 0.95;
      const kx = lerp(635, 675, p);
      const ky = lerp((str2Y + str3Y) * 0.5 - 40, str5Y - 26, p * p);

      kitten = {
        ...kitten,
        x: kx,
        y: ky,
        scale: 1.18,
        facing: 1,
        rotation: p * Math.PI * 2.15,
        pose: 'tumble',
        expression: 'panic',
        earPerk: -0.5,
        puffiness: 1.14,
        symbol: '!',
        symbolAlpha: 1,
      };
    } else {
      // BOOOOM! Puffed-up arched startled cat trembling on the loud vibrating Bass String 5 (C3)!
      const p = t4 - 3.35;
      const rumble = Math.exp(-p * 1.45) * Math.sin(p * 32) * 18;
      effects.strings[5].sag = 26 + rumble * 0.6;
      effects.strings[5].sagX = 675;

      const recover = clamp01((p - 1.65) / 0.7);
      kitten = {
        ...kitten,
        x: 675,
        y: lerp(str5Y - 36, str5Y - 56, recover) + rumble * 0.65,
        scale: 1.2,
        facing: 1,
        rotation: rumble * 0.012,
        pose: p < 1.7 ? 'sprawled' : 'quadruped',
        expression: p < 1.5 ? 'dizzy' : 'curious',
        puffiness: lerp(1.26, 1.04, recover),
        spineArch: lerp(0.8, 0.1, recover),
        earPerk: p < 1.5 ? -0.45 : 0.7,
        headTilt: p >= 1.5 ? 0.16 : 0,
        footTargets: {
          fl: { x: 698, y: str5Y + 12 },
          fr: { x: 716, y: str5Y + 12 },
          bl: { x: 632, y: str5Y + 12 },
          br: { x: 650, y: str5Y + 12 },
        },
      };
    }
  } else {
    // ===== ACT 5: WALKING & PLUCKING EACH EXACT STRING WITH REAL CAT LEGS -> PROUD FINALE =====
    const t5 = time - 22.0;

    if (t5 < 11.35) {
      const { prev, next } = findMelodyChoreography(time);
      const span = Math.max(0.18, next.time - prev.time);
      const blend = easeInOutCubic((time - prev.time) / span);

      const prevIdx = prev.stringIndex ?? 4;
      const nextIdx = next.stringIndex ?? prevIdx;
      const activeIdx = time - prev.time < 0.24 ? prevIdx : nextIdx;
      const activeLimb: CatLimb = time - prev.time < 0.24 ? prev.limb ?? 'fr' : next.limb ?? 'fr';

      // Position kitten torso naturally straddling the strings right beside the target string
      const prevY = stringYs[prevIdx];
      const nextY = stringYs[nextIdx];
      const focusStringY = lerp(prevY, nextY, blend * 0.75);

      const isDiscovering = t5 < 3.55;
      const melodyT = Math.max(0, t5 - 3.55);

      // Gentle graceful cat walk horizontally across the giant fretboard while keeping paws aligned to strings
      const kx = isDiscovering
        ? lerp(670, 610, clamp01(t5 / 3.4))
        : 620 + Math.sin(melodyT * 1.45) * 95;
      // Keep body elevated cleanly above the focus string so legs visibly reach DOWN and across onto specific strings!
      const ky = Math.max(210, Math.min(485, focusStringY - 56));

      // Compute which supporting strings the non-active paws naturally stand on
      const nearestStrIdx = Math.max(
        0,
        Math.min(5, Math.round((focusStringY - stringYs[0]) / (stringYs[1] - stringYs[0])))
      );
      const frontSupportIdx = Math.max(0, Math.min(4, nearestStrIdx));
      const backSupportIdx = Math.min(5, frontSupportIdx + 1);

      // Strike animation: active paw lifts briefly right before/after and presses cleanly onto the exact target string!
      const sincePrev = time - prev.time;
      const untilNext = next.time - time;
      const isStrikingPrev = sincePrev >= 0 && sincePrev < 0.24;
      const isPreparingNext = untilNext > 0 && untilNext < 0.16;

      let strikeIdx = activeIdx;
      let strikeLimb = activeLimb;
      let strikePush = 0; // + downward pluck deflection, - lifted paw anticipation

      if (isStrikingPrev) {
        strikeIdx = prevIdx;
        strikeLimb = prev.limb ?? 'fr';
        // Press down onto string on impact, then crisp feline pluck lift!
        const p = sincePrev / 0.24;
        strikePush = p < 0.38 ? 11 * Math.sin((p / 0.38) * Math.PI) : -14 * Math.sin(((p - 0.38) / 0.62) * Math.PI);
      } else if (isPreparingNext) {
        strikeIdx = nextIdx;
        strikeLimb = next.limb ?? 'fr';
        strikePush = -16 * (1 - untilNext / 0.16);
      }

      const targetY = stringYs[strikeIdx] + strikePush;
      effects.strings[strikeIdx].sag = isStrikingPrev ? 11 : 6;
      effects.strings[strikeIdx].sagX = kx + (strikeLimb === 'fl' || strikeLimb === 'fr' ? 32 : -26);

      // Build exact 4-leg IK coordinates!
      const footTargets: KittenFootTargets = {
        fl: { x: kx + 20, y: stringYs[frontSupportIdx] + 4 },
        fr: { x: kx + 42, y: stringYs[frontSupportIdx] + 4 },
        bl: { x: kx - 42, y: stringYs[backSupportIdx] + 4 },
        br: { x: kx - 20, y: stringYs[backSupportIdx] + 4 },
      };

      // Route the exact designated leg directly onto the exact sounding string!
      if (strikeLimb === 'fl') {
        footTargets.fl = { x: kx + 28, y: targetY };
      } else if (strikeLimb === 'fr') {
        footTargets.fr = { x: kx + 46, y: targetY };
      } else if (strikeLimb === 'bl') {
        footTargets.bl = { x: kx - 40, y: targetY };
      } else if (strikeLimb === 'br') {
        footTargets.br = { x: kx - 20, y: targetY };
      }

      const groove = isDiscovering ? 0 : Math.sin(melodyT * 5.2);
      const realized = t5 > 1.85;

      kitten = {
        ...kitten,
        x: kx,
        y: ky - (isStrikingPrev ? 4 : 0),
        scale: 1.18,
        facing: 1,
        rotation: isDiscovering ? -0.05 : groove * 0.06,
        pose: 'quadruped',
        expression: isDiscovering
          ? t5 > 2.8
            ? 'aha'
            : realized
            ? 'delighted'
            : 'curious'
          : isStrikingPrev
          ? 'singing'
          : 'delighted',
        lookX: 0.3,
        lookY: 0.55, // Looking down at its own paws plucking the strings!
        headTilt: isDiscovering ? (realized ? -0.1 : 0.2) : groove * 0.12,
        earPerk: realized ? 0.92 : 0.72,
        tailWag: melodyT * 3.2,
        spineArch: isStrikingPrev ? 0.15 : 0.04,
        footTargets,
        activeLimb: strikeLimb !== 'body' ? strikeLimb : null,
        symbol: isDiscovering
          ? t5 < 1.55
            ? '?'
            : realized
            ? 'sparkle'
            : null
          : melodyT > 6.4
          ? 'sparkle'
          : null,
        symbolAlpha: isDiscovering ? 0.9 : melodyT > 6.4 ? 0.85 : 0,
      };
    } else {
      // ===== GRAND FINALE: SITTING PROUDLY -> ZOOM OUT TO ROOM REVEAL (33.35s – 43.5s) =====
      const p = clamp01((t5 - 11.35) / 1.05);
      const settle = easeOutBack(p);
      const proudBreathing = Math.sin(time * 3.1) * 2.0;

      effects.strings[2].sag = 9;
      effects.strings[3].sag = 10;
      effects.strings[2].sagX = 640;
      effects.strings[3].sagX = 640;

      // Warm golden halo softly fades away as daylight living room fills the frame
      const haloStrength = p * (1 - revealBlend * 0.75);
      if (haloStrength > 0.01) {
        const haloGrad = ctx.createRadialGradient(640, 380, 20, 640, 380, 240);
        haloGrad.addColorStop(0, `rgba(255, 224, 130, ${0.26 * haloStrength})`);
        haloGrad.addColorStop(0.6, `rgba(242, 183, 5, ${0.1 * haloStrength})`);
        haloGrad.addColorStop(1, 'rgba(242, 183, 5, 0)');
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(640, 380, 240, 0, Math.PI * 2);
        ctx.fill();
      }

      kitten = {
        ...kitten,
        x: 640,
        y: lerp(stringYs[2] - 24, stringYs[3] - 44, settle),
        scale: lerp(1.22, 1.48, p),
        facing: 1,
        rotation: 0,
        squashX: 1 + proudBreathing * 0.007,
        squashY: 1 - proudBreathing * 0.007,
        pose: 'proud',
        expression: 'proud',
        lookX: 0,
        lookY: -0.28, // Looking right UP into the camera lens!
        headTilt: Math.sin(time * 1.4) * 0.05,
        earPerk: 0.94,
        puffiness: 1.06,
        bodyBounce: proudBreathing * 0.4,
        symbol: t5 > 12.2 ? 'heart' : 'sparkle',
        symbolAlpha:
          clamp01((t5 - 11.6) / 0.8) *
          (1 - clamp01((time - 38.2) / 1.4)) *
          (0.75 + 0.25 * Math.sin(time * 4)),
      };
    }
  }

  // During the room reveal, stretch the 6 bronze strings cleanly from the guitar's ivory nut (-1375)
  // all the way across the fretboard & soundhole to the ivory bridge saddle (1262)!
  const strStartX = revealBlend > 0.01 ? -1375 : 0;
  const strEndX = revealBlend > 0.01 ? 1262 : STAGE_WIDTH;

  // Draw strings behind the kitten
  for (let i = 0; i < 6; i++) {
    if (drawString2InFrontOfBody && i === 2) continue;
    drawMacroGuitarString(
      ctx,
      effects.strings[i],
      stringYs[i],
      stringAlphas[i],
      time,
      0,
      false,
      strStartX,
      strEndX
    );
  }

  // Draw our realistic fluffy articulated kitten!
  drawFluffyKitten(ctx, kitten);

  // In Act 2 (hanging), render String 2 cleanly behind hooked white paw tips so claws clearly grip around the string!
  if (drawString2InFrontOfBody) {
    drawMacroGuitarString(ctx, effects.strings[2], stringYs[2], stringAlphas[2], time);

    ctx.save();
    ctx.translate(kitten.x, kitten.y + kitten.bodyBounce);
    ctx.rotate(kitten.rotation);
    ctx.scale(kitten.scale * kitten.squashX, kitten.scale * kitten.squashY);
    for (const px of [-18, 18]) {
      ctx.fillStyle = '#FFFDF9';
      ctx.beginPath();
      ctx.ellipse(px, -36, 9.5, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 68, 34, 0.34)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawDustAndNotes(ctx, effects);

  ctx.restore(); // End world-space camera transform so vignette & fades stay locked cleanly to full 1280x720 frame!

  drawCinemaVignette(ctx, lerp(0.36, 0.22, revealBlend));

  if (time < 0.55) {
    const a = 1 - clamp01(time / 0.55);
    ctx.fillStyle = `rgba(11, 10, 9, ${a})`;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else if (time > FILM_DURATION - 1.35) {
    const a = easeInOutCubic((time - (FILM_DURATION - 1.35)) / 1.35);
    ctx.fillStyle = `rgba(11, 10, 9, ${a * 0.92})`;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }

  ctx.restore();
}
