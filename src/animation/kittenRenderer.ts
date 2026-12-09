// Realistic Yet Adorable Articulated Quadruped Fluffy Kitten Renderer
// Features genuine feline anatomy: curved spine/ribcage/haunches, 4 two-joint IK legs
// (front shoulders/elbows/wrists & hind thighs/hocks/paws) that reach exact string coordinates,
// mackerel ginger tabby fur tufts, white socks, pink toe beans, and expressive cat head.

export type KittenExpression =
  | 'playful'
  | 'surprised'
  | 'relieved'
  | 'determined'
  | 'delighted'
  | 'panic'
  | 'dizzy'
  | 'curious'
  | 'aha'
  | 'singing'
  | 'proud';

export type KittenPose =
  | 'quadruped'  // Realistic walking / balancing / dancing / playing across strings
  | 'tumble'     // Curled cat somersault ball with real tucked legs & paws
  | 'hanging'    // Front arms stretched straight up over one string, elongated body & hind legs dangling
  | 'climbing'   // Pulling chest up over the string with bent elbows & scrambling hind legs
  | 'somersault' // Sleek mid-air tucked feline flip
  | 'sprawled'   // Startled puffed-up arched/sprawled cat after loud bass tumble
  | 'proud';     // Classic front-facing sitting cat with folded haunches, neat front legs, curled tail

export interface Point2D {
  x: number;
  y: number;
}

export interface KittenFootTargets {
  // Coordinates in WORLD canvas pixels (when provided in quadruped pose, legs use real 2-bone IK to hit exact strings!)
  fl?: Point2D;
  fr?: Point2D;
  bl?: Point2D;
  br?: Point2D;
}

export interface KittenRenderState {
  x: number;
  y: number;
  scale: number;
  facing: 1 | -1; // 1 = facing right, -1 = facing left
  rotation: number; // radians
  squashX: number;
  squashY: number;
  pose: KittenPose;
  expression: KittenExpression;
  time: number;
  lookX: number; // -1..1
  lookY: number; // -1..1
  headTilt: number; // radians
  earPerk: number; // -1 (flattened) to 1 (perked)
  tailWag: number;
  puffiness: number; // 1 normal, 1.32 startled bottle-brush puff
  spineArch: number; // -1 hollow/stretched, 0 natural, 1 arched cat back
  climbProgress: number; // 0..1
  bodyBounce: number;
  blink: number; // 0 open, 1 closed
  footTargets?: KittenFootTargets;
  activeLimb?: 'fl' | 'fr' | 'bl' | 'br' | null;
  symbol?: '!' | '?' | 'sparkle' | 'heart' | null;
  symbolAlpha?: number;
}

// Analytical 2-bone Inverse Kinematics solver for realistic feline limbs
function solveTwoBoneIK(
  root: Point2D,
  target: Point2D,
  len1: number,
  len2: number,
  bendSign: 1 | -1
): { mid: Point2D; end: Point2D } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = (len1 + len2) * 0.992;
  const minReach = Math.abs(len1 - len2) + 2;
  const dist = Math.max(minReach, Math.min(maxReach, rawDist));

  const baseAngle = Math.atan2(dy, dx);
  const cosA = (len1 * len1 + dist * dist - len2 * len2) / (2 * len1 * dist);
  const clampedCos = Math.max(-1, Math.min(1, cosA));
  const angleA = Math.acos(clampedCos);

  const jointAngle = baseAngle + bendSign * angleA;
  const mid: Point2D = {
    x: root.x + Math.cos(jointAngle) * len1,
    y: root.y + Math.sin(jointAngle) * len1,
  };
  const end: Point2D = {
    x: root.x + Math.cos(baseAngle) * dist,
    y: root.y + Math.sin(baseAngle) * dist,
  };
  return { mid, end };
}

function drawFluffyOval(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tufts: number,
  tuftDepth: number,
  phase = 0
) {
  ctx.beginPath();
  const steps = tufts * 2;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const wobble = Math.sin(a * 3 + phase) * 0.03;
    const rMul = isOuter ? 1 + tuftDepth + wobble : 1 - tuftDepth * 0.35;
    const px = cx + Math.cos(a) * rx * rMul;
    const py = cy + Math.sin(a) * ry * rMul;

    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      const prevA = ((i - 1) / steps) * Math.PI * 2;
      const midA = (prevA + a) * 0.5;
      const ctrlMul = isOuter ? 1 + tuftDepth * 0.5 : 1 + tuftDepth * 0.65;
      const cpx = cx + Math.cos(midA) * rx * ctrlMul;
      const cpy = cy + Math.sin(midA) * ry * ctrlMul;
      ctx.quadraticCurveTo(cpx, cpy, px, py);
    }
  }
  ctx.closePath();
}

function drawPawPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  showBeans: boolean,
  isBackLayer: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Cute white-socked feline paw
  const grad = ctx.createRadialGradient(-radius * 0.2, -radius * 0.25, 1, 0, 0, radius * 1.15);
  if (isBackLayer) {
    grad.addColorStop(0, '#EFE4D6');
    grad.addColorStop(0.75, '#D8C2AA');
    grad.addColorStop(1, '#B3906E');
  } else {
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.72, '#FBF1E4');
    grad.addColorStop(1, '#DEC1A0');
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.18, radius * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(120, 68, 34, 0.34)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  if (showBeans) {
    ctx.fillStyle = '#F298A3';
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.14, radius * 0.34, radius * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const [bx, by] of [
      [-radius * 0.36, -radius * 0.2],
      [0, -radius * 0.3],
      [radius * 0.36, -radius * 0.2],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Subtle feline toe divisions
    ctx.strokeStyle = 'rgba(120, 68, 34, 0.28)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(radius * 0.22, -radius * 0.1);
    ctx.lineTo(radius * 0.65, radius * 0.25);
    ctx.moveTo(radius * 0.38, -radius * 0.35);
    ctx.lineTo(radius * 0.85, -radius * 0.02);
    ctx.stroke();
  }

  ctx.restore();
}

// Draws a realistic articulated 2-segment feline leg (upper thigh/arm + forearm/shin + white-socked paw)
function drawArticulatedLeg(
  ctx: CanvasRenderingContext2D,
  root: Point2D,
  mid: Point2D,
  end: Point2D,
  isHind: boolean,
  isBackLayer: boolean,
  puff: number,
  showBeans = false
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const furOuter = isBackLayer ? '#BE793E' : '#DD9352';
  const furInner = isBackLayer ? '#D6995F' : '#F6C68E';
  const sockColor = isBackLayer ? '#E7D8C7' : '#FFF8EF';

  // Upper leg (muscular feline thigh for hind leg, tapered shoulder/arm for front leg)
  const upperWidth = (isHind ? 19 : 13.5) * Math.min(1.18, puff);
  const lowerWidth = (isHind ? 11.5 : 10.5) * Math.min(1.15, puff);

  // Soft outline shadow
  ctx.strokeStyle = 'rgba(98, 52, 22, 0.32)';
  ctx.lineWidth = upperWidth + 2.4;
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.lineTo(mid.x, mid.y);
  ctx.stroke();

  // Main upper fur
  ctx.strokeStyle = furOuter;
  ctx.lineWidth = upperWidth;
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.lineTo(mid.x, mid.y);
  ctx.stroke();

  // Lit upper fur highlight
  ctx.strokeStyle = furInner;
  ctx.lineWidth = upperWidth * 0.62;
  ctx.beginPath();
  ctx.moveTo(root.x - 1, root.y - 1);
  ctx.lineTo(mid.x - 1, mid.y - 1);
  ctx.stroke();

  // Lower leg (shin/forearm) outline
  ctx.strokeStyle = 'rgba(98, 52, 22, 0.3)';
  ctx.lineWidth = lowerWidth + 2.2;
  ctx.beginPath();
  ctx.moveTo(mid.x, mid.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  // Lower leg upper half (ginger)
  ctx.strokeStyle = furInner;
  ctx.lineWidth = lowerWidth;
  ctx.beginPath();
  ctx.moveTo(mid.x, mid.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  // Cute white kitten sock on bottom 45% of lower leg!
  const sockStartX = mid.x + (end.x - mid.x) * 0.52;
  const sockStartY = mid.y + (end.y - mid.y) * 0.52;
  ctx.strokeStyle = sockColor;
  ctx.lineWidth = lowerWidth * 0.94;
  ctx.beginPath();
  ctx.moveTo(sockStartX, sockStartY);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();

  // Paw at foot target
  const pawAngle = Math.atan2(end.y - mid.y, end.x - mid.x) - Math.PI * 0.5;
  drawPawPad(ctx, end.x, end.y, 7.6, pawAngle * 0.25, showBeans, isBackLayer);

  ctx.restore();
}

function drawTabbyTail(
  ctx: CanvasRenderingContext2D,
  baseX: number,
  baseY: number,
  time: number,
  wagPhase: number,
  puffiness: number,
  mode: 'curved-up' | 'hanging' | 'curled-front' | 'bristled'
) {
  ctx.save();
  ctx.translate(baseX, baseY);

  const sway = Math.sin(time * 3.8 + wagPhase) * (mode === 'curled-front' ? 0.06 : 0.2);
  ctx.rotate(sway);

  const thickness = (mode === 'bristled' ? 17 : 11.5) * puffiness;
  ctx.lineCap = 'round';

  const drawCurve = () => {
    ctx.beginPath();
    if (mode === 'curled-front') {
      // Neatly curled forward around front paws in proud sitting pose
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(36, 12, 48, 36, 16, 40);
    } else if (mode === 'hanging') {
      // Gently curved trailing below while hanging on one string
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(18, 22, 26 + Math.sin(time * 4) * 8, 52, 8 + Math.sin(time * 4) * 10, 74);
    } else if (mode === 'bristled') {
      // Bottle-brush surprised tail straight up!
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-18, -28, -8, -68, -24, -84);
    } else {
      // Expressive graceful S-curve cat tail held cheerfully high
      const tipWave = Math.sin(time * 4.5 + wagPhase) * 10;
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-26, -6, -44, -44, -22 + tipWave, -74);
    }
  };

  // Shadow outline
  drawCurve();
  ctx.strokeStyle = 'rgba(110, 58, 24, 0.28)';
  ctx.lineWidth = thickness + 2.5;
  ctx.stroke();

  // Base warm ginger tail
  drawCurve();
  ctx.strokeStyle = '#DD914E';
  ctx.lineWidth = thickness;
  ctx.stroke();

  // Lighter fluffy top sheen
  drawCurve();
  ctx.strokeStyle = '#F7CA92';
  ctx.lineWidth = thickness * 0.62;
  ctx.stroke();

  // Subtle ginger tabby rings along the tail
  drawCurve();
  ctx.strokeStyle = 'rgba(178, 96, 38, 0.42)';
  ctx.lineWidth = thickness * 0.82;
  ctx.setLineDash([5, 11]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Fluffy cream tail tip
  let tx = -22 + Math.sin(time * 4.5 + wagPhase) * 10;
  let ty = -74;
  if (mode === 'curled-front') {
    tx = 16;
    ty = 40;
  } else if (mode === 'hanging') {
    tx = 8 + Math.sin(time * 4) * 10;
    ty = 74;
  } else if (mode === 'bristled') {
    tx = -24;
    ty = -84;
  }
  drawFluffyOval(ctx, tx, ty, 7.5 * puffiness, 7.5 * puffiness, 7, 0.16, time);
  ctx.fillStyle = '#FFF7EC';
  ctx.fill();

  ctx.restore();
}

function drawEar(ctx: CanvasRenderingContext2D, x: number, y: number, side: -1 | 1, perk: number) {
  ctx.save();
  ctx.translate(x, y);
  const baseAngle = side * (0.44 - perk * 0.24);
  ctx.rotate(baseAngle);

  // Realistic pointed-yet-soft fluffy kitten ear
  ctx.beginPath();
  ctx.moveTo(-13, 7);
  ctx.quadraticCurveTo(-15, -18, 0, -30);
  ctx.quadraticCurveTo(15, -18, 13, 7);
  ctx.closePath();

  const earGrad = ctx.createLinearGradient(0, -30, 0, 8);
  earGrad.addColorStop(0, '#D98948');
  earGrad.addColorStop(0.55, '#F3BE85');
  earGrad.addColorStop(1, '#FCE3C5');
  ctx.fillStyle = earGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(120, 68, 34, 0.3)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Inner soft pink ear shell
  ctx.beginPath();
  ctx.moveTo(-7.5, 3);
  ctx.quadraticCurveTo(-7.5, -12, 0, -21);
  ctx.quadraticCurveTo(7.5, -12, 7.5, 3);
  ctx.closePath();
  const innerGrad = ctx.createLinearGradient(0, -21, 0, 4);
  innerGrad.addColorStop(0, '#F19BA4');
  innerGrad.addColorStop(1, '#FACDC2');
  ctx.fillStyle = innerGrad;
  ctx.fill();

  // Tiny wispy ear fluff
  ctx.strokeStyle = '#FFF8EE';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 2);
  ctx.quadraticCurveTo(-1, -5, 4, 1);
  ctx.stroke();

  ctx.restore();
}

