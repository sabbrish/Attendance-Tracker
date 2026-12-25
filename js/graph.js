// Mesh "mountain" graph on canvas. Green = present, red = absent. Follows the pointer.
const GREEN = '#00b33c', RED = '#e8262d';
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
    // height is stretched between the lowest and highest value so changes are easy to see
    const y = i => {
      const lift = mouse === null ? 0 : 26 * Math.exp(-(((x(i) - mouse) / 40) ** 2));
      return base - 25 - (values[i] - low) / range * (base - 85) - lift;
    };

    for (let i = 1; i < points.length; i++) {
      const colour = points[i].ok ? GREEN : RED;
      const x0 = x(i - 1), x1 = x(i), y0 = y(i - 1), y1 = y(i);
      c.save();
      c.beginPath();
      c.moveTo(x0, base); c.lineTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1, base);
      c.clip();
      const fade = c.createLinearGradient(0, Math.min(y0, y1), 0, base);
      fade.addColorStop(0, colour + 'aa'); fade.addColorStop(1, colour + '18');
      c.fillStyle = fade; c.fillRect(x0, 0, x1 - x0, base);
      // perspective mesh: rows fan out from the left, columns widen to the right
      c.strokeStyle = colour; c.lineWidth = 0.8; c.beginPath();
      for (let k = 1; k <= 24; k++) { c.moveTo(-W * 0.25, base); c.lineTo(W, base - k * H / 18); }
      for (let gx = pad, step = 5; gx < W; gx += step, step *= 1.04) { c.moveTo(gx, 0); c.lineTo(gx, base); }
      c.stroke();
      c.restore();

      c.strokeStyle = colour; c.lineWidth = 3; c.lineCap = 'round';
      c.shadowColor = colour; c.shadowBlur = 14;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      // light rays rising from each peak
      if (y1 < y0 && (i === points.length - 1 || y(i + 1) >= y1)) {
        const ray = c.createLinearGradient(0, y1 - 45, 0, y1);
        ray.addColorStop(0, colour + '00'); ray.addColorStop(1, colour);
        c.fillStyle = ray;
        for (let r = -12; r <= 12; r += 6) c.fillRect(x1 + r, y1 - 45 + Math.abs(r), 1.5, 45 - Math.abs(r));
      }
      c.shadowBlur = 0;
    }

    let n = points.length - 1;
    if (mouse !== null) {
      n = Math.max(0, Math.min(n, Math.round((mouse - pad) / (W - 2 * pad) * n)));
      c.strokeStyle = '#888'; c.lineWidth = 1; c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(x(n), 0); c.lineTo(x(n), base); c.stroke(); c.setLineDash([]);
      c.fillStyle = points[n].ok ? GREEN : RED;
      c.beginPath(); c.arc(x(n), y(n), 6, 0, Math.PI * 2); c.fill();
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
