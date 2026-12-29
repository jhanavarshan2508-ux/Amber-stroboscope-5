export class GearField {
  constructor() {
    this.gears = [
      { x: 245, y: 340, radius: 46, teeth: 14, speed: 3.8, angle: 0, gaps: 2, gapArc: 0.72 },
      { x: 400, y: 270, radius: 54, teeth: 16, speed: -2.9, angle: 0.8, gaps: 3, gapArc: 0.62 },
      { x: 555, y: 345, radius: 44, teeth: 12, speed: 5.1, angle: 1.4, gaps: 2, gapArc: 0.76 },
      { x: 400, y: 465, radius: 38, teeth: 10, speed: -4.4, angle: 0.3, gaps: 2, gapArc: 0.8 }
    ];
  }

  update(dt) {
    for (const gear of this.gears) {
      gear.angle += gear.speed * dt;
    }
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
    ctx.fillStyle = '#3d2105';
    ctx.strokeStyle = '#ff9d1c';
    ctx.lineWidth = 1.5;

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
