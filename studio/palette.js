import {schema} from './render.js';

const groups = {
  Source: ['noise', 'gradient', 'color', 'checker'],
  Compose: ['blend', 'output']
};
const operators = Object.keys(schema).map(type => ({
  type,
  group: Object.keys(groups).find(g => groups[g].includes(type)) || 'Effect'
}));

export function mountPalette(host, add) {
  const dialog = document.createElement('dialog');
  dialog.className = 'vz-palette';
  dialog.setAttribute('aria-label', 'Add an operator');
  dialog.innerHTML = `
    <style>
      .vz-palette{width:min(390px,90vw);border:1px solid #464f5d;border-radius:12px;padding:12px;
        color:#edf2fa;background:#191d24;box-shadow:0 16px 72px #0009}
      .vz-palette::backdrop{background:#070a0f99}
      .vz-palette input{padding:11px;background:#101216;border:1px solid #70efc3;border-radius:6px;
        color:inherit;font:inherit;outline:none}
      .vz-palette [role=listbox]{max-height:52vh;overflow:auto;margin-top:8px}
      .vz-palette [role=option]{display:flex;align-items:center;justify-content:space-between;
        cursor:pointer;text-transform:capitalize;padding:9px 12px;border-radius:5px}
      .vz-palette [aria-selected=true]{background:#2b4141;color:#85ffda}
      .vz-palette small{color:#aeb8c6}
      .vz-palette p{margin:10px 6px 2px}
    </style>
    <input role="combobox" aria-label="Search operators" aria-controls="vz-choices"
      aria-expanded="true" aria-autocomplete="list" autocomplete="off" placeholder="Search operators…" autofocus>
    <div id="vz-choices" role="listbox" aria-label="Operators"></div>
    <p><small>↑ ↓ Navigate　 Enter Add　 Esc Cancel</small></p>`;
  document.body.append(dialog);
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
    choices = operators.filter(({type, group}) => (group + ' ' + type).toLowerCase().includes(query));
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren();
    if (!choices.length) list.textContent = 'No matching operators';
    choices.forEach(({type, group}, i) => {
      const row = document.createElement('div');
      row.id = 'vz-choice-' + i;
      row.setAttribute('role', 'option');
      row.textContent = type;
      const tag = document.createElement('small');
      tag.textContent = group;
      row.append(tag);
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
