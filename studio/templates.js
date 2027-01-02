import {validate} from './validate.js';

const key = 'vizmancer.studio.snippets.v1';

export function mountTemplates(model, changed, notify) {
  const dialog = document.createElement('dialog');
  dialog.style.cssText = 'width:min(440px,90vw);background:#191d24;color:#e6eaf1;border:1px solid #46515e;border-radius:10px';
  dialog.innerHTML = `
    <form method="dialog"><button style="float:right">Close</button><h2>Snippets</h2></form>
    <p>Save selected nodes and their internal wires in this browser. Reattach local media after inserting.</p>
    <form style="display:flex;gap:8px"><input required maxlength="48" placeholder="Snippet name" aria-label="Snippet name"><button>Save selection</button></form>
    <p role="status" style="color:#70efc3"></p><div></div>`;
  const name = dialog.querySelector('input');
  const status = dialog.querySelector('[role=status]');
  const list = dialog.lastElementChild;
  document.body.append(dialog);

  function button(text, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = text;
    el.onclick = () => {
      try { action(); }
      catch (error) { status.textContent = error.message; }
    };
    return el;
  }

  function read() {
    const items = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(items) || items.some(item => typeof item?.name !== 'string')) {
      throw new Error('The saved snippets list is invalid.');
    }
    return items;
  }

  function store(items) {
    localStorage.setItem(key, JSON.stringify(items));
    show();
  }

  function insert(item) {
    const graph = validate(item.graph);
    if (!graph.nodes.length) throw new Error('This snippet is empty.');
    const anchor = model.nodes.find(node => node.id === model.selected);
    const dx = (anchor?.x ?? 0) - Math.min(...graph.nodes.map(node => node.x));
    let dy = (anchor?.y ?? -160) + 160 - Math.min(...graph.nodes.map(node => node.y));
    while (graph.nodes.some(c => model.nodes.some(n =>
      Math.abs(n.x - c.x - dx) < 155 && Math.abs(n.y - c.y - dy) < 135))) dy += 160;
    const ids = new Map(graph.nodes.map(node => [node.id, crypto.randomUUID()]));
    const nodes = graph.nodes.map(n => ({...n, id: ids.get(n.id), x: n.x + dx, y: n.y + dy}));
    const edges = graph.edges.map(e => ({...e, from: ids.get(e.from), to: ids.get(e.to)}));
    validate({nodes: model.nodes.concat(nodes), edges: model.edges.concat(edges)});
    model.nodes.push(...nodes);
    model.edges.push(...edges);
    model.selected = ids.get(graph.selected) ?? nodes[0].id;
    model.selection = nodes.map(n => n.id);
    dialog.close();
    changed();
    notify('Inserted ' + item.name + ' · F to frame');
  }

  function show() {
    list.replaceChildren();
    const items = read();
    status.textContent = items.length ? '' : 'No snippets saved yet.';
    for (const item of items) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:6px;align-items:center;margin-top:8px';
      const title = document.createElement('span');
      title.style.cssText = 'flex:1;overflow-wrap:anywhere';
      title.textContent = item.name;
      row.append(title, button('Insert', () => insert(item)), button('Delete', () => {
        if (confirm('Delete snippet “' + item.name + '”?')) {
          store(read().filter(entry => entry.name !== item.name));
        }
      }));
      list.append(row);
    }
  }

  name.form.onsubmit = event => {
    event.preventDefault();
    try {
      const title = name.value.trim();
      if (!title) throw new Error('Enter a name.');
      const items = read();
      if (items.some(item => item.name === title)) throw new Error('Choose a unique name.');
      const ids = new Set([model.selected, ...(model.selection ?? [])]);
      const nodes = model.nodes.filter(n => ids.has(n.id));
      if (!nodes.length) throw new Error('Select nodes in the graph first.');
      const edges = model.edges.filter(e => ids.has(e.from) && ids.has(e.to));
      const graph = validate({nodes, edges, selected: model.selected});
      store([...items, {name: title, graph}]);
      name.value = '';
      status.textContent = 'Saved ' + title;
    } catch (error) { status.textContent = error.message; }
  };

  document.getElementById('tools').append(button('Snippets', () => {
    dialog.showModal();
    show();
    name.focus();
  }));
}
