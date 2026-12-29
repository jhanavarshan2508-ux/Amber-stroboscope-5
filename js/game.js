import { AmberDripManager } from './amberDrips.js';
import { SoundFX } from './audio.js';
import { CavernEnvironment } from './environment.js';
import { GearField } from './gears.js';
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
    this.gears = new GearField();
    this.stroboscope = new StroboscopeMechanism(this.width, this.height);
    this.bounds = { left: 24, right: this.width - 24, top: 56, bottom: 514 };
    this.amberDrips = new AmberDripManager(this.bounds);
    this.sfx = new SoundFX();
    this.player = new Player(this.width / 2, this.height / 2);
    this.flashes = [];
    this.popups = [];
    this.score = 0;
    this.currentLevel = 1;
    this.flashEnergy = 100;
    this.maxFlashEnergy = 100;
    this.hp = 3;
    this.invulnTimer = 0;
    this.trapTimer = 0;
    this.tutorial = { moved: false, flashedNode: false, usedGap: false };
    this.actionCount = 0;
    this.gravityEffectTimer = 0;
    this.gravityIndex = 0; // 0: Down, 1: Left, 2: Up, 3: Right (90° CW each step)
    this.gravityDirs = [
      { x: 0, y: 1, label: '↓' },
      { x: -1, y: 0, label: '←' },
      { x: 0, y: -1, label: '↑' },
      { x: 1, y: 0, label: '→' }
    ];
  }

  restart() {
    this.hp = 3;
    this.score = 0;
    this.currentLevel = 1;
    this.gears.setLevel(1);
    this.stroboscope.setLevel(1);
    this.flashEnergy = 100;
    this.actionCount = 0;
    this.gravityIndex = 0;
    this.gravityEffectTimer = 0;
    this.invulnTimer = 0;
    this.trapTimer = 0;
    this.tutorial = { moved: false, flashedNode: false, usedGap: false };
    this.flashes = [];
    this.popups = [];
    this.amberDrips.reset();
    this.tutorial = { moved: false, flashedNode: false, usedGap: false };
    this.player = new Player(this.width / 2, this.height / 2);
    this.state = 'PLAYING';
  }

  getGravity() {
    return this.gravityDirs[this.gravityIndex];
  }

  handleKeyDown(code) {
    this.keys.add(code);

    if (this.state === 'TITLE' && (code === 'Space' || code === 'Enter')) {
      this.state = 'PLAYING';
      return;
    }

    // Instant restart with R from any state
    if (code === 'KeyR' && this.state !== 'TITLE') {
      this.restart();
      return;
    }

    if (this.state === 'GAME_OVER' && (code === 'Enter' || code === 'Space')) {
      this.restart();
      return;
    }

    if (this.state === 'VICTORY' && (code === 'KeyR' || code === 'Enter' || code === 'Space')) {
      this.restart();
      return;
    }

    if (this.state === 'LEVEL_COMPLETE' && (code === 'Space' || code === 'Enter')) {
      this.currentLevel = 2;
      this.gears.setLevel(2);
      this.stroboscope.setLevel(2);
      this.amberDrips.reset();
      this.hp = Math.min(3, this.hp + 1);
      this.flashEnergy = 100;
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
    if (this.flashEnergy < 20) {
      return;
    }
    this.flashEnergy = Math.max(0, this.flashEnergy - 20);
    this.player.triggerPulse();
    this.sfx.playFlash();
    this.actionCount += 1;
    const rotEvery = this.currentLevel >= 2 ? 3 : 5;
    if (this.actionCount % rotEvery === 0) {
      this.gravityIndex = (this.gravityIndex + 1) % 4;
      this.gravityEffectTimer = 1.1;
      this.sfx.playGravityShift();
    }

    const angle = this.mouse.active
      ? Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x)
      : this.player.facingAngle;

    const speed = 520;
    this.flashes.push({
      x: this.player.x + Math.cos(angle) * (this.player.radius + 4),
      y: this.player.y + Math.sin(angle) * (this.player.radius + 4),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 6,
      life: 1.6
    });
  }

  update(dt) {
    this.elapsed += dt;
    this.strobePhase = (Math.sin(this.elapsed * 4) + 1) * 0.5;
    this.environment.update(dt);
    this.gears.update(dt);
    this.stroboscope.update(dt);

    // Victory & Level Complete conditions
    if (this.currentLevel === 1 && this.score >= 1000) {
      this.state = 'LEVEL_COMPLETE';
      this.sfx.playVictory();
      return;
    }
    if (this.currentLevel === 2 && this.score >= 2500) {
      this.state = 'VICTORY';
      this.sfx.playVictory();
      return;
    }

    if (this.currentLevel >= 2) {
      this.amberDrips.update(dt, this.currentLevel);
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.trapTimer > 0) this.trapTimer = Math.max(0, this.trapTimer - dt);
    this.flashEnergy = Math.min(this.maxFlashEnergy, this.flashEnergy + 22 * dt);

    if (this.gravityEffectTimer > 0) {
      this.gravityEffectTimer = Math.max(0, this.gravityEffectTimer - dt);
    }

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

    if (dx !== 0 || dy !== 0) {
      this.tutorial.moved = true;
    }

    const moveScale = this.trapTimer > 0 ? 0.35 : 1.0;
    this.player.update(dt, dx * moveScale, dy * moveScale, this.bounds, this.getGravity());
    if (this.gears.resolvePlayerCollision(this.player)) {
      this.tutorial.usedGap = true;
    }

    if (this.currentLevel >= 2 && this.amberDrips.resolvePlayerCollision(this.player) && this.invulnTimer <= 0) {
      this.hp = Math.max(0, this.hp - 1);
      this.invulnTimer = 1.2;
      this.trapTimer = 0.8;
      this.sfx.playDamage();
      if (this.hp <= 0) {
        this.state = 'GAME_OVER';
      }
    }

    // Update floating score popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y -= 36 * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this.popups.splice(i, 1);
      }
    }

    if (dx === 0 && dy === 0 && this.mouse.active) {
      this.player.facingAngle = Math.atan2(this.mouse.y - this.player.y, this.mouse.x - this.player.x);
    }

    // Update flash projectiles and check stroboscope node hits
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;

      const hitNode = this.stroboscope.checkFlashHit(f.x, f.y, f.radius);
      if (hitNode) {
        this.tutorial.flashedNode = true;
        this.gears.freezeAtSafeGaps(this.currentLevel >= 2 ? 2.4 : 3.5);
        const pts = this.stroboscope.isBothActivated() ? 250 : 100;
        this.score += pts;
        this.sfx.playNodeHit();
        this.popups.push({ x: hitNode.x, y: hitNode.y - 24, text: `+${pts}`, life: 0.9 });
        this.flashes.splice(i, 1);
        continue;
      }

      if (
        f.life <= 0 ||
        f.x < this.bounds.left ||
        f.x > this.bounds.right ||
        f.y < this.bounds.top ||
        f.y > this.bounds.bottom
      ) {
        this.flashes.splice(i, 1);
      }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.save();

    // Subtle screen shake during initial gravity shift
    if (this.gravityEffectTimer > 0.7) {
      const intensity = ((this.gravityEffectTimer - 0.7) / 0.4) * 6;
      ctx.translate((Math.random() - 0.5) * intensity, (Math.random() - 0.5) * intensity);
    }

    const level = this.currentLevel;
    this.environment.render(ctx, this.strobePhase, this.elapsed);
    this.gears.render(ctx);
    this.stroboscope.render(ctx, this.strobePhase);
    if (level >= 2) {
      this.amberDrips.render(ctx);
    }
    this.renderFlashes(ctx);
    this.renderPopups(ctx);
    if (this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 12) % 2 === 0) {
      this.player.render(ctx);
    }
    this.renderGravityEffect(ctx);
    this.renderHUD(ctx);
    if (level === 1 && this.state === 'PLAYING') {
      this.renderTutorial(ctx);
    }

    ctx.restore();

    if (this.state === 'TITLE') {
      this.renderOverlay('AMBER STROBOSCOPE', 'PRESS SPACE OR ENTER TO START');
    } else if (this.state === 'PAUSED') {
      this.renderOverlay('PAUSED', 'PRESS P TO RESUME');
    } else if (this.state === 'LEVEL_COMPLETE') {
      this.renderEndOverlay('LEVEL 1 COMPLETE!', `SCORE: ${this.score}  |  PRESS SPACE FOR LEVEL 2`, '#7cff8a');
    } else if (this.state === 'VICTORY') {
      this.renderEndOverlay('CAVERN CONQUERED!', `FINAL SCORE: ${this.score}  |  PRESS R OR SPACE TO PLAY AGAIN`, '#ffd269');
    } else if (this.state === 'GAME_OVER') {
      this.renderEndOverlay('TRAPPED IN AMBER', `SCORE: ${this.score}  |  PRESS R OR SPACE TO RESTART`, '#ff6b4a');
    }
  }

  renderEndOverlay(title, subtitle, accentColor) {
    const ctx = this.ctx;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5);

    ctx.fillStyle = 'rgba(9, 6, 2, 0.8)';
    ctx.fillRect(0, 0, this.width, this.height);

    // Animated radial burst ring
    ctx.save();
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.25 + pulse * 0.35;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.width / 2, this.height / 2, 130 + pulse * 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 36px "Courier New", monospace';
    ctx.fillText(title, this.width / 2, this.height / 2 - 14);

    ctx.fillStyle = '#d6b478';
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText(subtitle, this.width / 2, this.height / 2 + 24);
  }

  renderTutorial(ctx) {
    let tip = '1/5 MOVEMENT: Use WASD / Arrows (or Hold Click) to move';
    if (this.actionCount >= 5) {
      tip = '5/5 GRAVITY SHIFTED 90° CW! Reach 1000 score to unlock Level 2';
    } else if (this.tutorial.usedGap) {
      tip = '5/5 GRAVITY SHIFTS: Every 5th flash rotates gravity 90° CW!';
    } else if (this.gears.freezeTimer > 0) {
      tip = '3-4/5 GEARS FROZEN! Cross through the green SAFE BOARDING GAPS';
    } else if (this.tutorial.flashedNode) {
      tip = '4/5 BOARDING GAPS: Flash a node again & cross a green gear gap';
    } else if (this.tutorial.moved) {
      tip = '2/5 FLASH SHUTTER DISCS: Press SPACE or Click toward a stroboscope node';
    }

    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 2, 0.78)';
    ctx.fillRect(40, this.height - 34, this.width - 80, 24);
    ctx.strokeStyle = 'rgba(255, 176, 0, 0.35)';
    ctx.strokeRect(40, this.height - 34, this.width - 80, 24);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillStyle = '#ffd269';
    ctx.fillText(tip, this.width / 2, this.height - 22);
    ctx.restore();
  }

  renderPopups(ctx) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px "Courier New", monospace';
    for (const p of this.popups) {
      ctx.globalAlpha = Math.max(0, p.life / 0.9);
      ctx.fillStyle = '#fff0a8';
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
  }

  renderGravityEffect(ctx) {
    if (this.gravityEffectTimer <= 0) return;

    const alpha = Math.min(1, this.gravityEffectTimer / 1.1);
    const grav = this.getGravity();

    ctx.save();
    // Brief full-screen amber flash
    if (this.gravityEffectTimer > 0.85) {
      ctx.fillStyle = `rgba(255, 195, 70, ${(this.gravityEffectTimer - 0.85) * 1.2})`;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Highlight the new gravity wall/floor/ceiling edge
    ctx.fillStyle = `rgba(255, 176, 0, ${alpha * 0.28})`;
    if (grav.y > 0) ctx.fillRect(0, this.height - 28, this.width, 28);
    else if (grav.y < 0) ctx.fillRect(0, 0, this.width, 28);
    else if (grav.x < 0) ctx.fillRect(0, 0, 28, this.height);
    else if (grav.x > 0) ctx.fillRect(this.width - 28, 0, 28, this.height);

    // Center directional callout
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255, 240, 170, ${alpha})`;
    ctx.font = 'bold 28px "Courier New", monospace';
    ctx.shadowColor = '#ff8c00';
    ctx.shadowBlur = 12;
    ctx.fillText(`GRAVITY SHIFT ${grav.label}`, this.width / 2, this.height / 2 - 40);
    ctx.restore();
  }

  renderFlashes(ctx) {
    for (const f of this.flashes) {
      ctx.save();
      ctx.shadowColor = '#ffb000';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fff5c0';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  renderHUD(ctx) {
    ctx.save();

    // Clean top HUD bar
    ctx.fillStyle = 'rgba(10, 6, 2, 0.82)';
    ctx.fillRect(0, 0, this.width, 40);
    ctx.strokeStyle = 'rgba(255, 165, 0, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(this.width, 40);
    ctx.stroke();

    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.textBaseline = 'middle';
    const y = 20;

    // 1. Player Health
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff6b4a';
    ctx.fillText(`HP ${'♥'.repeat(this.hp)}${'♡'.repeat(3 - this.hp)}`, 16, y);

    // 2. Flash Energy bar
    ctx.fillStyle = '#ffb000';
    ctx.fillText('FLASH', 112, y);
    ctx.strokeStyle = '#7a4b00';
    ctx.strokeRect(160, 13, 74, 14);
    const energyRatio = this.flashEnergy / this.maxFlashEnergy;
    ctx.fillStyle = energyRatio >= 0.2 ? '#ffb000' : '#ff5533';
    ctx.fillRect(162, 15, 70 * energyRatio, 10);

    // 3. Gear Status
    const isFrozen = this.gears.freezeTimer > 0;
    ctx.fillStyle = isFrozen ? '#7cff8a' : '#ff9d1c';
    const gearText = isFrozen
      ? `GEARS: FROZEN ${this.gears.freezeTimer.toFixed(1)}s`
      : 'GEARS: SPINNING';
    ctx.fillText(gearText, 250, y);

    // 4. Current Gravity Direction
    const grav = this.getGravity();
    ctx.fillStyle = '#ffd269';
    ctx.fillText(`GRAV ${grav.label}`, 435, y);

    // 5. Action Counter (toward next 90° CW rotation)
    const rotEvery = this.currentLevel >= 2 ? 3 : 5;
    const cycleActions = this.actionCount % rotEvery;
    ctx.fillStyle = '#a67c37';
    ctx.fillText(`ACT ${cycleActions}/${rotEvery}`, 515, y);

    // 6. Level Progress
    const level = Math.floor(this.score / 1000) + 1;
    const lvlRatio = (this.score % 1000) / 1000;
    ctx.fillStyle = '#ffb000';
    ctx.fillText(`LVL ${level}`, 605, y);
    ctx.strokeStyle = '#7a4b00';
    ctx.strokeRect(658, 13, 124, 14);
    ctx.fillStyle = '#ffd269';
    ctx.fillRect(660, 15, 120 * lvlRatio, 10);

    ctx.restore();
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
