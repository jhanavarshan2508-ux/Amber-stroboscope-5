import { CavernEnvironment } from './environment.js';
import { Player } from './player.js';
import { StroboscopeMechanism } from './stroboscope.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;

    this.state = 'TITLE'; // TITLE | PLAYING | PAUSED
    this.keys = new Set();
    this.mouse = { x: this.width / 2, y: this.height / 2, active: false, down: false };
    this.elapsed = 0;
    this.strobePhase = 0;
    this.environment = new CavernEnvironment(this.width, this.height);
    this.stroboscope = new StroboscopeMechanism(this.width, this.height);
    this.bounds = { left: 24, right: this.width - 24, top: 56, bottom: 514 };
    this.player = new Player(this.width / 2, this.height / 2);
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

  clearInputs() {
    this.keys.clear();
    this.mouse.down = false;
  }

  handleMouseMove(x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.active = true;
  }

  handleMouseDown(button, x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
    this.mouse.active = true;

    if (this.state === 'TITLE' && button === 0) {
      this.state = 'PLAYING';
      return;
    }

    if (this.state !== 'PLAYING') {
      return;
    }

    if (button === 0) {
      this.mouse.down = true;
      this.triggerPulse();
    } else if (button === 2) {
      this.mouse.down = true;
    }
  }

  handleMouseUp(button) {
    if (button === 0 || button === 2) {
      this.mouse.down = false;
    }
  }

  triggerPulse() {
    this.player.triggerPulse();
  }

  update(dt) {
    this.elapsed += dt;
    this.strobePhase = (Math.sin(this.elapsed * 4) + 1) * 0.5;
    this.environment.update(dt);
    this.stroboscope.update(dt);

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
    } else if (dx === 0 && dy === 0 && this.mouse.down) {
      const mdx = this.mouse.x - this.player.x;
      const mdy = this.mouse.y - this.player.y;
      const dist = Math.hypot(mdx, mdy);
      if (dist > 8) {
        dx = mdx / dist;
        dy = mdy / dist;
      }
    }

    this.player.update(dt, dx, dy, this.bounds);

    if (dx === 0 && dy === 0 && this.mouse.active) {
      this.player.facingAngle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);
    }
  }

  render() {
    const ctx = this.ctx;
    this.environment.render(ctx, this.strobePhase, this.elapsed);
    this.stroboscope.render(ctx, this.strobePhase);
    this.player.render(ctx);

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
