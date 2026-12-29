export class StroboscopeMechanism {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.resonance = 0;
    this.setLevel(1);
  }

  setLevel(level) {
    if (level === 1) {
      this.nodes = [
        { x: 165, y: 175, radius: 42, gearTeeth: 12, speed: 1.4, angle: 0, shutterSpeed: -2.2, shutterAngle: 0, activatedTimer: 0, hitFlash: 0 },
        { x: this.width - 165, y: 175, radius: 42, gearTeeth: 12, speed: -1.4, angle: 0.25, shutterSpeed: 2.2, shutterAngle: 0.5, activatedTimer: 0, hitFlash: 0 }
      ];
    } else {
      // Level 2: 3-node stroboscope challenge
      this.nodes = [
        { x: 140, y: 155, radius: 40, gearTeeth: 12, speed: 1.9, angle: 0, shutterSpeed: -2.8, shutterAngle: 0, activatedTimer: 0, hitFlash: 0 },
        { x: this.width / 2, y: 125, radius: 38, gearTeeth: 10, speed: 2.2, angle: 0.4, shutterSpeed: 3.1, shutterAngle: 0.2, activatedTimer: 0, hitFlash: 0 },
        { x: this.width - 140, y: 155, radius: 40, gearTeeth: 12, speed: -1.9, angle: 0.25, shutterSpeed: -2.8, shutterAngle: 0.5, activatedTimer: 0, hitFlash: 0 }
      ];
    }
  }

  activateNode(node) {
    node.activatedTimer = 4.0;
    node.hitFlash = 1.0;
  }

  checkFlashHit(x, y, radius = 8) {
    for (const node of this.nodes) {
      if (Math.hypot(x - node.x, y - node.y) <= node.radius + radius) {
        this.activateNode(node);
        return node;
      }
    }
    return null;
  }

  isBothActivated() {
    return this.nodes[0].activatedTimer > 0 && this.nodes[1].activatedTimer > 0;
  }

  update(dt) {
    for (const node of this.nodes) {
      const boost = node.activatedTimer > 0 ? 2.4 : 1.0;
      node.angle += node.speed * boost * dt;
      node.shutterAngle += node.shutterSpeed * boost * dt;
      if (node.activatedTimer > 0) {
        node.activatedTimer = Math.max(0, node.activatedTimer - dt);
      }
      if (node.hitFlash > 0) {
        node.hitFlash = Math.max(0, node.hitFlash - 3.0 * dt);
      }
    }

    // Stroboscopic resonance peaks when the two shutter discs align
    const diff = Math.abs(Math.sin((this.nodes[0].shutterAngle - this.nodes[1].shutterAngle) * 2));
    this.resonance = (1 - diff) * (this.isBothActivated() ? 1.0 : 0.45);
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
    this.renderShutterDisc(ctx, node.radius * 0.78, node.shutterAngle, strobePhase, node.activatedTimer > 0);

    // Hit flash ring
    if (node.hitFlash > 0) {
      ctx.strokeStyle = `rgba(255, 245, 190, ${node.hitFlash})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, node.radius + (1 - node.hitFlash) * 28, 0, Math.PI * 2);
      ctx.stroke();
    }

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

  renderShutterDisc(ctx, radius, angle, strobePhase, isActivated) {
    ctx.save();
    ctx.rotate(angle);

    // Dark obsidian shutter disc
    ctx.fillStyle = '#120902';
    ctx.strokeStyle = isActivated ? '#fff0a8' : '#ffd269';
    ctx.lineWidth = isActivated ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 4 clearly visible glowing amber-resin shutter apertures
    const slots = 4;
    const slotArc = Math.PI * 0.22;
    const alpha = isActivated ? 0.95 : 0.6 + strobePhase * 0.25;
    ctx.fillStyle = isActivated ? `rgba(255, 230, 120, ${alpha})` : `rgba(255, 195, 55, ${alpha})`;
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
