import {schema} from './render.js';

function element(tag, text = '') {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

export function mountInspector(host, model, edited) {
  const style = element('style', `
    .vz-inspector { padding-bottom:14px; color-scheme:dark }
    .vz-inspector h3 { display:flex; align-items:center; gap:8px; flex-wrap:wrap }
    .vz-inspector small { color:#aeb8c6; overflow-wrap:anywhere; letter-spacing:0; text-transform:none }
    .vz-inspector p { margin:10px 16px; color:#aeb8c6; overflow-wrap:anywhere }
    .vz-inspector button { margin-left:auto; font-size:11px; color:#70efc3 }
    .vz-field { display:grid; grid-template-columns: minmax(80px,1fr) minmax(45px,1.4fr) 78px;
      align-items:center; gap:8px; padding:6px 16px; font-size:12px }
    .vz-field label { display:block; padding:0 }
    .vz-field input:not([type=range]) { background:#101419; color:#baf6e2;
      border:1px solid #39404b; border-radius:4px; padding:4px; height:28px;
      font:12px monospace; text-align:right }
    .vz-field input[type=color] { padding:0 2px; cursor:pointer }
    .vz-field select { grid-column:2 / -1 }
    .vz-field input[aria-invalid=true] { border-color:#ff8166 }
    .vz-inspector :focus-visible { outline:2px solid #70efc3; outline-offset:2px }
  `);
  const panel = element('div');
  panel.className = 'vz-inspector';
  host.replaceChildren(style, panel);

  function refresh() {
    const node = model.nodes.find(n => n.id === model.selected);
    const heading = element('h3', node?.type ?? 'Parameters');
    panel.replaceChildren(heading);
    if (!node) {
      panel.append(element('p', 'Select a node to edit its parameters.'));
      return;
    }
    heading.append(element('small', node.id));
    const fields = schema[node.type];
    const sync = [];
    if (fields.length) {
      const reset = element('button', 'Reset');
      reset.type = 'button';
      reset.title = 'Restore default parameters';
      reset.onclick = () => {
        node.params = Object.fromEntries(fields.map(f => [f.key, f.value]));
        sync.forEach(update => update());
        edited();
      };
      heading.append(reset);
    }
    for (const field of fields) {
      const {key, min, max, step, color} = field;
      const mode = key === 'mode';
      const caption = mode ? 'Blend mode' : field.label;
      const row = element('div');
      row.className = 'vz-field';
      const label = element('label', caption);
      const control = element(mode ? 'select' : 'input');
      control.id = label.htmlFor = 'vz-param-' + key;
      row.append(label, control);
      const current = () => node.params?.[key] ?? field.value;
      const commit = value => {
        if (current() === value) return;
        (node.params ??= {})[key] = value;
        edited();
      };
      let entry;
      function update() {
        control.value = current();
        if (entry) {
          entry.value = current();
          entry.removeAttribute('aria-invalid');
        }
      }
      if (mode) {
        ['Normal', 'Screen', 'Multiply', 'Overlay'].forEach((name, i) =>
          control.add(new Option(name, String(i))));
        control.onchange = () => commit(Number(control.value));
      } else {
        entry = element('input');
        entry.setAttribute('aria-label', caption + (color ? ' hex color' : ' value'));
        if (color) {
          control.type = 'color';
          entry.maxLength = 7;
          entry.pattern = '#[0-9a-fA-F]{6}';
          entry.spellcheck = false;
        } else {
          Object.assign(control, {type:'range', min, max, step});
          Object.assign(entry, {type:'number', min, max, step});
        }
        control.oninput = () => {
          commit(color ? control.value : control.valueAsNumber);
          update();
        };
        entry.oninput = () => {
          const valid = entry.value !== '' && entry.validity.valid;
          entry.setAttribute('aria-invalid', String(!valid));
          if (!valid) return;
          control.value = entry.value;
          commit(color ? control.value : entry.valueAsNumber);
        };
        entry.onblur = update;
        entry.onkeydown = e => {
          if (e.key === 'Enter' || e.key === 'Escape') entry.blur();
        };
        row.append(entry);
      }
      sync.push(update);
      update();
      panel.append(row);
    }
    const incoming = model.edges.filter(e => e.to === node.id).sort((a,b) => a.port - b.port);
    for (const edge of incoming) {
      const source = model.nodes.find(n => n.id === edge.from);
      if (source) panel.append(element('p', `Input ${edge.port + 1} ← ${source.type} · ${source.id}`));
    }
    if (!incoming.length && !['noise','checker','color','gradient'].includes(node.type)) {
      panel.append(element('p', 'Connect a source to the input port.'));
    }
  }
  refresh();
  return refresh;
}
