const knob = (key, label, min, max, step, value) => ({key, label, min, max, step, value});
const tint = (key, label, value) => ({key, label, value, color: true});
export const schema = {
  noise: [
    knob('scale', 'Scale', 0.2, 12, 0.01, 2.2),
    knob('speed', 'Speed', -3, 3, 0.01, 0.46),
    knob('detail', 'Detail', 1, 6, 1, 4),
    tint('low', 'Shadows', '#10092f'), tint('high', 'Highlights', '#58ffcb')
  ],
  gradient: [
    knob('angle', 'Angle', -180, 180, 1, 36),
    knob('speed', 'Rotation °/s', -90, 90, 1, 9),
    tint('low', 'Start', '#ff6534'), tint('high', 'End', '#3116c9')
  ],
  color: [tint('color', 'Color', '#ff743e')],
  checker: [
    knob('columns', 'Columns', 2, 96, 1, 12),
    tint('low', 'Dark', '#16132e'), tint('high', 'Light', '#83e2de')
  ],
  blur: [knob('radius', 'Radius (px)', 0, 48, 0.5, 8)],
  invert: [knob('amount', 'Amount', 0, 1, 0.01, 1)],
  pixelate: [knob('size', 'Block size (px)', 1, 128, 1, 18)],
  transform: [
    knob('x', 'Translate X', -1, 1, 0.001, 0),
    knob('y', 'Translate Y', -1, 1, 0.001, 0),
    knob('scale', 'Zoom', 0.1, 5, 0.01, 1.35),
    knob('angle', 'Angle', -180, 180, 1, 0),
    knob('speed', 'Rotation °/s', -180, 180, 1, 7)
  ],
  blend: [
    knob('mix', 'Mix', 0, 1, 0.01, 0.58),
    knob('mode', 'Mode · normal / screen / multiply / overlay', 0, 3, 1, 3)
  ],
  levels: [
    knob('brightness', 'Brightness', 0, 3, 0.01, 1.1),
    knob('contrast', 'Contrast', 0, 3, 0.01, 1.18),
    knob('saturation', 'Saturation', 0, 4, 0.01, 1.25)
  ],
  output: []
};

function settings(node) {
  const p = {};
  if (!Object.hasOwn(schema, node.type)) return p;
  for (const field of schema[node.type]) {
    const v = node.params?.[field.key] ?? field.value;
    p[field.key] = field.color
      ? (/^#[0-9a-f]{6}$/i.test(v) ? v : field.value)
      : Number.isFinite(+v) ? Math.max(field.min, Math.min(field.max, +v)) : field.value;
  }
  return p;
}

// Periodic, deterministic noise. Smooth interpolation avoids jumps at lattice boundaries.
const field = new Float32Array(65536);
let seed = 2027;
for (let i = 0; i < field.length; ++i) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  field[i] = seed / 4294967296 - 0.5;
}
function sample(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let u = x - ix, v = y - iy;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const l = ix & 255, r = (ix + 1) & 255;
  const a = (iy & 255) << 8, b = ((iy + 1) & 255) << 8;
  return (field[a+l] * (1-u) + field[a+r] * u) * (1-v)
       + (field[b+l] * (1-u) + field[b+r] * u) * v;
}

