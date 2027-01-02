const sample = Array.from({length:64}, (_, i) => {
  const a = Math.PI * i / 32;
  return [Math.sin(a), Math.cos(a * 2) * .65, Math.sin(a * 4) * .3]
    .map(v => v.toFixed(3)).join(',');
}).join('\n');

export const plotFields = [
  {key:'data', label:'CSV / TSV', text:true, maxLength:8192, value:sample},
  {key:'speed', label:'Rows/s', min:-60, max:60, step:.1, value:8},
  {key:'width', label:'Line width', min:.5, max:12, step:.5, value:3},
  {key:'background', label:'Background', color:true, value:'#09131e'}
];

function parseTable(text) {
  const lines = text.split(/\r\n?|\n/).filter(line => line.trim());
  const delimiter = lines[0]?.includes('\t') ? '\t' : ',';
  const rows = [];
  let columns, low = Infinity, high = -Infinity;
  for (const [i, line] of lines.entries()) {
    const values = line.split(delimiter).map(cell => {
      const value = cell.trim().replace(/^"(.*)"$/, '$1').trim();
      return value ? Number(value) : NaN;
    });
    if (i === 0 && values.every(Number.isNaN)) continue;
    columns ??= values.length;
    if (columns !== values.length || !values.every(Number.isFinite)) {
      return {error:'Check numeric data on row ' + (i + 1)};
    }
    for (const value of values) {
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    rows.push(values);
  }
  if (rows.length < 2) return {error:'Paste at least two numeric rows'};
  const limit = Math.max(Math.abs(high), Math.abs(low)) || 1;
  const range = high / limit - low / limit;
  for (const row of rows) {
    for (let c = 0; c < columns; c++) {
      row[c] = range ? .9 - .8 * (row[c] / limit - low / limit) / range : .5;
    }
  }
  return {rows, columns};
}

const tables = new WeakMap();
const colors = ['#67ffd6','#ffad66','#ae96ff','#66baff','#ff7298'];

export function drawPlot(ctx, p, time) {
  const {width:w, height:h} = ctx.canvas;
  if (tables.get(ctx)?.text !== p.data) {
    tables.set(ctx, {text:p.data, ...parseTable(p.data)});
  }
  const {rows, columns, error} = tables.get(ctx);
  ctx.save();
  ctx.fillStyle = p.background;
  ctx.fillRect(0, 0, w, h);
  if (error) {
    ctx.fillStyle = '#ffad66';
    ctx.textAlign = 'center';
    ctx.font = Math.max(12, h / 18) + 'px system-ui';
    ctx.fillText(error, w / 2, h / 2, w * .9);
    ctx.restore();
    return;
  }
  const n = rows.length;
  const offset = ((time * p.speed) % n + n) % n;
  const start = Math.floor(offset);
  ctx.lineJoin = 'round';
  ctx.lineWidth = p.width;
  for (let c = 0; c < columns; c++) {
    ctx.strokeStyle = colors[c] || 'hsl(' + (c * 137.5 % 360) + ' 85% 70%)';
    ctx.beginPath();
    for (let i = start; i <= start + n + 1; i++) {
      ctx.lineTo((i - offset) * w / n, rows[i % n][c] * h);
    }
    ctx.stroke();
  }
  ctx.restore();
}
