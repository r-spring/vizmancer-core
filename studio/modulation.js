const sources = new Map([
  ['sine', 'Sine'], ['triangle', 'Triangle'], ['saw', 'Saw'],
  ['x', 'Pointer X'], ['y', 'Pointer Y'], ['midi', 'MIDI CC']
]);
const signalChanged = () => document.dispatchEvent(new Event('vz-signal'));
let x = 0, y = 0;
if (typeof window !== 'undefined') window.addEventListener('pointermove', event => {
  x = Math.max(-1, Math.min(1, 2 * event.clientX / Math.max(1, innerWidth) - 1));
  y = Math.max(-1, Math.min(1, 1 - 2 * event.clientY / Math.max(1, innerHeight)));
  signalChanged();
}, {passive:true});

let refreshMidi, midi, connecting = false, failure = '';
const values = new Map();
const ports = new Set();
function receive(event) {
  const [status, cc, value] = event.data;
  if ((status & 0xf0) === 0xb0 && value < 128) { values.set(cc, 2 * value / 127 - 1); signalChanged(); }
}
function updatePorts() {
  for (const port of ports) {
    if (!midi || port.state === 'disconnected') {
      port.removeEventListener('midimessage', receive);
      ports.delete(port);
      port.close().catch(() => {});
    }
  }
  if (!midi) return;
  for (const port of midi.inputs.values()) {
    if (port.state !== 'connected' || ports.has(port)) continue;
    ports.add(port);
    port.addEventListener('midimessage', receive);
  }
}
async function toggleMidi() {
  if (connecting) return;
  failure = '';
  if (midi) {
    midi.removeEventListener('statechange', updatePorts);
    midi = undefined;
    values.clear();
    updatePorts();
    return;
  }
  connecting = true;
  try {
    midi = await navigator.requestMIDIAccess({sysex:false});
    midi.addEventListener('statechange', updatePorts);
    updatePorts();
  } catch {
    failure = 'MIDI access unavailable or denied.';
  } finally {
    connecting = false;
  }
}

const inRange = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
export function validateMods(node, fields) {
  const out = {};
  if (node.mods === undefined) return out;
  if (!node.mods || typeof node.mods !== 'object' || Array.isArray(node.mods))
    throw new Error('Invalid modulation on ' + node.id);
  for (const [key, mod] of Object.entries(node.mods)) {
    const {source, rate = 0.5, depth = 0.2, cc = 1} = mod ?? {};
    if (!fields.some(f => f.key === key && Number.isFinite(f.value)) ||
        !sources.has(source) || !inRange(rate, 0.01, 20) ||
        !inRange(depth, -1, 1) || !Number.isInteger(cc) || !inRange(cc, 0, 127))
      throw new Error('Invalid modulation on ' + node.id + ' · ' + key);
    out[key] = {source, rate, depth, cc};
  }
  return out;
}

function signal(mod, time) {
  const cycle = time * mod.rate;
  const phase = cycle - Math.floor(cycle);
  switch (mod.source) {
    case 'sine': return Math.sin(2 * Math.PI * phase);
    case 'triangle': return 1 - 4 * Math.abs(phase - 0.5);
    case 'saw': return 2 * phase - 1;
    case 'x': return x;
    case 'y': return y;
    case 'midi': return values.get(mod.cc) ?? 0;
    default: return 0;
  }
}

export function modulated(node, params, time, fields) {
  if (!node.mods) return params;
  let out = params;
  for (const field of fields) {
    const {key, min, max, step} = field;
    const mod = node.mods[key];
    if (!mod) continue;
    if (out === params) out = {...params};
    const base = params[key] ?? field.value;
    const value = base + signal(mod, time) * mod.depth * (max - min) / 2;
    out[key] = Math.min(max, Math.max(min, step === 1 ? Math.round(value) : value));
  }
  return out;
}

export function mountModulation(host, node, edited, fields) {
  const numeric = fields.filter(f => Number.isFinite(f.value));
  if (!numeric.length) return;
  const panel = document.createElement('div');
  panel.innerHTML = `
    <h3>Modulation</h3>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin:0 16px">
      <select aria-label="Modulated parameter" style="min-width:0;flex:1"></select>
      <select aria-label="Modulation source"><option value="">Off</option></select>
    </div>
    <div class="vz-field"><label>Depth</label><input type="range" min="-1" max="1" step="0.01" aria-label="Modulation depth"><output></output></div>
    <div class="vz-field"><label>Rate (Hz)</label><input type="range" min="0.01" max="20" step="0.01" aria-label="Modulation frequency"><output></output></div>
    <div class="vz-field"><label>CC</label><input type="number" min="0" max="127" step="1" aria-label="MIDI controller number"><span>All inputs</span></div>
    <p><button type="button"></button> <small></small></p>`;
  const [param, source] = panel.querySelectorAll('select');
  const [depth, rate, cc] = panel.querySelectorAll('input');
  const [amount, hz] = panel.querySelectorAll('output');
  const button = panel.querySelector('button');
  for (const field of numeric) param.add(new Option(field.label, field.key));
  for (const [key, name] of sources) source.add(new Option(name, key));
  param.value = (numeric.find(f => node.mods?.[f.key]) ?? numeric[0]).key;

  function display() {
    const mod = node.mods?.[param.value];
    source.value = mod?.source ?? '';
    depth.value = mod?.depth ?? 0.2;
    rate.value = mod?.rate ?? 0.5;
    cc.value = mod?.cc ?? 1;
    amount.textContent = Math.round(depth.valueAsNumber * 100) + '%';
    hz.textContent = rate.value;
    depth.parentElement.style.display = mod ? '' : 'none';
    rate.parentElement.style.display = ['sine','triangle','saw'].includes(source.value) ? '' : 'none';
    cc.parentElement.style.display = source.value === 'midi' ? '' : 'none';
    button.parentElement.hidden = source.value !== 'midi' && !midi && !connecting;
    button.disabled = connecting || !navigator.requestMIDIAccess;
    button.textContent = connecting ? 'Connecting…' : midi ? 'Disable MIDI' : 'Enable MIDI';
    panel.querySelector('small').textContent = !navigator.requestMIDIAccess
      ? 'MIDI unavailable' : failure || (midi ? 'Listening on all channels' : 'Session only');
  }
  function save() {
    if (!cc.validity.valid || cc.value === '') cc.value = node.mods?.[param.value]?.cc ?? 1;
    if (source.value) {
      (node.mods ??= {})[param.value] = {
        source:source.value, depth:depth.valueAsNumber, rate:rate.valueAsNumber, cc:cc.valueAsNumber
      };
    } else if (node.mods) delete node.mods[param.value];
    display();
    edited();
  }
  button.onclick = async () => {
    const work = toggleMidi();
    display();
    await work;
    display();
    refreshMidi?.();
  };
  refreshMidi = () => { if (panel.isConnected) display(); };
  param.onchange = display;
  source.onchange = cc.onchange = depth.oninput = rate.oninput = save;
  display();
  host.append(panel);
}
