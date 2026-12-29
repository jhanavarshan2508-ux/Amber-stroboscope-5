export class CavernEnvironment {
  constructor(width, height) {
    this.width = width;
    this.height = height;

    this.platforms = [
      { x: 60, y: 470, w: 200, h: 18 },
      { x: 310, y: 390, w: 180, h: 18 },
      { x: 540, y: 455, w: 200, h: 18 },
      { x: 140, y: 275, w: 165, h: 16 },
      { x: 485, y: 255, w: 175, h: 16 },
      { x: 330, y: 165, w: 140, h: 16 }
    ];

    this.crystals = [
      { x: 95, y: 470, scale: 1.0, tilt: -0.15, dir: -1 },
      { x: 225, y: 470, scale: 0.8, tilt: 0.2, dir: -1 },
      { x: 395, y: 390, scale: 1.1, tilt: 0.08, dir: -1 },
      { x: 660, y: 455, scale: 0.95, tilt: -0.18, dir: -1 },
      { x: 180, y: 275, scale: 0.85, tilt: 0.12, dir: -1 },
      { x: 590, y: 255, scale: 1.05, tilt: -0.1, dir: -1 },
      // Ceiling crystals
      { x: 120, y: 44, scale: 1.2, tilt: 0.1, dir: 1 },
      { x: 440, y: 38, scale: 1.3, tilt: -0.12, dir: 1 },
      { x: 700, y: 50, scale: 1.0, tilt: 0.15, dir: 1 }
    ];

    this.fossils = [
      { type: 'ammonite', x: 110, y: 545, r: 24, rot: 0.3 },
      { type: 'fern', x: 410, y: 552, r: 26, rot: -0.2 },
      { type: 'ammonite', x: 685, y: 542, r: 20, rot: 1.1 },
      { type: 'ribs', x: 255, y: 548, r: 24, rot: 0.1 },
      { type: 'ammonite', x: 560, y: 555, r: 18, rot: -0.6 }
    ];

    this.motes = Array.from({ length: 28 }, (_, i) => ({
      x: (i * 97) % width,
      y: (i * 53) % height,
      r: 1.2 + (i % 3) * 0.7,
      speedY: 8 + (i % 5) * 4,
      phase: i * 0.7
    }));
  }

  update(dt) {
    for (const mote of this.motes) {
      mote.y -= mote.speedY * dt;
      mote.x += Math.sin(mote.y * 0.03 + mote.phase) * 10 * dt;
      if (mote.y < 30) {
        mote.y = this.height - 40;
      }
    }
  }

  render(ctx, strobePhase, elapsed) {
    this.renderBackdrop(ctx, strobePhase);
    this.renderCavernWalls(ctx, strobePhase);
    this.renderFossils(ctx, strobePhase);
    this.renderPlatforms(ctx, strobePhase);
    this.renderCrystals(ctx, strobePhase, elapsed);
    this.renderMotes(ctx, strobePhase);
  }

  renderBackdrop(ctx, strobePhase) {
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      40,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.7
    );
    grad.addColorStop(0, `rgba(74, 40, 6, ${0.35 + strobePhase * 0.12})`);
    grad.addColorStop(0.55, '#190e03');
    grad.addColorStop(1, '#080502');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  renderCavernWalls(ctx, strobePhase) {
    // Ceiling rock silhouette
    ctx.fillStyle = '#140b03';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(this.width, 0);
    ctx.lineTo(this.width, 52);
    ctx.lineTo(720, 44);
    ctx.lineTo(650, 74);
    ctx.lineTo(560, 40);
    ctx.lineTo(460, 64);
    ctx.lineTo(360, 36);
    ctx.lineTo(250, 68);
    ctx.lineTo(150, 42);
    ctx.lineTo(70, 62);
    ctx.lineTo(0, 46);
    ctx.closePath();
    ctx.fill();

    // Glowing amber rim on ceiling
    ctx.strokeStyle = `rgba(255, 166, 0, ${0.35 + strobePhase * 0.3})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Floor rock silhouette
    ctx.fillStyle = '#160c03';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    ctx.lineTo(0, 525);
    ctx.lineTo(90, 515);
    ctx.lineTo(185, 530);
    ctx.lineTo(300, 518);
    ctx.lineTo(420, 532);
    ctx.lineTo(540, 516);
    ctx.lineTo(670, 528);
    ctx.lineTo(this.width, 514);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Glowing amber rim on floor
    ctx.strokeStyle = `rgba(255, 148, 0, ${0.4 + strobePhase * 0.3})`;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Side amber-veined walls
    ctx.fillStyle = '#120a02';
    ctx.fillRect(0, 0, 24, this.height);
    ctx.fillRect(this.width - 24, 0, 24, this.height);

    ctx.strokeStyle = `rgba(255, 140, 0, ${0.25 + strobePhase * 0.25})`;
    ctx.beginPath();
    ctx.moveTo(24, 46);
    ctx.lineTo(24, 525);
    ctx.moveTo(this.width - 24, 52);
    ctx.lineTo(this.width - 24, 514);
    ctx.stroke();
  }

  renderFossils(ctx, strobePhase) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 186, 66, ${0.22 + strobePhase * 0.16})`;
    ctx.lineWidth = 1.6;

    for (const f of this.fossils) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);

      if (f.type === 'ammonite') {
        ctx.beginPath();
        for (let a = 0; a < Math.PI * 4.5; a += 0.25) {
          const rad = (a / (Math.PI * 4.5)) * f.r;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (a === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      } else if (f.type === 'fern') {
        ctx.beginPath();
        ctx.moveTo(-f.r, 0);
        ctx.lineTo(f.r, 0);
        for (let i = -f.r + 6; i < f.r; i += 7) {
          ctx.moveTo(i, 0);
          ctx.lineTo(i - 4, -8);
          ctx.moveTo(i, 0);
          ctx.lineTo(i - 4, 8);
        }
        ctx.stroke();
      } else if (f.type === 'ribs') {
        ctx.beginPath();
        ctx.moveTo(-f.r, 0);
        ctx.lineTo(f.r, 0);
        for (let i = -f.r + 5; i <= f.r - 5; i += 8) {
          ctx.moveTo(i, -9);
          ctx.quadraticCurveTo(i + 4, 0, i, 9);
        }
        ctx.stroke();
      }

      ctx.restore();
    }
    ctx.restore();
  }

  renderPlatforms(ctx, strobePhase) {
    for (const p of this.platforms) {
      // Stone body
      ctx.fillStyle = '#241406';
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Glowing amber top crust
      ctx.fillStyle = `rgba(255, 165, 0, ${0.55 + strobePhase * 0.3})`;
      ctx.fillRect(p.x, p.y, p.w, 4);

      // Subtle underside bevel
      ctx.strokeStyle = 'rgba(255, 140, 0, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    }
  }

  renderCrystals(ctx, strobePhase, elapsed) {
    for (const c of this.crystals) {
      const shimmer = 0.6 + 0.4 * Math.sin(elapsed * 3 + c.x * 0.05);
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.tilt);
      ctx.scale(c.scale, c.scale * c.dir);

      ctx.shadowColor = '#ff9d00';
      ctx.shadowBlur = 10 + strobePhase * 8;

      // Main crystal shard
      ctx.fillStyle = `rgba(255, 185, 45, ${0.65 * shimmer + 0.2})`;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(-3, 22);
      ctx.lineTo(0, 30);
      ctx.lineTo(5, 20);
      ctx.lineTo(7, 0);
      ctx.closePath();
      ctx.fill();

      // Side shard
      ctx.fillStyle = `rgba(255, 220, 120, ${0.5 * shimmer + 0.2})`;
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(10, 16);
      ctx.lineTo(13, 19);
      ctx.lineTo(12, 0);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }

  renderMotes(ctx, strobePhase) {
    ctx.fillStyle = `rgba(255, 200, 90, ${0.35 + strobePhase * 0.35})`;
    for (const m of this.motes) {
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
