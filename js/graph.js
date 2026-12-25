// Trading-style graph on canvas. Green = present, red = absent. Follows the pointer.
const GREEN = '#00b386', RED = '#e8262d';
const BG = '#ffffff';   // use '#000000' for the black look

export function drawGraph(canvas) {
  const points = JSON.parse(canvas.dataset.points);
  let mouse = null;

  function paint() {
    const W = canvas.clientWidth, H = canvas.clientHeight, dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const c = canvas.getContext('2d');
    c.scale(dpr, dpr);
    c.fillStyle = BG; c.fillRect(0, 0, W, H);

    const base = H - 26, pad = 8;
    const values = points.map(p => p.pct);
    const low = Math.min(...values), range = Math.max(...values) - low || 1;
    const x = i => pad + i * (W - 2 * pad) / (points.length - 1);
    const y = i => base - 25 - (values[i] - low) / range * (base - 95);
    const lift = px => mouse === null ? 0 : 24 * Math.exp(-(((px - mouse) / 35) ** 2));
    // fixed pseudo-random number, so the jagged line does not flicker on redraw
    const noise = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v) - 0.5; };

    c.strokeStyle = '#e3e8ee'; c.lineWidth = 1; c.beginPath();
    for (let gx = pad; gx < W; gx += 42) { c.moveTo(gx, 0); c.lineTo(gx, base); }
    for (let gy = base; gy > 0; gy -= 38) { c.moveTo(0, gy); c.lineTo(W, gy); }
    c.stroke();

    for (let i = 1; i < points.length; i++) {
      const colour = points[i].ok ? GREEN : RED;
      const x0 = x(i - 1), x1 = x(i), steps = Math.max(6, Math.round((x1 - x0) / 3));
      const path = [];
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, px = x0 + (x1 - x0) * t;
        const jag = k === 0 || k === steps ? 0 : noise(i * 100 + k) * 11;
        path.push([px, y(i - 1) + (y(i) - y(i - 1)) * t + jag - lift(px)]);
      }
      // thin vertical bars that fade away below the line
      path.forEach(([px, py], k) => {
        const end = Math.min(base, py + 110 + noise(i * 7 + k) * 60);
        const fade = c.createLinearGradient(0, py, 0, end);
        fade.addColorStop(0, colour + 'bb'); fade.addColorStop(1, colour + '00');
        c.fillStyle = fade; c.fillRect(px, py, 1.2, end - py);
      });
      // sparkle dots around the line
      c.fillStyle = colour + '66';
      for (let k = 0; k < 14; k++) {
        const px = x0 + (noise(i * 31 + k) + 0.5) * (x1 - x0);
        c.fillRect(px, (y(i - 1) + y(i)) / 2 + noise(i * 57 + k) * 130, 1.8, 1.8);
      }
      c.strokeStyle = colour; c.lineWidth = 2.2; c.lineJoin = 'round';
      c.shadowColor = colour; c.shadowBlur = 10;
      c.beginPath(); path.forEach(([px, py]) => c.lineTo(px, py)); c.stroke();
      c.shadowBlur = 0;
    }

    let n = points.length - 1;
    if (mouse !== null) {
      n = Math.max(0, Math.min(n, Math.round((mouse - pad) / (W - 2 * pad) * n)));
      c.strokeStyle = '#888'; c.lineWidth = 1; c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(x(n), 0); c.lineTo(x(n), base); c.stroke(); c.setLineDash([]);
      c.fillStyle = points[n].ok ? GREEN : RED;
      c.beginPath(); c.arc(x(n), y(n) - lift(x(n)), 6, 0, Math.PI * 2); c.fill();
    }
    const p = points[n];
    c.font = 'bold 13px sans-serif';
    c.fillStyle = p.ok ? GREEN : RED;
    c.fillText(`${p.date}  ${p.ok ? 'Present' : 'Absent'}  ${p.pct}%`, pad, 18);
    c.fillStyle = BG === '#000000' ? '#fff' : '#17264d';
    c.fillText(points[0].date.slice(5), pad, H - 8);
    c.textAlign = 'right'; c.fillText(points.at(-1).date.slice(5), W - pad, H - 8); c.textAlign = 'left';
  }

  const move = e => { mouse = e.clientX - canvas.getBoundingClientRect().left; paint(); };
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerdown', move);
  canvas.addEventListener('pointerleave', () => { mouse = null; paint(); });
  new ResizeObserver(paint).observe(canvas);
}
