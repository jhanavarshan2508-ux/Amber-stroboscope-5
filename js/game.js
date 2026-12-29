import { CavernEnvironment } from './environment.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;

    this.state = 'TITLE'; // TITLE | PLAYING | PAUSED
    this.keys = new Set();
    this.elapsed = 0;
    this.strobePhase = 0;
    this.environment = new CavernEnvironment(this.width, this.height);

    this.player = {
      x: this.width / 2,
      y: this.height / 2,
      radius: 14,
      speed: 260,
      pulseRadius: 0,
      pulseAlpha: 0
    };
  }

  handleKeyDown(code) {
    this.keys.add(code);

    if (this.state === 'TITLE' && (code === 'Space' || code === 'Enter')) {
      this.state = 'PLAYING';
      return;
    }

    if (code === 'KeyP' && (this.state === 'PLAYING' || this.state === 'PAUSED')) {
      this.state = this.state === 'PLAYING' ? 'PAUSED' : 'PLAYING';
      return;
    }

    if (this.state === 'PLAYING' && code === 'Space') {
      this.triggerPulse();
    }
  }

  handleKeyUp(code) {
    this.keys.delete(code);
  }

  triggerPulse() {
    this.player.pulseRadius = this.player.radius;
    this.player.pulseAlpha = 1;
  }

  update(dt) {
    this.elapsed += dt;
    this.strobePhase = (Math.sin(this.elapsed * 4) + 1) * 0.5;
    this.environment.update(dt);

    if (this.state !== 'PLAYING') {
      return;
    }

    let dx = 0;
    let dy = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }

    this.player.x = Math.max(
      24 + this.player.radius,
      Math.min(this.width - 24 - this.player.radius, this.player.x + dx * this.player.speed * dt)
    );
    this.player.y = Math.max(
      56 + this.player.radius,
      Math.min(514 - this.player.radius, this.player.y + dy * this.player.speed * dt)
    );

    if (this.player.pulseAlpha > 0) {
      this.player.pulseRadius += 240 * dt;
      this.player.pulseAlpha = Math.max(0, this.player.pulseAlpha - 1.8 * dt);
    }
  }

  render() {
    const ctx = this.ctx;
    this.environment.render(ctx, this.strobePhase, this.elapsed);

    // Player pulse ring
    if (this.player.pulseAlpha > 0) {
      ctx.strokeStyle = `rgba(255, 176, 0, ${this.player.pulseAlpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.player.x, this.player.y, this.player.pulseRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player core
    ctx.fillStyle = '#ffb000';
    ctx.shadowColor = '#ff8c00';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(this.player.x, this.player.y, this.player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (this.state === 'TITLE') {
      this.renderOverlay('AMBER STROBOSCOPE', 'PRESS SPACE OR ENTER TO START');
    } else if (this.state === 'PAUSED') {
      this.renderOverlay('PAUSED', 'PRESS P TO RESUME');
    }
  }

  renderOverlay(title, subtitle) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(9, 6, 2, 0.72)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffb000';
    ctx.font = 'bold 36px "Courier New", monospace';
    ctx.fillText(title, this.width / 2, this.height / 2 - 12);

    ctx.fillStyle = '#a67c37';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText(subtitle, this.width / 2, this.height / 2 + 24);
  }
}
