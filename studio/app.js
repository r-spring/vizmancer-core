import {mountTemplates} from './templates.js';
import {mountEditor} from './editor.js';
import {mountInspector} from './inspector.js';
import {mountProjects, initialModel} from './projects.js';
import {mountScope} from './scope.js';
import {mountTransport} from './transport.js';
import {mountPalette} from './palette.js';
import {mountWorkspace} from './workspace.js';
import {setTime} from './animation.js';
import {syncMedia, clearMedia} from './media.js';
import {mountChecks} from './checks.js';
import {mountClipboard, mountLayout} from './clipboard.js';
import {mountHelp} from './help.js';
import {mountExport} from './export.js';
import {historyFor} from './history.js';
import {render} from './render.js';

const get = id => document.getElementById(id);
const notify = text => { get('msg').textContent = text; };
const model = initialModel();
if (!model.selected && model.nodes.length) { model.selected = model.nodes[0].id; model.selection = [model.selected]; }
const canvas = get('screen');
const scope = mountScope(get('scope'), canvas);
const redraw = mountEditor(get('board'), model, () => changed(false));
const inspect = mountInspector(get('params'), model, edited, notify);
const autosave = mountProjects(model, () => {
  if (!model.selected && model.nodes.length) { model.selected = model.nodes[0].id; model.selection = [model.selected]; }
  clearMedia();
  changed();
  redraw.fit();
}, notify);
const history = historyFor(model, refresh);
const invalidate = mountTransport((seconds, playing, speed) => {
  setTime(seconds);
  syncMedia(model, playing, seconds, speed);
  render(model, canvas, seconds);
  scope();
});

function refresh() {
  redraw();
  inspect();
  autosave();
  invalidate();
}

function edited(updateCards = false) {
  if (updateCards === true) redraw();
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
  model.selection = [id];
  changed();
  redraw.focus(id);
}

mountPalette(get('tools'), add);
mountClipboard(model, () => changed(), notify);
mountExport(canvas, notify);
mountLayout(model, () => changed(), redraw.fit);
mountTemplates(model, () => changed(), notify);
mountWorkspace(canvas, invalidate);
mountChecks(model, notify);
document.addEventListener('vz-media-change', invalidate);
document.addEventListener('vz-signal', () => {
  if (model.nodes.some(node => Object.values(node.mods ?? {}).some(mod => ['x','y','midi'].includes(mod.source)))) invalidate();
});
mountHelp();
inspect();
