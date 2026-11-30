// Keyboard + mouse input, polled once per frame.
export class Input {
  constructor(canvas) {
    this.keys = {};
    this.pressed = {};   // edge-triggered, cleared each frame by endFrame()
    this.mouse = { x: 0, y: 0, clicked: false, cx: 0, cy: 0 };
    this.canvas = canvas;
    addEventListener('keydown', (e) => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
      if (!this.keys[e.code]) this.pressed[e.code] = true;
      this.keys[e.code] = true;
    });
    addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.cx = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.cy = (e.clientY - r.top) * (canvas.height / r.height);
      this.mouse.clicked = true;
    });
    addEventListener('blur', () => { this.keys = {}; });
  }
  down(...codes) { return codes.some((c) => this.keys[c]); }
  hit(...codes) { return codes.some((c) => this.pressed[c]); }
  endFrame() { this.pressed = {}; this.mouse.clicked = false; }
  axis() {
    let x = 0, y = 0;
    if (this.down('KeyA', 'ArrowLeft')) x -= 1;
    if (this.down('KeyD', 'ArrowRight')) x += 1;
    if (this.down('KeyW', 'ArrowUp')) y -= 1;
    if (this.down('KeyS', 'ArrowDown')) y += 1;
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l, moving: x !== 0 || y !== 0 };
  }
}
