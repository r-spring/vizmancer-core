import {mountEditor} from './editor.js';
import {mountInspector} from './inspector.js';
import {mountProjects, initialModel} from './projects.js';
import {mountScope} from './scope.js';
import {mountTransport} from './transport.js';
import {mountPalette} from './palette.js';
import {mountClipboard} from './clipboard.js';
import {mountHelp} from './help.js';
import {mountExport} from './export.js';
import {historyFor} from './history.js';
import {render} from './render.js';

const get = id => document.getElementById(id);
const notify = text => { get('msg').textContent = text; };
const model = initialModel();
model.selected ??= model.nodes[0]?.id ?? null;
const canvas = get('screen');
const scope = mountScope(get('scope'), canvas);
const redraw = mountEditor(get('board'), model, () => changed(false));
const inspect = mountInspector(get('params'), model, edited);
const autosave = mountProjects(model, () => {
  model.selected ??= model.nodes[0]?.id ?? null;
  changed();
  redraw.fit();
}, notify);
const history = historyFor(model, refresh);
const invalidate = mountTransport(seconds => {
  render(model, canvas, seconds);
  scope();
});

function refresh() {
  redraw();
  inspect();
  autosave();
  invalidate();
}

function edited() {
  history.record();
  autosave();
  invalidate();
}

function changed(rebuild = true) {
  if (rebuild) redraw();
  inspect();
  edited();
}

function add(type) {
  if (model.nodes.length >= 150) return notify('Project limit reached (150 nodes)');
  const point = redraw.center();
  const id = crypto.randomUUID();
  while (model.nodes.some(n => Math.abs(n.x-point.x)<135 && Math.abs(n.y-point.y)<115)) {
    point.y += 145;
  }
  model.nodes.push({id,type,...point,params:{}});
  model.selected = id;
  changed();
  redraw.focus(id);
}

mountPalette(get('tools'), add);
mountClipboard(model, () => changed(), notify);
mountExport(canvas, notify);
mountHelp();
inspect();
