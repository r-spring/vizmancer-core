export function mountScope(host, canvas) {
  const scope = document.createElement('canvas');
  scope.style.cssText = 'display:block;width:100%;height:92px;background:#0c1015;border-radius:4px';
  scope.setAttribute('role', 'img');
  scope.setAttribute('aria-label', 'RGB histogram, shadows to highlights');
  host.replaceChildren(scope);
  const ctx = scope.getContext('2d');
  const sample = document.createElement('canvas');
  sample.width = 160;
  sample.height = 90;
  const reader = sample.getContext('2d', {willReadFrequently:true});
  const bins = Array.from({length:3}, () => new Uint16Array(256));
  const colors = ['#ff5662', '#4fed9f', '#559dff'];
  let last = -Infinity;
  return function update() {
    const now = performance.now();
    if (now - last < 200 || !canvas.width || !canvas.height) return;
    last = now;
    const w = scope.clientWidth, h = scope.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(w * ratio), height = Math.round(h * ratio);
    if (scope.width !== width || scope.height !== height) {
      scope.width = width;
      scope.height = height;
    }
    reader.clearRect(0, 0, sample.width, sample.height);
    reader.drawImage(canvas, 0, 0, sample.width, sample.height);
    const pixels = reader.getImageData(0, 0, sample.width, sample.height).data;
    for (const channel of bins) channel.fill(0);
    let peak = 1;
    for (let i = 0; i < pixels.length; i += 4) {
      if (!pixels[i+3]) continue;
      for (let c = 0; c < 3; ++c) peak = Math.max(peak, ++bins[c][pixels[i+c]]);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const left = 8, right = w - 8, bottom = h - 18;
    ctx.strokeStyle = '#26303b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 4; ++i) {
      const x = left + (right - left) * i / 4;
      const y = 7 + (bottom - 7) * i / 4;
      ctx.moveTo(x, 7);
      ctx.lineTo(x, bottom);
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
    }
    ctx.stroke();
    ctx.font = '10px monospace';
    ctx.fillStyle = '#94a1b4';
    for (const [i, label] of ['0', '128', '255'].entries()) {
      ctx.textAlign = ['left', 'center', 'right'][i];
      ctx.fillText(label, left + (right - left) * i / 2, h - 5);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const scale = (bottom - 7) / Math.sqrt(peak);
    bins.forEach((channel, c) => {
      ctx.beginPath();
      for (let i = 0; i < 256; ++i) {
        const x = left + (right - left) * i / 255;
        const y = bottom - Math.sqrt(channel[i]) * scale;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = colors[c];
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.lineTo(right, bottom);
      ctx.lineTo(left, bottom);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, 7, 0, bottom);
      fill.addColorStop(0, colors[c] + '97');
      fill.addColorStop(1, colors[c] + '21');
      ctx.fillStyle = fill;
      ctx.fill();
    });
    ctx.restore();
  };
}
