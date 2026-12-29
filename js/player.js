export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 15;
    this.maxSpeed = 280;
    this.accel = 1800;
    this.friction = 10;
    this.gravityStrength = 620;
    this.jumpSpeed = 340;
    this.grounded = false;

    this.animTime = 0;
    this.facingAngle = -Math.PI / 2;
    this.pulseRadius = 0;
    this.pulseAlpha = 0;

    this.trail = [];
    this.particles = [];
  }

  triggerPulse() {
    this.pulseRadius = this.radius;
    this.pulseAlpha = 1;

    // Burst of amber sparks on pulse
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const speed = 90 + Math.random() * 70;
      this.particles.push({
        x: this.x,
        y: this.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45,
        maxLife: 0.45,
        size: 2.5 + Math.random() * 1.5
      });
    }
  }

  update(dt, inputX, inputY, bounds, gravity = { x: 0, y: 1 }) {
    this.animTime += dt;

    // Apply gravity along current gravity vector
    this.vx += gravity.x * this.gravityStrength * dt;
    this.vy += gravity.y * this.gravityStrength * dt;

    // Player movement & jump/thrust relative to screen/gravity
    if (inputX !== 0 || inputY !== 0) {
      this.vx += inputX * this.accel * dt;
      this.vy += inputY * this.accel * dt;
      this.facingAngle = Math.atan2(inputY, inputX);
    } else {
      // Dampen velocity perpendicular to gravity
      const damp = Math.exp(-this.friction * dt);
      if (gravity.x === 0) {
        this.vx *= damp;
      } else {
        this.vy *= damp;
      }
    }

    // Clamp max speed
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > this.maxSpeed * 1.4) {
      this.vx = (this.vx / speed) * this.maxSpeed * 1.4;
      this.vy = (this.vy / speed) * this.maxSpeed * 1.4;
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Clamp to cavern bounds and zero velocity on impact
    this.grounded = false;
    if (this.x <= bounds.left + this.radius) {
      this.x = bounds.left + this.radius;
      if (this.vx < 0) this.vx = 0;
      if (gravity.x < 0) this.grounded = true;
    } else if (this.x >= bounds.right - this.radius) {
      this.x = bounds.right - this.radius;
      if (this.vx > 0) this.vx = 0;
      if (gravity.x > 0) this.grounded = true;
    }

    if (this.y <= bounds.top + this.radius) {
      this.y = bounds.top + this.radius;
      if (this.vy < 0) this.vy = 0;
      if (gravity.y < 0) this.grounded = true;
    } else if (this.y >= bounds.bottom - this.radius) {
      this.y = bounds.bottom - this.radius;
      if (this.vy > 0) this.vy = 0;
      if (gravity.y > 0) this.grounded = true;
    }

    const currentSpeed = Math.hypot(this.vx, this.vy);

    // Record motion trail when moving
    if (currentSpeed > 25) {
      this.trail.push({ x: this.x, y: this.y, alpha: 0.55 });
      if (this.trail.length > 10) {
        this.trail.shift();
      }

      // Emit movement sparks opposite to velocity
      if (Math.random() < 0.65) {
        const backAngle = this.facingAngle + Math.PI + (Math.random() - 0.5) * 0.7;
        const sparkSpeed = 40 + Math.random() * 50;
        this.particles.push({
          x: this.x - Math.cos(this.facingAngle) * (this.radius * 0.7),
          y: this.y - Math.sin(this.facingAngle) * (this.radius * 0.7),
          vx: Math.cos(backAngle) * sparkSpeed,
          vy: Math.sin(backAngle) * sparkSpeed,
          life: 0.35,
          maxLife: 0.35,
          size: 2 + Math.random() * 1.5
        });
      }
    }

    // Fade trail
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].alpha -= 2.2 * dt;
      if (this.trail[i].alpha <= 0) {
        this.trail.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Update pulse wave
    if (this.pulseAlpha > 0) {
      this.pulseRadius += 260 * dt;
      this.pulseAlpha = Math.max(0, this.pulseAlpha - 1.8 * dt);
    }
  }

  render(ctx) {
    // 1. Motion trail
    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const ratio = (i + 1) / this.trail.length;
      ctx.fillStyle = `rgba(255, 176, 0, ${t.alpha * 0.35})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, this.radius * 0.65 * ratio, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Movement & pulse particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = `rgba(255, 220, 120, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Expanding pulse ring
    if (this.pulseAlpha > 0) {
      ctx.strokeStyle = `rgba(255, 210, 90, ${this.pulseAlpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4. Player character body with smooth breathing & directional tilt
    const bob = Math.sin(this.animTime * 4) * 1.5;
    const speedRatio = Math.min(1, Math.hypot(this.vx, this.vy) / this.maxSpeed);

    ctx.save();
    ctx.translate(this.x, this.y + bob);

    // Outer aura
    ctx.shadowColor = '#ffb000';
    ctx.shadowBlur = 18;

    // Rotating orbital halo
    ctx.save();
    ctx.rotate(this.animTime * 2.2);
    ctx.strokeStyle = 'rgba(255, 210, 100, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 4, Math.PI, Math.PI * 1.75);
    ctx.stroke();
    ctx.restore();

    // Directional stretch
    ctx.rotate(this.facingAngle);
    ctx.scale(1 + speedRatio * 0.14, 1 - speedRatio * 0.08);

    // Main amber shell
    const grad = ctx.createRadialGradient(2, 0, 2, 0, 0, this.radius);
    grad.addColorStop(0, '#fff7d6');
    grad.addColorStop(0.45, '#ffc83d');
    grad.addColorStop(1, '#e07800');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp dark-amber rim for high contrast
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff2b2';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Forward visor / directional chevron
    ctx.fillStyle = '#3b1c00';
    ctx.beginPath();
    ctx.moveTo(this.radius * 0.65, 0);
    ctx.lineTo(this.radius * 0.15, -5);
    ctx.lineTo(this.radius * 0.28, 0);
    ctx.lineTo(this.radius * 0.15, 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
