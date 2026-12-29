export class StroboscopeMechanism {
  constructor(width, height) {
    this.nodes = [
      { x: 165, y: 175, radius: 42, gearTeeth: 12, speed: 1.4, angle: 0, shutterSpeed: -2.2, shutterAngle: 0 },
      { x: width - 165, y: 175, radius: 42, gearTeeth: 12, speed: -1.4, angle: 0.25, shutterSpeed: 2.2, shutterAngle: 0.5 }
    ];
    this.resonance = 0;
  }

  update(dt) {
    for (const node of this.nodes) {
      node.angle += node.speed * dt;
      node.shutterAngle += node.shutterSpeed * dt;
    }

    // Stroboscopic resonance peaks when the two shutter discs align
    const diff = Math.abs(Math.sin((this.nodes[0].shutterAngle - this.nodes[1].shutterAngle) * 2));
    this.resonance = 1 - diff;
  }

  render(ctx, strobePhase) {
    this.renderConduit(ctx, strobePhase);
    for (const node of this.nodes) {
      this.renderNode(ctx, node, strobePhase);
    }
  }

  renderConduit(ctx, strobePhase) {
    const [a, b] = this.nodes;
    const glow = 0.2 + this.resonance * 0.45 + strobePhase * 0.15;

    ctx.save();
    ctx.strokeStyle = `rgba(255, 170, 30, ${glow})`;
    ctx.lineWidth = 3 + this.resonance * 3;
    ctx.shadowColor = '#ff9800';
    ctx.shadowBlur = 12 * this.resonance;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    // Inner bright resin filament
    ctx.shadowBlur = 0;
    ctx.strokeStyle = `rgba(255, 235, 160, ${0.3 + this.resonance * 0.5})`;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  renderNode(ctx, node, strobePhase) {
    ctx.save();
    ctx.translate(node.x, node.y);

    // 1. Amber-resin housing aura
    const aura = ctx.createRadialGradient(0, 0, node.radius * 0.3, 0, 0, node.radius * 1.45);
    aura.addColorStop(0, `rgba(255, 176, 0, ${0.32 + strobePhase * 0.18})`);
    aura.addColorStop(1, 'rgba(255, 140, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, node.radius * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // 2. Rotating toothed gear
    this.renderGear(ctx, node.radius, node.gearTeeth, node.angle);

    // 3. Clearly visible slotted shutter disc
    this.renderShutterDisc(ctx, node.radius * 0.78, node.shutterAngle, strobePhase);

    // 4. Central amber-resin core & axle pin
    ctx.fillStyle = '#ffb000';
    ctx.shadowColor = '#ff8c00';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#241202';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  renderGear(ctx, radius, teeth, angle) {
    ctx.save();
    ctx.rotate(angle);

    const outerR = radius + 6;
    const innerR = radius - 3;

    ctx.fillStyle = '#5c3308';
    ctx.strokeStyle = '#ffae2b';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const step = (Math.PI * 2) / teeth;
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

    ctx.restore();
  }

  renderShutterDisc(ctx, radius, angle, strobePhase) {
    ctx.save();
    ctx.rotate(angle);

    // Dark obsidian shutter disc
    ctx.fillStyle = '#120902';
    ctx.strokeStyle = '#ffd269';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4 clearly visible glowing amber-resin shutter apertures
    const slots = 4;
    const slotArc = Math.PI * 0.22;
    ctx.fillStyle = `rgba(255, 195, 55, ${0.75 + strobePhase * 0.25})`;
    for (let i = 0; i < slots; i++) {
      const start = (i * Math.PI * 2) / slots;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius - 3, start, start + slotArc);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}
