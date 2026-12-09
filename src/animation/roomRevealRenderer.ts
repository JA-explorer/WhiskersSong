// Full Living Room, Sofa, Quilted Blanket & Acoustic Guitar Renderer
// Drawn in exact world coordinates around the 6 guitar strings centered at (640, 420)
// so the finale camera zoom-out from macro close-up to wide living-room shot is 100% seamless.

export function drawRoomAndGuitarWorld(
  ctx: CanvasRenderingContext2D,
  stringYs: number[],
  revealAlpha: number,
  time: number
) {
  if (revealAlpha <= 0.005) return;

  ctx.save();
  ctx.globalAlpha = revealAlpha;

  // ==================== 1. WARM SUNLIT LIVING ROOM WALL & FLOOR ====================
  // Cream-sand plaster wall
  const wallGrad = ctx.createLinearGradient(0, -1800, 0, 160);
  wallGrad.addColorStop(0, '#F5EBDC');
  wallGrad.addColorStop(0.65, '#E8D7C1');
  wallGrad.addColorStop(1, '#D3BE9F');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(-2800, -1950, 6200, 2120);

  // Warm baseboard trim along bottom of wall
  ctx.fillStyle = '#C9B193';
  ctx.fillRect(-2800, 80, 6200, 56);
  ctx.fillStyle = '#B09676';
  ctx.fillRect(-2800, 74, 6200, 8);

  // Warm honey-oak hardwood floor
  const floorGrad = ctx.createLinearGradient(0, 130, 0, 1600);
  floorGrad.addColorStop(0, '#A6784B');
  floorGrad.addColorStop(0.5, '#8F6239');
  floorGrad.addColorStop(1, '#6E4725');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(-2800, 130, 6200, 1650);

  // Subtle horizontal oak floorboards
  ctx.strokeStyle = 'rgba(72, 42, 18, 0.24)';
  ctx.lineWidth = 4;
  for (let fy = 220; fy < 1600; fy += 115) {
    ctx.beginPath();
    ctx.moveTo(-2800, fy);
    ctx.lineTo(3400, fy);
    ctx.stroke();
  }

  // ==================== 2. TALL SUNLIT MORNING WINDOW (RIGHT WALL) ====================
  const winX = 1620;
  const winY = -1520;
  const winW = 940;
  const winH = 1280;

  // Morning golden sky outside window
  const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  skyGrad.addColorStop(0, '#FFF8E2');
  skyGrad.addColorStop(0.55, '#FDE5B8');
  skyGrad.addColorStop(1, '#F6CE95');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(winX, winY, winW, winH);

  // Soft distant leafy tree silhouettes outside window
  ctx.fillStyle = 'rgba(186, 178, 128, 0.35)';
  ctx.beginPath();
  ctx.arc(winX + 240, winY + 980, 260, 0, Math.PI * 2);
  ctx.arc(winX + 680, winY + 1050, 310, 0, Math.PI * 2);
  ctx.fill();

  // Warm wooden window frame & mullions
  ctx.strokeStyle = '#B8895C';
  ctx.lineWidth = 34;
  ctx.strokeRect(winX, winY, winW, winH);

  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(winX + winW * 0.5, winY);
  ctx.lineTo(winX + winW * 0.5, winY + winH);
  ctx.moveTo(winX, winY + winH * 0.38);
  ctx.lineTo(winX + winW, winY + winH * 0.38);
  ctx.moveTo(winX, winY + winH * 0.72);
  ctx.lineTo(winX + winW, winY + winH * 0.72);
  ctx.stroke();

  // Soft sheer cream curtain draped gently on window sides
  ctx.fillStyle = 'rgba(255, 250, 240, 0.55)';
  ctx.beginPath();
  ctx.moveTo(winX - 45, winY - 40);
  ctx.lineTo(winX + 180, winY - 40);
  ctx.quadraticCurveTo(winX + 85, winY + 620, winX + 140, winY + winH + 140);
  ctx.lineTo(winX - 55, winY + winH + 140);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(winX + winW + 45, winY - 40);
  ctx.lineTo(winX + winW - 180, winY - 40);
  ctx.quadraticCurveTo(winX + winW - 85, winY + 620, winX + winW - 140, winY + winH + 140);
  ctx.lineTo(winX + winW + 55, winY + winH + 140);
  ctx.closePath();
  ctx.fill();

  // Framed wall art above the sofa
  const drawFrame = (fx: number, fy: number, fw: number, fh: number, motif: 'hills' | 'botanical') => {
    ctx.fillStyle = 'rgba(72, 48, 28, 0.14)';
    ctx.fillRect(fx + 14, fy + 16, fw, fh);

    ctx.fillStyle = '#FBF6EE';
    ctx.fillRect(fx, fy, fw, fh);
    ctx.strokeStyle = '#7E5A3B';
    ctx.lineWidth = 20;
    ctx.strokeRect(fx, fy, fw, fh);

    ctx.save();
    ctx.beginPath();
    ctx.rect(fx + 26, fy + 26, fw - 52, fh - 52);
    ctx.clip();
    if (motif === 'hills') {
      ctx.fillStyle = '#F2DCC0';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#D28B54';
      ctx.beginPath();
      ctx.arc(fx + fw * 0.65, fy + fh * 0.34, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8A9B7D';
      ctx.beginPath();
      ctx.moveTo(fx, fy + fh);
      ctx.quadraticCurveTo(fx + fw * 0.4, fy + fh * 0.45, fx + fw, fy + fh * 0.72);
      ctx.lineTo(fx + fw, fy + fh);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#EDE4D6';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.strokeStyle = '#6D7F62';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(fx + fw * 0.5, fy + fh - 40);
      ctx.quadraticCurveTo(fx + fw * 0.46, fy + fh * 0.5, fx + fw * 0.55, fy + 70);
      ctx.stroke();
      ctx.fillStyle = '#7C906F';
      for (let i = 0; i < 4; i++) {
        const ly = fy + 130 + i * 75;
        ctx.beginPath();
        ctx.ellipse(fx + fw * 0.5 + (i % 2 === 0 ? -42 : 44), ly, 46, 20, i % 2 === 0 ? -0.45 : 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  drawFrame(-880, -1380, 420, 490, 'hills');
  drawFrame(-330, -1380, 420, 490, 'botanical');

  // ==================== 3. COZY WOVEN AREA RUG ON THE FLOOR ====================
  ctx.save();
  const rugX = -1940;
  const rugY = 235;
  const rugW = 4260;
  const rugH = 1040;

  ctx.fillStyle = 'rgba(30, 16, 8, 0.22)';
  ctx.beginPath();
  ctx.roundRect(rugX + 16, rugY + 18, rugW, rugH, 34);
  ctx.fill();

  const rugGrad = ctx.createLinearGradient(rugX, rugY, rugX, rugY + rugH);
  rugGrad.addColorStop(0, '#DFCEB7');
  rugGrad.addColorStop(0.5, '#D2BEA2');
  rugGrad.addColorStop(1, '#BC9E7D');
  ctx.fillStyle = rugGrad;
  ctx.beginPath();
  ctx.roundRect(rugX, rugY, rugW, rugH, 28);
  ctx.fill();

  // Warm terracotta geometric woven bands on rug
  ctx.strokeStyle = 'rgba(168, 86, 52, 0.35)';
  ctx.lineWidth = 28;
  ctx.strokeRect(rugX + 95, rugY + 75, rugW - 190, rugH - 150);
  ctx.lineWidth = 10;
  ctx.strokeRect(rugX + 150, rugY + 125, rugW - 300, rugH - 250);

  // Rug fringe tassels on left & right edges
  ctx.strokeStyle = '#EFE3D1';
  ctx.lineWidth = 8;
  for (let ty = rugY + 36; ty < rugY + rugH - 20; ty += 36) {
    ctx.beginPath();
    ctx.moveTo(rugX, ty);
    ctx.lineTo(rugX - 54, ty);
    ctx.moveTo(rugX + rugW, ty);
    ctx.lineTo(rugX + rugW + 54, ty);
    ctx.stroke();
  }
  ctx.restore();

  // ==================== 4. COZY PLUSH LIVING ROOM SOFA ====================
  ctx.save();
  // Soft shadow under sofa
  ctx.fillStyle = 'rgba(32, 18, 8, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-180, 295, 1680, 95, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tapered mid-century walnut sofa legs
  ctx.fillStyle = '#56341C';
  for (const lx of [-1660, 1240]) {
    ctx.beginPath();
    ctx.moveTo(lx, 170);
    ctx.lineTo(lx + 68, 170);
    ctx.lineTo(lx + 48, 305);
    ctx.lineTo(lx + 16, 305);
    ctx.closePath();
    ctx.fill();
  }

  // Sofa backrest frame (warm olive-sage woven upholstery)
  const sofaBackGrad = ctx.createLinearGradient(0, -780, 0, 180);
  sofaBackGrad.addColorStop(0, '#7F8E72');
  sofaBackGrad.addColorStop(0.55, '#68775C');
  sofaBackGrad.addColorStop(1, '#4E5B45');
  ctx.fillStyle = sofaBackGrad;
  ctx.beginPath();
  ctx.roundRect(-1680, -760, 3040, 880, 90);
  ctx.fill();

  // Three plump back cushions
  const cushionPositions = [-1420, -490, 440];
  for (const cx of cushionPositions) {
    const cg = ctx.createLinearGradient(cx, -720, cx, -120);
    cg.addColorStop(0, '#909F83');
    cg.addColorStop(0.6, '#768569');
    cg.addColorStop(1, '#5D6C52');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(cx, -710, 900, 560, 74);
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 52, 36, 0.25)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  // Cozy mustard & rust-clay throw pillows on the right side of the sofa
  ctx.save();
  ctx.translate(920, -370);
  ctx.rotate(0.12);
  ctx.fillStyle = '#D99B38';
  ctx.beginPath();
  ctx.roundRect(-175, -165, 350, 330, 56);
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 68, 16, 0.28)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(650, -340);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#C96B4B';
  ctx.beginPath();
  ctx.roundRect(-150, -145, 300, 290, 52);
  ctx.fill();
  ctx.strokeStyle = 'rgba(98, 42, 24, 0.25)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Three deep seat cushions
  for (const cx of cushionPositions) {
    const sg = ctx.createLinearGradient(cx, -180, cx, 120);
    sg.addColorStop(0, '#8A9A7E');
    sg.addColorStop(0.65, '#6F7E63');
    sg.addColorStop(1, '#58664E');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.roundRect(cx, -175, 905, 290, 58);
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 52, 36, 0.24)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  // Lower sofa base apron
  ctx.fillStyle = '#536149';
  ctx.beginPath();
  ctx.roundRect(-1700, 65, 3080, 145, 32);
  ctx.fill();

  // Plush rounded armrests (left & right)
  for (const ax of [-1820, 1180]) {
    const ag = ctx.createLinearGradient(ax, -440, ax, 210);
    ag.addColorStop(0, '#8B9A7E');
    ag.addColorStop(0.6, '#6F7E63');
    ag.addColorStop(1, '#526048');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.roundRect(ax, -420, 320, 620, 96);
    ctx.fill();
    ctx.strokeStyle = 'rgba(42, 52, 36, 0.25)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }
  ctx.restore();

  // ==================== 5. THE SOFT QUILTED BLANKET DRAPED DOWN THE SOFA ====================
  // Exact visual match to Act 1's quilted blanket hill, spilling right down toward the guitar!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-1320, -735);
  ctx.bezierCurveTo(-920, -790, -340, -740, -140, -640);
  ctx.bezierCurveTo(-10, -450, 90, -160, 260, 125);
  ctx.bezierCurveTo(335, 255, 290, 375, 110, 415);
  ctx.bezierCurveTo(-210, 485, -720, 455, -1090, 380);
  ctx.bezierCurveTo(-1340, 325, -1440, 190, -1405, 10);
  ctx.bezierCurveTo(-1375, -240, -1425, -520, -1320, -735);
  ctx.closePath();

  // Soft shadow cast by the blanket onto the sofa & rug
  ctx.shadowColor = 'rgba(45, 26, 12, 0.28)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 16;

  const blanketGrad = ctx.createLinearGradient(-1150, -760, 220, 430);
  blanketGrad.addColorStop(0, '#FFF8EE');
  blanketGrad.addColorStop(0.42, '#F7E3CC');
  blanketGrad.addColorStop(0.8, '#DFBE9D');
  blanketGrad.addColorStop(1, '#C79F7A');
  ctx.fillStyle = blanketGrad;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(150, 106, 70, 0.35)';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Clip inside blanket for cozy folds & Act 1 stitched diamond quilt pattern!
  ctx.save();
  ctx.clip();

  // Flowing blanket hill folds leading straight toward the guitar!
  ctx.strokeStyle = 'rgba(165, 118, 80, 0.18)';
  ctx.lineWidth = 34;
  for (let i = 0; i < 6; i++) {
    const bx = -1200 + i * 245;
    ctx.beginPath();
    ctx.moveTo(bx, -780);
    ctx.quadraticCurveTo(bx + 110, -180, bx + 260, 480);
    ctx.stroke();
  }

  // Stitched diamond quilting lines
  ctx.strokeStyle = 'rgba(164, 114, 78, 0.26)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 12]);
  for (let d = -2200; d < 1200; d += 120) {
    ctx.beginPath();
    ctx.moveTo(d, -820);
    ctx.lineTo(d + 960, 520);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(d + 960, -820);
    ctx.lineTo(d, 520);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
  ctx.restore();

  // ==================== 6. POTTED PLANT BY THE SUNNY WINDOW ====================
  ctx.save();
  ctx.translate(2120, 250);
  // Shadow
  ctx.fillStyle = 'rgba(32, 18, 8, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 185, 155, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  // Leafy stems
  const leaves = [
    { a: -0.75, len: 420, rx: 95, ry: 52 },
    { a: -0.35, len: 520, rx: 105, ry: 58 },
    { a: 0.08, len: 560, rx: 112, ry: 60 },
    { a: 0.48, len: 470, rx: 98, ry: 54 },
    { a: 0.85, len: 360, rx: 84, ry: 46 },
  ];
  for (const lf of leaves) {
    const ex = Math.sin(lf.a) * lf.len;
    const ey = -Math.cos(lf.a) * lf.len - 40;
    ctx.strokeStyle = '#4B6341';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(ex * 0.45, ey * 0.55, ex, ey);
    ctx.stroke();

    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(lf.a);
    ctx.fillStyle = '#5D7D4E';
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.ry, lf.rx, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(182, 206, 134, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-10, -12, lf.ry * 0.5, lf.rx * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Warm terracotta planter pot
  ctx.fillStyle = '#C46D46';
  ctx.beginPath();
  ctx.moveTo(-135, -35);
  ctx.lineTo(135, -35);
  ctx.lineTo(100, 185);
  ctx.lineTo(-100, 185);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#D47F57';
  ctx.beginPath();
  ctx.roundRect(-152, -62, 304, 46, 14);
  ctx.fill();
  ctx.restore();

  // ==================== 7. THE FULL ACOUSTIC GUITAR (LOCKED TO STRINGS AT (640, 420)!) ====================
  ctx.save();
  const centerY = 420;

  // Helper tracing classic figure-8 spruce acoustic guitar body silhouette around (640, 420)
  const traceGuitarBody = (offsetY = 0) => {
    ctx.beginPath();
    // Neck joint left center (-220, 420) -> upper bout -> waist -> lower bout -> right butt (1640, 420) -> bottom symmetric
    ctx.moveTo(-220, centerY - 120 + offsetY);
    // Upper bout top curve
    ctx.bezierCurveTo(-210, -90 + offsetY, 210, -110 + offsetY, 390, 45 + offsetY);
    // Waist indentation
    ctx.bezierCurveTo(490, 110 + offsetY, 635, 80 + offsetY, 755, -25 + offsetY);
    // Lower bout top curve to butt
    ctx.bezierCurveTo(1060, -210 + offsetY, 1650, -110 + offsetY, 1650, centerY + offsetY);
    // Lower bout bottom curve
    ctx.bezierCurveTo(1650, 950 + offsetY, 1060, 1050 + offsetY, 755, 865 + offsetY);
    // Bottom waist
    ctx.bezierCurveTo(635, 760 + offsetY, 490, 730 + offsetY, 390, 795 + offsetY);
    // Upper bout bottom curve back to neck joint
    ctx.bezierCurveTo(210, 950 + offsetY, -210, 930 + offsetY, -220, centerY + 120 + offsetY);
    ctx.closePath();
  };

  // Floor contact shadow under entire guitar (body + neck)
  ctx.fillStyle = 'rgba(26, 14, 6, 0.38)';
  traceGuitarBody(68);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-1760, centerY - 68 + 64, 1600, 175, 40);
  ctx.fill();

  // Deep mahogany side depth wall (gives genuine 3D acoustic guitar thickness!)
  const sideGrad = ctx.createLinearGradient(0, -120, 0, 1060);
  sideGrad.addColorStop(0, '#6B381B');
  sideGrad.addColorStop(0.5, '#542A13');
  sideGrad.addColorStop(1, '#3A1C0B');
  ctx.fillStyle = sideGrad;
  traceGuitarBody(44);
  ctx.fill();

  // Mahogany guitar neck & headstock (left side, x = -200 to -1760)
  // Headstock
  ctx.fillStyle = '#4B2410';
  ctx.beginPath();
  ctx.moveTo(-1370, centerY - 125);
  ctx.lineTo(-1750, centerY - 165);
  ctx.quadraticCurveTo(-1795, centerY, -1750, centerY + 165);
  ctx.lineTo(-1370, centerY + 125);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#733D1E';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Six gleaming brass tuning pegs (3 on top, 3 on bottom of headstock!)
  for (let p = 0; p < 3; p++) {
    const px = -1465 - p * 105;
    for (const dir of [-1, 1] as const) {
      // Peg shaft
      ctx.fillStyle = '#D5A75E';
      ctx.fillRect(px - 10, centerY + dir * 130, 20, dir * 56);
      // Tuning button
      ctx.fillStyle = '#F2CF88';
      ctx.beginPath();
      ctx.ellipse(px, centerY + dir * 195, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7D541E';
      ctx.lineWidth = 4;
      ctx.stroke();
      // String post
      ctx.fillStyle = '#E6C27A';
      ctx.beginPath();
      ctx.arc(px, centerY + dir * (48 + p * 28), 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Warm golden spruce top soundboard of guitar body!
  const topGrad = ctx.createRadialGradient(780, 290, 90, 700, 450, 1180);
  topGrad.addColorStop(0, '#F0BD77');
  topGrad.addColorStop(0.45, '#DC9A4D');
  topGrad.addColorStop(0.85, '#BA722E');
  topGrad.addColorStop(1, '#94511B');
  ctx.fillStyle = topGrad;
  traceGuitarBody(0);
  ctx.fill();

  // Subtle horizontal spruce wood-grain lines clipped inside the guitar top
  ctx.save();
  traceGuitarBody(0);
  ctx.clip();
  ctx.strokeStyle = 'rgba(130, 68, 22, 0.14)';
  ctx.lineWidth = 4;
  for (let gy = -180; gy <= 1040; gy += 28) {
    ctx.beginPath();
    ctx.moveTo(-250, gy);
    ctx.lineTo(1680, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Classic cream & dark walnut edge binding around guitar body
  ctx.strokeStyle = '#F7E7CA';
  ctx.lineWidth = 14;
  traceGuitarBody(0);
  ctx.stroke();
  ctx.strokeStyle = '#4A2510';
  ctx.lineWidth = 5;
  traceGuitarBody(0);
  ctx.stroke();

  // Tortoiseshell teardrop pickguard right below the soundhole!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(475, 625);
  ctx.bezierCurveTo(645, 650, 825, 600, 915, 645);
  ctx.bezierCurveTo(1005, 695, 970, 845, 820, 865);
  ctx.bezierCurveTo(630, 890, 445, 795, 430, 690);
  ctx.quadraticCurveTo(425, 635, 475, 625);
  ctx.closePath();
  const pgGrad = ctx.createLinearGradient(450, 620, 950, 860);
  pgGrad.addColorStop(0, '#6B2A14');
  pgGrad.addColorStop(0.5, '#4A1A0B');
  pgGrad.addColorStop(1, '#2D0E06');
  ctx.fillStyle = pgGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 178, 108, 0.3)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();

  // Decorative wooden inlay rosette rings around soundhole centered at (640, 420)
  ctx.strokeStyle = '#3B1E0D';
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.arc(640, centerY, 266, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#F4D8A8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(640, centerY, 266, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#D99E52';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, centerY, 286, 0, Math.PI * 2);
  ctx.stroke();

  // Deep warm interior Soundhole right beneath the 6 strings!
  const holeGrad = ctx.createRadialGradient(640, centerY, 35, 640, centerY, 240);
  holeGrad.addColorStop(0, '#2B160B');
  holeGrad.addColorStop(0.75, '#190C05');
  holeGrad.addColorStop(1, '#0F0703');
  ctx.fillStyle = holeGrad;
  ctx.beginPath();
  ctx.arc(640, centerY, 236, 0, Math.PI * 2);
  ctx.fill();

  // Tiny warm vintage parchment maker's label peeking inside the dark soundhole
  ctx.fillStyle = 'rgba(222, 194, 148, 0.22)';
  ctx.beginPath();
  ctx.roundRect(548, centerY - 56, 184, 112, 10);
  ctx.fill();

  // Dark Rosewood Fretboard extending from headstock nut (-1375) across upper bout to soundhole edge (395)!
  const fbTop = stringYs[0] - 28;
  const fbBottom = stringYs[5] + 28;
  const fbGrad = ctx.createLinearGradient(0, fbTop, 0, fbBottom);
  fbGrad.addColorStop(0, '#4B2816');
  fbGrad.addColorStop(0.5, '#3A1D0E');
  fbGrad.addColorStop(1, '#281308');
  ctx.fillStyle = fbGrad;
  ctx.fillRect(-1375, fbTop, 1775, fbBottom - fbTop);

  // Gleaming nickel frets along the fretboard
  ctx.strokeStyle = 'rgba(232, 214, 185, 0.65)';
  ctx.lineWidth = 6;
  const fretXs = [-1245, -1120, -1002, -890, -784, -684, -590, -502, -418, -340, -266, -196, -130, -68, -10, 44, 96, 145, 192, 238, 282, 324, 364];
  for (const fx of fretXs) {
    ctx.beginPath();
    ctx.moveTo(fx, fbTop + 4);
    ctx.lineTo(fx, fbBottom - 4);
    ctx.stroke();
  }

  // Pearl fretboard inlay dots (3rd, 5th, 7th, 9th, 12th frets)
  ctx.fillStyle = 'rgba(248, 240, 224, 0.72)';
  for (const dotX of [-1061, -837, -637, -460]) {
    ctx.beginPath();
    ctx.arc(dotX, centerY, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  // Double dot on 12th fret
  ctx.beginPath();
  ctx.arc(-231, centerY - 58, 12, 0, Math.PI * 2);
  ctx.arc(-231, centerY + 58, 12, 0, Math.PI * 2);
  ctx.fill();

  // Ivory nut at left end of fretboard
  ctx.fillStyle = '#F7EFE0';
  ctx.fillRect(-1385, fbTop - 2, 20, fbBottom - fbTop + 4);

  // Rosewood Bridge & Ivory Saddle on the right (x = 1235..1385) where all 6 strings anchor!
  ctx.fillStyle = '#3B1E0E';
  ctx.beginPath();
  ctx.roundRect(1228, fbTop - 42, 160, fbBottom - fbTop + 84, 24);
  ctx.fill();
  ctx.strokeStyle = '#241006';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Ivory bridge saddle bar
  ctx.fillStyle = '#F7EFE0';
  ctx.beginPath();
  ctx.roundRect(1254, fbTop - 8, 18, fbBottom - fbTop + 16, 6);
  ctx.fill();

  // 6 Cream Bridge Pins aligned to the EXACT Y coordinates of our 6 guitar strings!
  for (let i = 0; i < stringYs.length; i++) {
    ctx.fillStyle = '#F5E7CE';
    ctx.beginPath();
    ctx.arc(1324, stringYs[i], 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2A140A';
    ctx.beginPath();
    ctx.arc(1324, stringYs[i], 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end acoustic guitar

  // ==================== 8. WARM MORNING WINDOW SUNBEAMS ACROSS THE ROOM ====================
  ctx.save();
  const beamPulse = 0.1 + Math.sin(time * 0.6) * 0.015;
  const sunGrad = ctx.createLinearGradient(winX + 500, winY + 100, -400, 1100);
  sunGrad.addColorStop(0, `rgba(255, 232, 168, ${beamPulse * 1.9})`);
  sunGrad.addColorStop(0.55, `rgba(255, 214, 130, ${beamPulse * 0.9})`);
  sunGrad.addColorStop(1, 'rgba(255, 204, 110, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.moveTo(winX, winY + 60);
  ctx.lineTo(winX + winW, winY + 60);
  ctx.lineTo(420, 1450);
  ctx.lineTo(-1050, 1450);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
