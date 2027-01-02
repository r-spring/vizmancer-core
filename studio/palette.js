import {schema, inputs} from './render.js';

const descriptions = {
  noise: 'Generate drifting clouds between two colors.',
  gradient: 'Rotate a smooth transition between two colors.',
  color: 'Fill the frame with one color.',
  checker: 'Generate a tiled checkerboard.',
  shape: 'Draw a rotating polygon.',
  geometry: 'Render a shaded 3D torus, sphere or cube.',
  plot: 'Plot numeric rows from CSV or tab-separated data.',
  text: 'Draw a title or caption.',
  stripes: 'Generate moving bands of color.',
  image: 'Load a local still image.',
  video: 'Play a local video clip.',
  audio: 'Visualize a local audio file as a waveform.',
  camera: 'Start a live camera feed with permission.',
  transform: 'Translate, zoom and rotate an image.',
  levels: 'Adjust brightness, contrast and saturation.',
  blur: 'Soften edges and details.',
  invert: 'Reverse colors by an adjustable amount.',
  pixelate: 'Reduce detail into blocks.',
  mirror: 'Reflect the image along an axis.',
  feedback: 'Mix in previous frames to create trails.',
  kaleidoscope: 'Repeat mirrored wedges around the center.',
  threshold: 'Separate light and dark regions.',
  chroma: 'Remove a selected color for compositing.',
  blend: 'Mix two images using a blend mode.',
  mask: 'Control visibility with the second image.',
  displace: 'Warp an image using a second image.',
  output: 'Send the finished image to the viewer.'
};

const operators = Object.keys(schema).map(type => {
  const count = inputs(type);
  const group = count === 0 ? 'Source' : count === 2 || type === 'output' ? 'Compose' : 'Effect';
  const description = descriptions[type] || schema[type].map(field => field.label).join(' · ');
  return {type, group, count, description};
});

export function mountPalette(host, add) {
  const dialog = document.createElement('dialog');
  dialog.className = 'vz-palette';
  dialog.setAttribute('aria-label', 'Add an operator');
  dialog.innerHTML = `
    <style>
      .vz-palette{width:min(470px,90vw);border:1px solid #464f5d;border-radius:12px;padding:12px;
        color:#edf2fa;background:#191d24;box-shadow:0 16px 72px #0009}
      .vz-palette::backdrop{background:#070a0f99}
      .vz-palette input{padding:11px;background:#101216;border:1px solid #70efc3;border-radius:6px;
        color:inherit;font:inherit;outline:none}
      .vz-palette [role=listbox]{max-height:52vh;overflow:auto;margin-top:8px}
      .vz-palette [role=option]{display:grid;grid-template-columns:1fr auto;align-items:center;gap:3px 10px;
        cursor:pointer;padding:9px 12px;border-radius:5px}
      .vz-palette [aria-selected=true]{background:#2b4141;color:#85ffda}
      .vz-palette strong{font:600 14px system-ui;text-transform:capitalize;letter-spacing:normal}
      .vz-palette .description{grid-column:1/-1;font-size:12px;color:#c8d1dd}
      .vz-palette small{color:#aeb8c6}
      .vz-palette p{display:flex;align-items:center;justify-content:space-between;margin:10px 6px 2px}
    </style>
    <input role="combobox" aria-label="Search operators" aria-controls="vz-choices"
      aria-expanded="true" aria-autocomplete="list" autocomplete="off" placeholder="Search operators…" autofocus>
    <div id="vz-choices" role="listbox" aria-label="Operators"></div>
    <p><small>↑ ↓ Navigate　 Enter Add　 Esc Cancel</small><button type="button">Close</button></p>`;
  document.body.append(dialog);
  dialog.querySelector('button').onclick = () => dialog.close();
  const input = dialog.querySelector('input');
  const list = dialog.querySelector('[role=listbox]');
  let choices, active;

  function select(index) {
    if (!choices.length) return;
    list.children[active]?.setAttribute('aria-selected', 'false');
    active = (index + choices.length) % choices.length;
    const row = list.children[active];
    row.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', row.id);
    row.scrollIntoView({block:'nearest'});
  }
  function insert(index) {
    if (!choices[index]) return;
    dialog.close();
    add(choices[index].type);
  }
  function filter() {
    const query = input.value.trim().toLowerCase();
    choices = operators.filter(({type, group, description}) =>
      (group + ' ' + type + ' ' + description).toLowerCase().includes(query));
    if (query) choices.sort((a, b) => Number(b.type.startsWith(query)) - Number(a.type.startsWith(query)));
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren();
    if (!choices.length) list.textContent = 'No matching operators';
    choices.forEach(({type, group, count, description}, i) => {
      const row = document.createElement('div');
      row.id = 'vz-choice-' + i;
      row.setAttribute('role', 'option');
      const title = document.createElement('strong');
      title.textContent = type;
      const detail = document.createElement('span');
      detail.className = 'description';
      detail.textContent = description;
      const tag = document.createElement('small');
      tag.textContent = group + ' · ' + count + (count === 1 ? ' input' : ' inputs');
      row.append(title, tag, detail);
      row.onpointermove = () => { if (i !== active) select(i); };
      row.onclick = () => insert(i);
      list.append(row);
    });
    select(0);
  }
  function show(query = '') {
    dialog.showModal();
    input.value = query;
    input.focus();
    input.select();
    filter();
  }
  dialog.addEventListener('keydown', event => event.stopPropagation());
  input.oninput = filter;
  input.onkeydown = event => {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown') select(active + 1);
    else if (event.key === 'ArrowUp') select(active - 1);
    else if (event.key === 'Enter') insert(active);
    else return;
    event.preventDefault();
  };
  for (const group of ['', 'Source', 'Effect', 'Compose']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = group ? '+ ' + group : 'Add node  ⌕';
    button.title = group ? 'Browse ' + group.toLowerCase() + ' operators' : 'Search operators (Ctrl+K or Tab on graph)';
    button.setAttribute('aria-haspopup', 'dialog');
    button.onclick = () => show(group);
    host.append(button);
  }
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.shiftKey || event.isComposing) return;
    const shortcut = event.ctrlKey || event.metaKey;
    if (shortcut ? event.key.toLowerCase() !== 'k' :
        event.key !== 'Tab' || !event.target.closest('.vz-board')) return;
    event.preventDefault();
    if (!dialog.open) show();
  });
}