function drawKittenFace(ctx: CanvasRenderingContext2D, state: KittenRenderState, frontShiftX: number) {
  const { expression, lookX, lookY, blink, time } = state;

  ctx.save();
  ctx.translate(frontShiftX, 0);

  // Subtle rosy cheeks
  ctx.fillStyle =
    expression === 'proud' || expression === 'delighted' || expression === 'singing'
      ? 'rgba(247, 134, 144, 0.36)'
      : 'rgba(245, 150, 155, 0.2)';
  ctx.beginPath();
  ctx.ellipse(-20, 7, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(20, 7, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Classic ginger tabby "M" forehead markings
  ctx.strokeStyle = 'rgba(182, 102, 42, 0.5)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(0, -19, 0, -15);
  ctx.moveTo(-8, -24);
  ctx.quadraticCurveTo(-6.5, -19, -5, -16);
  ctx.moveTo(8, -24);
  ctx.quadraticCurveTo(6.5, -19, 5, -16);
  ctx.stroke();

  // Eyes
  const eyeY = -3;
  const eyeSpacing = 13.5;

  const drawSingleEye = (side: -1 | 1) => {
    const ex = side * eyeSpacing;
    ctx.save();
    ctx.translate(ex, eyeY);

    if (expression === 'relieved' || (expression === 'delighted' && Math.sin(time * 6.5) > 0.78)) {
      ctx.strokeStyle = '#382115';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 2.5, 7, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expression === 'panic') {
      ctx.strokeStyle = '#382115';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (side === -1) {
        ctx.moveTo(-6, -4);
        ctx.lineTo(4, 0);
        ctx.lineTo(-6, 4);
      } else {
        ctx.moveTo(6, -4);
        ctx.lineTo(-4, 0);
        ctx.lineTo(6, 4);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expression === 'dizzy') {
      ctx.strokeStyle = '#382115';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 3.2; t += 0.25) {
        const r = t * 0.72;
        const px = Math.cos(t + time * 7 * side) * r;
        const py = Math.sin(t + time * 7 * side) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (blink > 0.7) {
      ctx.strokeStyle = '#382115';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6.5, 1);
      ctx.quadraticCurveTo(0, 3.5, 6.5, 1);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const eyeR = expression === 'surprised' || expression === 'aha' || expression === 'proud' ? 8.8 : 7.8;
    const px = lookX * 2.5;
    const py = lookY * 2.2;

    // Warm dark eyeliner rim (almond-round realistic kitten eye)
    ctx.fillStyle = '#26160D';
    ctx.beginPath();
    ctx.ellipse(0, 0, eyeR * 0.98, eyeR * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich sunlit hazel-amber cat iris
    const irisGrad = ctx.createRadialGradient(px, py + 2.5, 1, 0, 1.5, eyeR);
    irisGrad.addColorStop(0, '#6B7A3B');
    irisGrad.addColorStop(0.55, '#B5893C');
    irisGrad.addColorStop(1, '#2B1910');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(px * 0.35, py * 0.35 + 1, eyeR * 0.82, 0, Math.PI * 2);
    ctx.fill();

    // Vertical-oval glossy cat pupil (widens round when excited/cute!)
    const pupilRx = expression === 'surprised' ? eyeR * 0.44 : eyeR * 0.56;
    const pupilRy = expression === 'surprised' ? eyeR * 0.52 : eyeR * 0.68;
    ctx.fillStyle = '#150C08';
    ctx.beginPath();
    ctx.ellipse(px * 0.6, py * 0.6, pupilRx, pupilRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright window catchlights
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-eyeR * 0.28 + px * 0.2, -eyeR * 0.3 + py * 0.2, eyeR * 0.32, eyeR * 0.26, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
    ctx.beginPath();
    ctx.arc(eyeR * 0.24 + px * 0.2, eyeR * 0.28 + py * 0.2, eyeR * 0.14, 0, Math.PI * 2);
    ctx.fill();

    if (expression === 'determined') {
      ctx.strokeStyle = '#6B3D1F';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(side * -7.5, -eyeR - 2.5);
      ctx.lineTo(side * 5, -eyeR + 0.8);
      ctx.stroke();
    }

    ctx.restore();
  };

  drawSingleEye(-1);
  drawSingleEye(1);

  // Cute pink feline nose leather
  ctx.fillStyle = '#EE8894';
  ctx.beginPath();
  ctx.moveTo(-3.6, 4.2);
  ctx.quadraticCurveTo(0, 3.0, 3.6, 4.2);
  ctx.quadraticCurveTo(0, 8.2, -3.6, 4.2);
  ctx.fill();

  // Mouth
  ctx.strokeStyle = '#4B2B1B';
  ctx.lineWidth = 1.85;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (expression === 'surprised' || expression === 'panic') {
    ctx.fillStyle = '#D96D79';
    ctx.beginPath();
    ctx.ellipse(0, 11.2, 3.4, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'singing' || expression === 'delighted' || expression === 'aha') {
    ctx.fillStyle = '#E57A84';
    ctx.beginPath();
    ctx.moveTo(-5, 9.5);
    ctx.quadraticCurveTo(0, 16.5, 5, 9.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, 7.5);
    ctx.lineTo(0, 9.5);
    ctx.moveTo(-6.5, 9.2);
    ctx.quadraticCurveTo(-3, 12, 0, 9.5);
    ctx.quadraticCurveTo(3, 12, 6.5, 9.2);
    ctx.stroke();
  } else {
    const lift = expression === 'proud' ? 1.4 : 0;
    ctx.beginPath();
    ctx.moveTo(0, 7.6);
    ctx.lineTo(0, 9.6);
    ctx.moveTo(-7, 9.2 - lift);
    ctx.quadraticCurveTo(-3.2, 13.4, 0, 9.8);
    ctx.quadraticCurveTo(3.2, 13.4, 7, 9.2 - lift);
    ctx.stroke();
  }

  // Delicate feline whiskers
  ctx.strokeStyle = 'rgba(130, 84, 52, 0.45)';
  ctx.lineWidth = 1.15;
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    ctx.moveTo(side * 18, 5.5);
    ctx.quadraticCurveTo(side * 30, 3.5, side * 38, 1.5);
    ctx.moveTo(side * 19, 8.5);
    ctx.quadraticCurveTo(side * 31, 8.5, side * 39, 9.5);
    ctx.moveTo(side * 17, 11.5);
    ctx.quadraticCurveTo(side * 28, 13.5, side * 35, 16);
    ctx.stroke();
  }

  ctx.restore();
}

function drawHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  state: KittenRenderState,
  frontShiftX: number
) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(state.headTilt);

  const puff = state.puffiness;
  drawEar(ctx, -20 + frontShiftX * 0.25, -20, -1, state.earPerk);
  drawEar(ctx, 20 + frontShiftX * 0.25, -20, 1, state.earPerk);

  // Proportionate fluffy kitten head with soft cheek ruffs
  drawFluffyOval(ctx, 0, 0, 31 * puff, 27 * puff, 14, 0.068 * puff, state.time * 0.35);
  const headGrad = ctx.createRadialGradient(-9, -12, 4, 0, 3, 36 * puff);
  headGrad.addColorStop(0, '#FFF9F0');
  headGrad.addColorStop(0.52, '#FBD3A4');
  headGrad.addColorStop(0.88, '#E49D5D');
  headGrad.addColorStop(1, '#CE7F3F');
  ctx.fillStyle = headGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 244, 210, 0.6)';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Cream muzzle pads
  ctx.fillStyle = 'rgba(255, 252, 246, 0.86)';
  ctx.beginPath();
  ctx.ellipse(frontShiftX, 8.5, 13.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft crown fur wisps
  ctx.fillStyle = '#F7C996';
  ctx.beginPath();
  ctx.moveTo(-5, -26);
  ctx.quadraticCurveTo(-1, -34, 3, -27);
  ctx.quadraticCurveTo(7, -33, 9, -25);
  ctx.fill();

  drawKittenFace(ctx, state, frontShiftX);

  // Emotion symbol (!, ?, sparkle, heart)
  if (state.symbol && state.symbolAlpha && state.symbolAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = state.symbolAlpha;
    const bob = Math.sin(state.time * 8) * 3;
    ctx.translate(34, -46 + bob);
    if (state.symbol === '!' || state.symbol === '?') {
      ctx.font = '700 26px "Fraunces", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF3C4';
      ctx.shadowColor = 'rgba(242, 183, 5, 0.75)';
      ctx.shadowBlur = 10;
      ctx.fillText(state.symbol, 0, 0);
    } else if (state.symbol === 'sparkle') {
      ctx.fillStyle = '#FFE47A';
      ctx.shadowColor = 'rgba(242, 183, 5, 0.8)';
      ctx.shadowBlur = 12;
      const s = 11 + Math.sin(state.time * 10) * 2;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(2, -2, s, 0);
      ctx.quadraticCurveTo(2, 2, 0, s);
      ctx.quadraticCurveTo(-2, 2, -s, 0);
      ctx.quadraticCurveTo(-2, -2, 0, -s);
      ctx.fill();
    } else if (state.symbol === 'heart') {
      ctx.fillStyle = '#F78A98';
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.bezierCurveTo(-11, -2, -11, -13, 0, -5);
      ctx.bezierCurveTo(11, -13, 11, -2, 0, 6);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

// Draws realistic curved quadruped feline torso (shoulders -> spine -> haunches -> soft belly)
function drawFelineTorso(
  ctx: CanvasRenderingContext2D,
  arch: number,
  puff: number,
  time: number
) {
  ctx.save();
  const backLift = -22 - arch * 18;
  const bellyLift = 20 - arch * 8;

  ctx.beginPath();
  // Start at chest front (+36, -6) -> neck top (+26, -22) -> arched spine -> rounded haunch (-44, -8) -> belly -> chest
  ctx.moveTo(36, -4);
  ctx.bezierCurveTo(32, -22, 14, backLift, -10, backLift - 2);
  ctx.bezierCurveTo(-32, backLift, -48, -14, -46, 4);
  ctx.bezierCurveTo(-44, 22, -24, bellyLift + 4, 2, bellyLift);
  ctx.bezierCurveTo(24, bellyLift - 2, 42, 14, 36, -4);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(0, -28, 0, 26);
  bodyGrad.addColorStop(0, '#DF9452');
  bodyGrad.addColorStop(0.42, '#F7C893');
  bodyGrad.addColorStop(0.82, '#FCE5C8');
  bodyGrad.addColorStop(1, '#FFFBF4');
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(116, 64, 30, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Soft fluffy fur chest ruff & belly highlight
  ctx.save();
  ctx.clip();

  // Warm tabby stripes curving over the feline back
  ctx.strokeStyle = 'rgba(186, 102, 40, 0.38)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  for (const sx of [-26, -11, 4, 18]) {
    ctx.beginPath();
    ctx.moveTo(sx, backLift - 8);
    ctx.quadraticCurveTo(sx - 4, -4, sx + 2, 6);
    ctx.stroke();
  }

  // Soft cream chest bib
  drawFluffyOval(ctx, 29, 8, 16 * puff, 15 * puff, 7, 0.12, time);
  ctx.fillStyle = '#FFFBF4';
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

export function drawFluffyKitten(ctx: CanvasRenderingContext2D, state: KittenRenderState) {
  ctx.save();
  const baseX = state.x;
  const baseY = state.y + state.bodyBounce;
  ctx.translate(baseX, baseY);
  ctx.rotate(state.rotation);
  const sx = state.scale * state.squashX * state.facing;
  const sy = state.scale * state.squashY;
  ctx.scale(sx, sy);

  const puff = state.puffiness;

  // Helper to convert a world-space foot target into local cat space!
  const worldToLocal = (pt: Point2D): Point2D => {
    const dx = pt.x - baseX;
    const dy = pt.y - baseY;
    const cosR = Math.cos(-state.rotation);
    const sinR = Math.sin(-state.rotation);
    const rx = dx * cosR - dy * sinR;
    const ry = dx * sinR + dy * cosR;
    return { x: rx / sx, y: ry / sy };
  };

  if (state.pose === 'proud') {
    // ===== CLASSIC PROUD SITTING CAT LOOKING STRAIGHT UP AT THE CAMERA =====
    ctx.scale(state.facing, 1); // Always symmetric front-facing for proud portrait!

    // Graceful fluffy tail curled neatly around front feet
    drawTabbyTail(ctx, 24, 34, state.time, state.tailWag, puff, 'curled-front');

    // Folded realistic feline haunches on left & right behind chest
    for (const side of [-1, 1] as const) {
      drawFluffyOval(ctx, side * 22, 22, 17 * puff, 22 * puff, 8, 0.08, side);
      const hGrad = ctx.createRadialGradient(side * 16, 12, 3, side * 22, 24, 24);
      hGrad.addColorStop(0, '#F7C792');
      hGrad.addColorStop(1, '#D88D4C');
      ctx.fillStyle = hGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(116, 64, 30, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Tucked hind toes peeking beside haunches
      drawPawPad(ctx, side * 26, 40, 8.2, side * 0.12, false, true);
    }

    // Upright feline sitting chest & slender waist
    ctx.beginPath();
    ctx.moveTo(-22, 38);
    ctx.bezierCurveTo(-28, 12, -24, -18, 0, -24);
    ctx.bezierCurveTo(24, -18, 28, 12, 22, 38);
    ctx.quadraticCurveTo(0, 44, -22, 38);
    ctx.closePath();
    const chestGrad = ctx.createRadialGradient(-4, -2, 4, 0, 12, 36);
    chestGrad.addColorStop(0, '#FFFDF9');
    chestGrad.addColorStop(0.55, '#FCE7CC');
    chestGrad.addColorStop(1, '#E39B5A');
    ctx.fillStyle = chestGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 64, 30, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Fluffy white chest bib
    drawFluffyOval(ctx, 0, 6, 16 * puff, 20 * puff, 9, 0.1, state.time * 0.3);
    ctx.fillStyle = '#FFFDF8';
    ctx.fill();

    // Two neat straight front legs planted side by side with white socks!
    drawArticulatedLeg(ctx, { x: -11, y: 2 }, { x: -12, y: 22 }, { x: -10, y: 41 }, false, false, puff);
    drawArticulatedLeg(ctx, { x: 11, y: 2 }, { x: 12, y: 22 }, { x: 10, y: 41 }, false, false, puff);

    // Proud lifted kitten head looking right into the lens!
    drawHead(ctx, 0, -34, state, 0);

    ctx.restore();
    return;
  }

  if (state.pose === 'hanging') {
    // ===== HANGING ON ONE GIANT STRING (REAL FELINE CLIFFHANGER!) =====
    ctx.scale(state.facing, 1);

    // Trailing fluffy tail hanging underneath
    drawTabbyTail(ctx, 8, 52, state.time, state.tailWag, puff, 'hanging');

    // Dangling articulated hind legs with realistic bent feline hocks kicking slightly!
    const kickL = Math.sin(state.time * 8.5) * 7;
    const kickR = Math.sin(state.time * 8.5 + 2.4) * 7;
    const hl = solveTwoBoneIK({ x: -13, y: 40 }, { x: -16 + kickL * 0.4, y: 80 + kickL * 0.5 }, 24, 24, -1);
    const hr = solveTwoBoneIK({ x: 13, y: 40 }, { x: 16 - kickR * 0.4, y: 80 + kickR * 0.5 }, 24, 24, 1);
    drawArticulatedLeg(ctx, { x: -13, y: 40 }, hl.mid, hl.end, true, true, puff, true);
    drawArticulatedLeg(ctx, { x: 13, y: 40 }, hr.mid, hr.end, true, false, puff, true);

    // Elongated soft hanging cat torso
    ctx.beginPath();
    ctx.moveTo(-19, -4);
    ctx.bezierCurveTo(-24, 18, -22, 46, -12, 54);
    ctx.quadraticCurveTo(0, 60, 12, 54);
    ctx.bezierCurveTo(22, 46, 24, 18, 19, -4);
    ctx.closePath();
    const hangGrad = ctx.createLinearGradient(-16, 0, 18, 48);
    hangGrad.addColorStop(0, '#FFF8EE');
    hangGrad.addColorStop(0.5, '#F9CF9D');
    hangGrad.addColorStop(1, '#DD9250');
    ctx.fillStyle = hangGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 64, 30, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Soft cream belly oval
    drawFluffyOval(ctx, 0, 26, 13, 21, 8, 0.1, state.time * 0.5);
    ctx.fillStyle = '#FFFBF4';
    ctx.fill();

    // Stretched front arms reaching straight UP to hook over the giant string at y = -36!
    drawArticulatedLeg(ctx, { x: -15, y: 2 }, { x: -20, y: -18 }, { x: -18, y: -36 }, false, false, puff);
    drawArticulatedLeg(ctx, { x: 15, y: 2 }, { x: 20, y: -18 }, { x: 18, y: -36 }, false, false, puff);

    // Cute surprised kitten head peeking right below the string
    drawHead(ctx, 0, -14, state, 0);

    ctx.restore();
    return;
  }

  if (state.pose === 'climbing') {
    // ===== SCRAMBLING & PULLING UP ONTO THE STRING =====
    ctx.scale(state.facing, 1);
    const p = state.climbProgress;

    drawTabbyTail(ctx, 14, 42 - p * 18, state.time, state.tailWag, puff, 'hanging');

    // Hind legs kicking up to scramble over the string!
    const kick = Math.sin(state.time * 13) * 10;
    const hl = solveTwoBoneIK(
      { x: -16, y: 34 - p * 12 },
      { x: -22, y: 66 - p * 34 + kick * 0.5 },
      23,
      23,
      -1
    );
    const hr = solveTwoBoneIK(
      { x: 16, y: 34 - p * 12 },
      { x: 24, y: 60 - p * 42 - kick * 0.5 },
      23,
      23,
      1
    );
    drawArticulatedLeg(ctx, { x: -16, y: 34 - p * 12 }, hl.mid, hl.end, true, true, puff, true);
    drawArticulatedLeg(ctx, { x: 16, y: 34 - p * 12 }, hr.mid, hr.end, true, false, puff, true);

    // Pulling cat torso
    ctx.beginPath();
    ctx.ellipse(0, 18 - p * 10, 22, 28 - p * 5, 0, 0, Math.PI * 2);
    const cGrad = ctx.createRadialGradient(-6, 8, 4, 0, 18, 30);
    cGrad.addColorStop(0, '#FFF8EE');
    cGrad.addColorStop(0.55, '#F8CB97');
    cGrad.addColorStop(1, '#DC904F');
    ctx.fillStyle = cGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 64, 30, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Front arms bending strongly at elbows to hoist chest up!
    const pawY = -32 + p * 44;
    const fl = solveTwoBoneIK({ x: -16, y: -2 }, { x: -19, y: pawY }, 22, 22, -1);
    const fr = solveTwoBoneIK({ x: 16, y: -2 }, { x: 19, y: pawY }, 22, 22, 1);
    drawArticulatedLeg(ctx, { x: -16, y: -2 }, fl.mid, fl.end, false, false, puff);
    drawArticulatedLeg(ctx, { x: 16, y: -2 }, fr.mid, fr.end, false, false, puff);

    drawHead(ctx, 0, -22 - p * 6, state, 0);

    ctx.restore();
    return;
  }

  if (state.pose === 'tumble' || state.pose === 'somersault') {
    // ===== REALISTIC CURLED ROLLING KITTEN BALL WITH TUCKED CAT LEGS =====
    drawTabbyTail(ctx, -26, 6, state.time * 1.5, state.tailWag, puff, 'curved-up');

    // Curled crescent cat spine
    drawFluffyOval(ctx, -4, 4, 34 * puff, 28 * puff, 13, 0.08, state.time);
    const bGrad = ctx.createRadialGradient(-10, -8, 5, 0, 4, 38);
    bGrad.addColorStop(0, '#FFF8EE');
    bGrad.addColorStop(0.55, '#F8CB97');
    bGrad.addColorStop(1, '#DA8E4C');
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 64, 30, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Four tucked kicking feline limbs with pink toe beans flashing!
    const kick = Math.sin(state.time * 15) * 6;
    const fl = solveTwoBoneIK({ x: 14, y: 4 }, { x: 24, y: 20 + kick }, 16, 15, 1);
    const fr = solveTwoBoneIK({ x: 18, y: 8 }, { x: 30, y: 12 - kick }, 16, 15, 1);
    const bl = solveTwoBoneIK({ x: -18, y: 10 }, { x: -8, y: 28 - kick }, 17, 16, -1);
    const br = solveTwoBoneIK({ x: -12, y: 14 }, { x: 2, y: 30 + kick }, 17, 16, -1);

    drawArticulatedLeg(ctx, { x: -18, y: 10 }, bl.mid, bl.end, true, true, puff, true);
    drawArticulatedLeg(ctx, { x: 14, y: 4 }, fl.mid, fl.end, false, true, puff, true);
    drawArticulatedLeg(ctx, { x: -12, y: 14 }, br.mid, br.end, true, false, puff, true);
    drawArticulatedLeg(ctx, { x: 18, y: 8 }, fr.mid, fr.end, false, false, puff, true);

    drawHead(ctx, 18, -14, state, 3);

    ctx.restore();
    return;
  }

  if (state.pose === 'sprawled') {
    // ===== STARTLED ARCHED/PUFFED FELINE AFTER LOUD BASS ROLL =====
    drawTabbyTail(ctx, -40, -10, state.time, state.tailWag, puff * 1.15, 'bristled');

    // Splayed startled cat legs gripping the vibrating bass string!
    const bl = solveTwoBoneIK({ x: -30, y: 4 }, { x: -46, y: 38 }, 24, 24, -1);
    const fl = solveTwoBoneIK({ x: 20, y: 4 }, { x: 34, y: 38 }, 22, 22, 1);
    const br = solveTwoBoneIK({ x: -24, y: 8 }, { x: -34, y: 40 }, 24, 24, -1);
    const fr = solveTwoBoneIK({ x: 26, y: 8 }, { x: 46, y: 38 }, 22, 22, 1);

    drawArticulatedLeg(ctx, { x: -30, y: 4 }, bl.mid, bl.end, true, true, puff);
    drawArticulatedLeg(ctx, { x: 20, y: 4 }, fl.mid, fl.end, false, true, puff);

    drawFelineTorso(ctx, 0.85, puff * 1.15, state.time);

    drawArticulatedLeg(ctx, { x: -24, y: 8 }, br.mid, br.end, true, false, puff);
    drawArticulatedLeg(ctx, { x: 26, y: 8 }, fr.mid, fr.end, false, false, puff);

    drawHead(ctx, 36, -24, state, 4);

    ctx.restore();
    return;
  }

  // ===== REALISTIC QUADRUPED CAT (WALKING, BALANCING, DANCING & PLAYING STRINGS!) =====
  // Shoulder & hip roots in local cat coordinates (facing right = +X)
  const shoulderBack: Point2D = { x: 18, y: 4 };
  const shoulderFront: Point2D = { x: 25, y: 8 };
  const hipBack: Point2D = { x: -32, y: 4 };
  const hipFront: Point2D = { x: -24, y: 8 };

  // Default natural quadruped stance feet if no explicit IK string targets provided
  const defaultFL: Point2D = { x: 16, y: 50 };
  const defaultFR: Point2D = { x: 30, y: 52 };
  const defaultBL: Point2D = { x: -38, y: 50 };
  const defaultBR: Point2D = { x: -22, y: 52 };

  const targetFL = state.footTargets?.fl ? worldToLocal(state.footTargets.fl) : defaultFL;
  const targetFR = state.footTargets?.fr ? worldToLocal(state.footTargets.fr) : defaultFR;
  const targetBL = state.footTargets?.bl ? worldToLocal(state.footTargets.bl) : defaultBL;
  const targetBR = state.footTargets?.br ? worldToLocal(state.footTargets.br) : defaultBR;

  // Solve realistic feline 2-bone IK!
  // Front legs bend backward at the elbow (bendSign = +1 when facing right & going down),
  // Hind legs bend backward at the hock/ankle (bendSign = -1 -> classic feline thigh-forward, hock-back silhouette!).
  const legLenFrontUpper = 27;
  const legLenFrontLower = 28;
  const legLenHindUpper = 28;
  const legLenHindLower = 29;

  const flIK = solveTwoBoneIK(shoulderBack, targetFL, legLenFrontUpper, legLenFrontLower, 1);
  const frIK = solveTwoBoneIK(shoulderFront, targetFR, legLenFrontUpper, legLenFrontLower, 1);
  const blIK = solveTwoBoneIK(hipBack, targetBL, legLenHindUpper, legLenHindLower, -1);
  const brIK = solveTwoBoneIK(hipFront, targetBR, legLenHindUpper, legLenHindLower, -1);

  // 1. Far-side legs (back layer)
  drawArticulatedLeg(ctx, hipBack, blIK.mid, blIK.end, true, true, puff, state.activeLimb === 'bl');
  drawArticulatedLeg(ctx, shoulderBack, flIK.mid, flIK.end, false, true, puff, state.activeLimb === 'fl');

  // 2. Expressive S-curve tabby tail attached to rump
  drawTabbyTail(ctx, -44, -6, state.time, state.tailWag, puff, 'curved-up');

  // 3. Real quadruped feline torso (curved spine, soft belly, tabby stripes)
  drawFelineTorso(ctx, state.spineArch, puff, state.time);

  // 4. Near-side legs (front layer)
  drawArticulatedLeg(ctx, hipFront, brIK.mid, brIK.end, true, false, puff, state.activeLimb === 'br');
  drawArticulatedLeg(ctx, shoulderFront, frIK.mid, frIK.end, false, false, puff, state.activeLimb === 'fr');

  // 5. Proportionate cute kitten head attached naturally at the shoulders/neck (three-quarter turned slightly toward viewer!)
  drawHead(ctx, 40, -24, state, 5);

  ctx.restore();
}
