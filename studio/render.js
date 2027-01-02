const knob = (key, label, min, max, step, value) => ({key, label, min, max, step, value});
const tint = (key, label, value) => ({key, label, value, color: true});
import {geometryFields, drawGeometry} from './geometry.js';
import {plotFields, drawPlot} from './plot.js';
import {modulated} from './modulation.js';
import {animatedParams} from './animation.js';
import {mediaFrame} from './media.js';

export function inputs(type) {
  if (['blend','mask','displace'].includes(type)) return 2;
  return ['feedback','mirror','kaleidoscope','threshold','chroma','blur','invert',
          'pixelate','transform','levels','output'].includes(type) ? 1 : 0;
}

export const schema = {
  geometry: geometryFields, plot: plotFields,
  image: [], video: [], camera: [], audio: [],
  text: [
    {key:'text', label:'Text', value:'Vizmancer', text:true, maxLength:256},
    knob('size','Height',0.02,1,0.01,0.26),
    tint('color','Ink','#c8fff0'), tint('background','Background','#101124')
  ],
  shape: [
    knob('sides','Sides',3,96,1,6), knob('radius','Radius',0.01,1,0.01,0.42),
    knob('angle','Angle',-180,180,1,0), knob('speed','Rotation °/s',-180,180,1,18),
    tint('color','Fill','#ffffff'), tint('background','Background','#000000')
  ],
  stripes: [
    knob('count','Bands',1,128,1,12), knob('angle','Angle',-180,180,1,24),
    knob('speed','Cycles/s',-4,4,0.01,0.6),
    tint('low','Dark','#1b133e'), tint('high','Light','#ff9473')
  ],
  feedback: [
    knob('decay','Persistence',0,0.99,0.01,0.88), knob('zoom','Zoom',0.8,1.2,0.001,1.03),
    knob('angle','Turn per frame',-30,30,0.1,1.5)
  ],
  mirror: [knob('axis','Horizontal / vertical / both',0,2,1,0)],
  kaleidoscope: [
    knob('segments','Pairs',2,24,1,6), knob('angle','Angle',-180,180,1,0),
    knob('speed','Rotation °/s',-180,180,1,6)
  ],
  threshold: [knob('cutoff','Cutoff',0,1,0.01,0.5)],
  chroma: [tint('color','Key color','#00ff00'), knob('tolerance','Tolerance',0,1,0.01,0.24)],
  mask: [knob('invert','Invert',0,1,1,0)],
  displace: [knob('x','Horizontal',-1,1,0.001,0.07),knob('y','Vertical',-1,1,0.001,0.05)],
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

function settings(node, time) {
  const p = {};
  if (!Object.hasOwn(schema, node.type)) return p;
  const params = modulated(node, animatedParams(node, time), time, schema[node.type]);
  for (const field of schema[node.type]) {
    const v = params?.[field.key] ?? field.value;
    if (field.text) p[field.key] = typeof v === 'string' ? v.slice(0,field.maxLength) : field.value;
    else if (field.color) p[field.key] = /^#[0-9a-f]{6}$/i.test(v) ? v : field.value;
    else {
      const value = Number.isFinite(+v) ? Math.max(field.min, Math.min(field.max, +v)) : field.value;
      p[field.key] = field.step === 1 ? Math.round(value) : value;
    }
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
const previous = new WeakMap();

function filterPixels(ctx, type, p, second) {
  const {width:w, height:h} = ctx.canvas;
  const frame = ctx.getImageData(0, 0, w, h);
  const pixels = frame.data;
  if (type === 'mask' || type === 'displace') {
    if (!second) return;
    const map = second.getContext('2d').getImageData(0,0,second.width,second.height).data;
    let out = buffers.get(ctx);
    if (type==='displace' && (!out || out.width !== w || out.height !== h)) {
      out = ctx.createImageData(w,h);
      buffers.set(ctx,out);
    }
    for (let y=0; y<h; y++) {
      const row = Math.floor(y*second.height/h)*second.width;
      for (let x=0; x<w; x++) {
        const m = 4*(row+Math.floor(x*second.width/w));
        if (type==='mask') {
          const luma = (0.2126*map[m]+0.7152*map[m+1]+0.0722*map[m+2])*map[m+3]/65025;
          pixels[4*(y*w+x)+3] *= p.invert ? 1-luma : luma;
          continue;
        }
        const u = Math.max(0,Math.min(w-1,x+Math.round((map[m]-128)*w*p.x/128)));
        const v = Math.max(0,Math.min(h-1,y+Math.round((map[m+1]-128)*h*p.y/128)));
        const a = 4*(y*w+x), b = 4*(v*w+u);
        for (let c=0; c<4; c++) out.data[a+c]=pixels[b+c];
      }
    }
    ctx.putImageData(type==='mask' ? frame : out,0,0);
    return;
  }
  const key = p.color?.slice(1).match(/../g).map(c=>parseInt(c,16));
  const tolerance = (255*p.tolerance)**2*3;
  for (let i=0; i<pixels.length; i+=4) {
    const r=pixels[i], g=pixels[i+1], b=pixels[i+2];
    if (type==='chroma') {
      if ((r-key[0])**2+(g-key[1])**2+(b-key[2])**2 <= tolerance) pixels[i+3]=0;
    } else {
      pixels[i]=pixels[i+1]=pixels[i+2]=(0.2126*r+0.7152*g+0.0722*b >= p.cutoff*255) ? 255 : 0;
    }
  }
  ctx.putImageData(frame,0,0);
}

function paint(ctx, node, p, time, first, second) {
  const type = node.type;
  const {width:w, height:h} = ctx.canvas;
  const angle = ((p.angle || 0) + time * (p.speed || 0)) * Math.PI / 180;
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  const draw = source => { if (source) ctx.drawImage(source, 0, 0, w, h); };
  switch (type) {
    case 'geometry': drawGeometry(ctx,p,time); break;
    case 'plot': drawPlot(ctx,p,time); break;
    case 'image': case 'video': case 'camera': case 'audio':
      draw(mediaFrame(node));
      break;
    case 'text':
      ctx.fillStyle = p.background;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = p.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 '+Math.round(p.size*h)+'px system-ui';
      ctx.fillText(p.text,w/2,h/2,w*0.95);
      break;
    case 'shape': {
      ctx.fillStyle = p.background;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const radius = p.radius*Math.min(w,h);
      for (let i=0; i<p.sides; i++) {
        const a = angle + 2*Math.PI*i/p.sides;
        ctx.lineTo(w/2+radius*Math.sin(a),h/2-radius*Math.cos(a));
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'stripes': {
      ctx.fillStyle = p.low;
      ctx.fillRect(0,0,w,h);
      ctx.translate(w/2,h/2);
      ctx.rotate(p.angle*Math.PI/180);
      ctx.fillStyle = p.high;
      const radius = Math.hypot(w,h)/2;
      const step = w/p.count;
      for (let x=-radius-2*step+(time*p.speed%1)*step; x<radius; x+=step) {
        ctx.fillRect(x,-radius,step/2,2*radius);
      }
      break;
    }
    case 'mirror':
      if (first) {
        const nx = p.axis===1 ? 1 : 2, ny = p.axis===0 ? 1 : 2;
        for (let i=0; i<nx; i++) for (let j=0; j<ny; j++) {
          ctx.save();
          ctx.translate(i*w,j*h);
          ctx.scale(i ? -1 : 1,j ? -1 : 1);
          ctx.drawImage(first,0,0,first.width/nx,first.height/ny,0,0,w/nx,h/ny);
          ctx.restore();
        }
      }
      break;
    case 'kaleidoscope':
      if (first) {
        ctx.translate(w/2,h/2);
        const radius = Math.hypot(w,h)/2+1, wedge = Math.PI/p.segments;
        for (let i=0; i<p.segments; i++) for (const flip of [1,-1]) {
          ctx.save();
          ctx.rotate(2*i*wedge);
          ctx.scale(1,flip);
          ctx.beginPath();
          ctx.moveTo(0,0);
          ctx.arc(0,0,radius,-0.002,wedge+0.002);
          ctx.closePath();
          ctx.clip();
          ctx.rotate(angle);
          ctx.drawImage(first,-radius,-radius,2*radius,2*radius);
          ctx.restore();
        }
      }
      break;
    case 'feedback': {
      let state = previous.get(node);
      if (!state || state.canvas.width!==w || state.canvas.height!==h) {
        const canvas = document.createElement('canvas');
        canvas.width=w; canvas.height=h;
        state={canvas, time:-Infinity};
        previous.set(node,state);
      }
      draw(first);
      if (first && time>state.time && time-state.time<0.5) {
        ctx.translate(w/2,h/2);
        ctx.rotate(angle);
        ctx.scale(p.zoom,p.zoom);
        ctx.globalAlpha=p.decay;
        ctx.drawImage(state.canvas,-w/2,-h/2);
      }
      const next = state.canvas.getContext('2d');
      next.globalCompositeOperation='copy';
      next.drawImage(ctx.canvas,0,0);
      state.time=time;
      break;
    }
    case 'mask': case 'displace': case 'threshold': case 'chroma':
      draw(first);
      if (first) filterPixels(ctx,type,p,second);
      break;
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
const receipts = new WeakMap();
const live = new Set(['image','video','audio','camera','feedback']);
let revision = 0;
export function render(model, canvas, timeSeconds = 0) {
  if (!canvas.width || !canvas.height) return;
  let pool = pools.get(canvas);
  if (!pool) pools.set(canvas, pool = new Map());
  const nodes = new Map(model.nodes.map(n => [String(n.id), n]));
  for (const id of pool.keys()) if (!nodes.has(id)) pool.delete(id);
  const connections = new Map();
  for (const edge of model.edges) {
    const to = String(edge.to);
    if (!connections.has(to)) connections.set(to, new Map());
    connections.get(to).set(Number(edge.port), String(edge.from));
  }
  const frames = new Map();
  function visit(id) {
    if (!nodes.has(id)) return null;
    if (frames.has(id)) return frames.get(id);
    frames.set(id, null); // Break feedback edges without reading the previous frame.
    const node = nodes.get(id);
    const ports = connections.get(id);
    const first = visit(ports?.get(0));
    if (node.bypass && inputs(node.type)) {
      frames.set(id,first);
      previous.delete(node);
      return first;
    }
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
    const params = settings(node,timeSeconds);
    const key = JSON.stringify([node.type,w,h,params,receipts.get(first)?.revision,receipts.get(second)?.revision]);
    if (live.has(node.type) || params.speed || receipts.get(frame)?.key !== key) {
      paint(frame.getContext('2d'), node, params, timeSeconds, first, second);
      receipts.set(frame, {key,revision: ++revision});
    }
    frames.set(id, frame);
    return frame;
  }
  function display(target, id) {
    const ctx = target.getContext('2d');
    const source = visit(id);
    ctx.clearRect(0, 0, target.width, target.height);
    if (source) ctx.drawImage(source, 0, 0, target.width, target.height);
  }
  const output = model.nodes.find(n => n.type === 'output');
  const viewer = model.viewer == null ? null : nodes.get(String(model.viewer));
  display(canvas, String(viewer?.id ?? output?.id ?? model.selected ?? model.nodes.at(-1)?.id));
  for (const thumb of document.querySelectorAll('canvas[data-node]')) {
    if (thumb !== canvas) display(thumb, thumb.dataset.node);
  }
}
