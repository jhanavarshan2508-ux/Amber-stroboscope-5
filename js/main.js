import { Game } from './game.js';

const canvas = document.getElementById('gameCanvas');
const game = new Game(canvas);

function getCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height
  };
}

window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  game.handleKeyDown(event.code);
});

window.addEventListener('keyup', (event) => {
  game.handleKeyUp(event.code);
});

window.addEventListener('blur', () => {
  game.clearInputs();
});

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = getCanvasCoords(event);
  game.handleMouseMove(x, y);
});

canvas.addEventListener('mousedown', (event) => {
  const { x, y } = getCanvasCoords(event);
  game.handleMouseDown(event.button, x, y);
});

window.addEventListener('mouseup', (event) => {
  game.handleMouseUp(event.button);
});

canvas.addEventListener('contextmenu', (event) => {
  event.preventDefault();
});

let lastTime = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  game.update(dt);
  game.render();

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
