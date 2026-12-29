export class GearField {
  constructor() {
    this.freezeTimer = 0;
    this.setLevel(1);
  }

  setLevel(level) {
    this.freezeTimer = 0;
    if (level === 1) {
      this.gears = [
        { x: 245, y: 340, radius: 46, teeth: 14, speed: 3.8, angle: 0, gaps: 2, gapArc: 0.72 },
        { x: 400, y: 270, radius: 54, teeth: 16, speed: -2.9, angle: 0.8, gaps: 3, gapArc: 0.62 },
        { x: 555, y: 345, radius: 44, teeth: 12, speed: 5.1, angle: 1.4, gaps: 2, gapArc: 0.76 },
        { x: 400, y: 465, radius: 38, teeth: 10, speed: -4.4, angle: 0.3, gaps: 2, gapArc: 0.8 }
      ];
    } else {
      // Level 2: faster gears and narrower, harder boarding gaps
      this.gears = [
        { x: 200, y: 320, radius: 46, teeth: 14, speed: 5.6, angle: 0, gaps: 2, gapArc: 0.5 },
        { x: 350, y: 255, radius: 52, teeth: 16, speed: -4.8, angle: 0.8, gaps: 2, gapArc: 0.46 },
        { x: 500, y: 315, radius: 48, teeth: 14, speed: 6.4, angle: 1.4, gaps: 2, gapArc: 0.48 },
        { x: 635, y: 390, radius: 40, teeth: 12, speed: -5.9, angle: 0.3, gaps: 2, gapArc: 0.5 },
        { x: 340, y: 445, radius: 42, teeth: 12, speed: 5.4, angle: 1.1, gaps: 2, gapArc: 0.52 }
      ];
    }
  }

  freezeAtSafeGaps(duration = 3.5) {
    this.freezeTimer = duration;
    for (const gear of this.gears) {
      const gapStep = (Math.PI * 2) / gear.gaps;
      // Snap angle so a safe boarding gap aligns cleanly at the top (-PI/2)
      const targetOffset = -Math.PI / 2;
      const relative = gear.angle - targetOffset;
      gear.angle = Math.round(relative / gapStep) * gapStep + targetOffset;
    }
  }

  update(dt) {
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
      return;
    }
    for (const gear of this.gears) {
      gear.angle += gear.speed * dt;
    }
  }

  isAngleInSafeGap(gear, worldAngle) {
    const gapStep = (Math.PI * 2) / gear.gaps;
    let rel = (worldAngle - gear.angle) % (Math.PI * 2);
    if (rel < 0) rel += Math.PI * 2;

    for (let g = 0; g < gear.gaps; g++) {
      const gapCenter = g * gapStep;
      let diff = Math.abs(rel - gapCenter);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff <= gear.gapArc / 2 + 0.14) {
        return true;
      }
    }
    return false;
  }

  resolvePlayerCollision(player) {
    const isFrozen = this.freezeTimer > 0;
    let crossedSafeGap = false;

    for (const gear of this.gears) {
      const dx = player.x - gear.x;
      const dy = player.y - gear.y;
      const dist = Math.hypot(dx, dy);
      const minDist = gear.radius + player.radius + 4;

      if (dist >= minDist) continue;

      const angle = Math.atan2(dy, dx);
      // Allow safe passage through boarding gaps when gears are frozen
      if (isFrozen && this.isAngleInSafeGap(gear, angle)) {
        crossedSafeGap = true;
        continue;
      }

      // Gently push player out of solid/spinning gear rim
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : -1;
      player.x = gear.x + nx * minDist;
      player.y = gear.y + ny * minDist;

      const vn = player.vx * nx + player.vy * ny;
      if (vn < 0) {
        player.vx -= vn * nx;
        player.vy -= vn * ny;
      }
    }

    return crossedSafeGap;
  }

  render(ctx) {
    for (const gear of this.gears) {
      this.renderGear(ctx, gear);
    }
  }

  renderGear(ctx, gear) {
    ctx.save();
    ctx.translate(gear.x, gear.y);
    ctx.rotate(gear.angle);

    const outerR = gear.radius + 7;
    const innerR = gear.radius - 4;
    const step = (Math.PI * 2) / gear.teeth;

    // 1. Fast-spinning toothed gear rim
    const isFrozen = this.freezeTimer > 0;
    ctx.fillStyle = isFrozen ? '#1f2d24' : '#3d2105';
    ctx.strokeStyle = isFrozen ? '#7cff8a' : '#ff9d1c';
    ctx.lineWidth = isFrozen ? 2 : 1.5;

    ctx.beginPath();
    for (let i = 0; i < gear.teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;

      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);

      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Dark inner hub
    ctx.fillStyle = '#140a02';
    ctx.beginPath();
    ctx.arc(0, 0, innerR - 6, 0, Math.PI * 2);
    ctx.fill();

    // 3. Clearly visible safe boarding gaps
    const gapStep = (Math.PI * 2) / gear.gaps;
    for (let g = 0; g < gear.gaps; g++) {
      const start = g * gapStep - gear.gapArc / 2;
      const end = start + gear.gapArc;

      // Glowing safe-zone wedge
      ctx.fillStyle = 'rgba(124, 255, 138, 0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, innerR - 2, start, end);
      ctx.closePath();
      ctx.fill();

      // Bright safe-boarding arc rim
      ctx.strokeStyle = '#7cff8a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, innerR - 3, start, end);
      ctx.stroke();
    }

    // 4. Center axle
    ctx.fillStyle = '#ffb000';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