const buffers = new WeakMap();
function clouds(ctx, p, time) {
  const {width:w, height:h} = ctx.canvas;
  let img = buffers.get(ctx);
  if (!img || img.width !== w || img.height !== h) {
    img = ctx.createImageData(w, h);
    buffers.set(ctx, img);
  }
  const rgb = hex => hex.slice(1).match(/../g).map(x => parseInt(x, 16));
  const lo = rgb(p.low), hi = rgb(p.high);
  const t = time * p.speed, scale = p.scale / h, layers = Math.round(p.detail);
  const data = img.data;
  let i = 0;
  for (let y = 0; y < h; ++y) {
    const v = (y - h/2) * scale;
    for (let x = 0; x < w; ++x) {
      const u = (x - w/2) * scale;
      let a = u + 1.45 * sample(u + t, v + 19) + 7;
      let b = v + 1.45 * sample(u + 8, v - t) - 0.35 * t;
      let sum = 0, amp = 1;
      for (let j = 0; j < layers; ++j) {
        sum += amp * sample(a, b);
        const next = 1.62 * a - 1.25 * b + t * 0.17;
        b = 1.25 * a + 1.62 * b + 5;
        a = next;
        amp *= 0.48;
      }
      const f = Math.min(1, Math.max(0, 0.49 + sum * 1.35));
      for (let c = 0; c < 3; ++c) {
        const k = f * f * (3 - 2 * f);
        data[i++] = lo[c] + (hi[c] - lo[c]) * k;
      }
      data[i++] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

const downsample = new WeakMap();
function paint(ctx, type, p, time, first, second) {
  const {width:w, height:h} = ctx.canvas;
  const angle = ((p.angle || 0) + time * (p.speed || 0)) * Math.PI / 180;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  const draw = source => { if (source) ctx.drawImage(source, 0, 0, w, h); };
  switch (type) {
    case 'noise':
      clouds(ctx, p, time);
      break;
    case 'color':
      ctx.fillStyle = p.color;
      ctx.fillRect(0, 0, w, h);
      break;
    case 'checker': {
      const columns = Math.min(w, Math.round(p.columns));
      const side = w / columns;
      ctx.fillStyle = p.low;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = p.high;
      ctx.beginPath();
      for (let row = 0; row * side < h; ++row) {
        const y = Math.round(row * side);
        for (let col = row % 2; col < columns; col += 2) {
          const x = Math.round(col * side);
          ctx.rect(x, y, Math.round((col+1)*side)-x, Math.round((row+1)*side)-y);
        }
      }
      ctx.fill();
      break;
    }
    case 'blur':
      if (p.radius) ctx.filter = 'blur(' + p.radius + 'px)';
      draw(first);
      break;
    case 'invert':
      if (p.amount) ctx.filter = 'invert(' + p.amount + ')';
      draw(first);
      break;
    case 'pixelate': {
      if (!first || p.size <= 1) {
        draw(first);
        break;
      }
      let small = downsample.get(ctx);
      if (!small) downsample.set(ctx, small = document.createElement('canvas'));
      const cols = Math.max(1, Math.round(w / p.size));
      const rows = Math.max(1, Math.round(h / p.size));
      if (small.width !== cols || small.height !== rows) {
        small.width = cols;
        small.height = rows;
      }
      small.getContext('2d').drawImage(first, 0, 0, cols, rows);
      ctx.imageSmoothingEnabled = false;
      draw(small);
      break;
    }
    case 'gradient': {
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const radius = (Math.abs(dx)*w + Math.abs(dy)*h) / 2;
      const ramp = ctx.createLinearGradient(w/2-dx*radius, h/2-dy*radius, w/2+dx*radius, h/2+dy*radius);
      ramp.addColorStop(0, p.low);
      ramp.addColorStop(1, p.high);
      ctx.fillStyle = ramp;
      ctx.fillRect(0, 0, w, h);
      break;
    }
    case 'transform':
      if (first) {
        ctx.translate(w*(0.5+p.x), h*(0.5+p.y));
        ctx.rotate(angle);
        ctx.scale(p.scale, p.scale);
        ctx.drawImage(first, -w/2, -h/2, w, h);
      }
      break;
    case 'blend':
      draw(first || second);
      if (first && second) {
        ctx.globalCompositeOperation = ['source-over','screen','multiply','overlay'][Math.round(p.mode)];
        ctx.globalAlpha = p.mix;
        draw(second);
      }
      break;
    case 'levels':
      ctx.filter = 'brightness(' + p.brightness + ') contrast(' + p.contrast + ') saturate(' + p.saturation + ')';
      draw(first);
      break;
    case 'output':
      draw(first);
      break;
  }
  ctx.restore();
}

const pools = new WeakMap();
export function render(model, canvas, timeSeconds = 0) {
  if (!canvas.width || !canvas.height) return;
  let pool = pools.get(canvas);
  if (!pool) pools.set(canvas, pool = new Map());
  const nodes = new Map(model.nodes.map(n => [String(n.id), n]));
  for (const id of pool.keys()) if (!nodes.has(id)) pool.delete(id);
  const inputs = new Map();
  for (const edge of model.edges) {
    const to = String(edge.to);
    if (!inputs.has(to)) inputs.set(to, new Map());
    inputs.get(to).set(Number(edge.port), String(edge.from));
  }
  const frames = new Map();
  function visit(id) {
    if (!nodes.has(id)) return null;
    if (frames.has(id)) return frames.get(id);
    frames.set(id, null); // Break feedback edges without reading the previous frame.
    const node = nodes.get(id);
    const ports = inputs.get(id);
    const first = visit(ports?.get(0));
    const second = visit(ports?.get(1));
    let frame = pool.get(id);
    if (!frame) pool.set(id, frame = document.createElement('canvas'));
    const factor = Math.min(1, (node.type === 'noise' ? 384 : 1280) / canvas.width);
    const w = Math.max(1, Math.round(canvas.width * factor));
    const h = Math.max(1, Math.round(canvas.height * factor));
    if (frame.width !== w || frame.height !== h) {
      frame.width = w;
      frame.height = h;
    }
    paint(frame.getContext('2d'), node.type, settings(node), timeSeconds, first, second);
    frames.set(id, frame);
    return frame;
  }
  function display(target, id) {
    const ctx = target.getContext('2d');
    const source = visit(id);
    if (source) ctx.drawImage(source, 0, 0, target.width, target.height);
    else ctx.clearRect(0, 0, target.width, target.height);
  }
  const output = model.nodes.find(n => n.type === 'output');
  display(canvas, String(output?.id ?? model.selected ?? model.nodes.at(-1)?.id));
  for (const thumb of document.querySelectorAll('canvas[data-node]')) {
    if (thumb !== canvas) display(thumb, thumb.dataset.node);
  }
}
