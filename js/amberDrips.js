export class AmberDripManager {
  constructor(bounds) {
    this.bounds = bounds;
    this.drips = [];
    this.spawnTimer = 1.5;
    this.spawnInterval = 2.4;
  }

  reset() {
    this.drips = [];
    this.spawnTimer = 1.5;
  }

  update(dt, level = 1) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnDrip(level);
      this.spawnTimer = level >= 2 ? 1.8 : this.spawnInterval;
    }

    for (let i = this.drips.length - 1; i >= 0; i--) {
      const d = this.drips[i];
      if (d.state === 'FALLING') {
        d.vy += 260 * dt;
        d.y += d.vy * dt;
        if (d.vx) {
          d.x += d.vx * dt;
          if (d.x < this.bounds.left + 20 || d.x > this.bounds.right - 20) {
            d.vx *= -1;
          }
        }

        if (d.y >= this.bounds.bottom - d.radius) {
          d.y = this.bounds.bottom - d.radius;
          d.vy = 0;
          d.state = 'HARDENED';
          d.life = 7.0;
        }
      } else {
        d.life -= dt;
        if (d.life <= 0) {
          this.drips.splice(i, 1);
        }
      }
    }
  }

  spawnDrip(level = 1) {
    const margin = 40;
    const x = this.bounds.left + margin + Math.random() * (this.bounds.right - this.bounds.left - margin * 2);
    this.drips.push({
      x,
      y: this.bounds.top + 4,
      vx: level >= 2 ? (Math.random() < 0.5 ? -55 : 55) : 0,
      vy: 45,
      radius: 11,
      state: 'FALLING',
      life: 7.0
    });
  }

  resolvePlayerCollision(player) {
    let hitDamage = false;

    for (let i = this.drips.length - 1; i >= 0; i--) {
      const d = this.drips[i];
      const dx = player.x - d.x;
      const dy = player.y - d.y;
      const dist = Math.hypot(dx, dy);
      const minDist = player.radius + d.radius;

      if (dist >= minDist) continue;

      if (d.state === 'FALLING') {
        // Falling molten drip damages and briefly traps/slows the player
        hitDamage = true;
        this.drips.splice(i, 1);
      } else {
        // Hardened amber obstacle pushes player out
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : -1;
        player.x = d.x + nx * minDist;
        player.y = d.y + ny * minDist;

        const vn = player.vx * nx + player.vy * ny;
        if (vn < 0) {
          player.vx -= vn * nx;
          player.vy -= vn * ny;
        }
      }
    }

    return hitDamage;
  }

  render(ctx) {
    for (const d of this.drips) {
      ctx.save();
      ctx.translate(d.x, d.y);

      if (d.state === 'FALLING') {
        // Molten glowing teardrop
        ctx.shadowColor = '#ff8c00';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffb82e';
        ctx.beginPath();
        ctx.moveTo(0, -d.radius * 1.4);
        ctx.quadraticCurveTo(d.radius, 0, 0, d.radius);
        ctx.quadraticCurveTo(-d.radius, 0, 0, -d.radius * 1.4);
        ctx.fill();

        ctx.fillStyle = '#fff3b8';
        ctx.beginPath();
        ctx.arc(0, 2, d.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Hardened crystalline amber obstacle
        const alpha = Math.min(1, d.life / 1.5);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#7a3e06';
        ctx.strokeStyle = '#ff9d1c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-d.radius * 1.2, d.radius);
        ctx.lineTo(-d.radius * 0.6, -d.radius * 0.9);
        ctx.lineTo(0, -d.radius * 1.2);
        ctx.lineTo(d.radius * 0.7, -d.radius * 0.7);
        ctx.lineTo(d.radius * 1.2, d.radius);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }
}
