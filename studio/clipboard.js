export function mountClipboard(model, changed, notify) {
  let clipboard;

  function snapshot() {
    const ids = new Set(model.selection ?? []);
    ids.add(model.selected);
    const nodes = model.nodes.filter(n => ids.has(n.id));
    const sources = new Map(model.nodes.map(n => [n.id, n]));
    // Retain external input references only while their original nodes still exist.
    const edges = model.edges.filter(e => ids.has(e.to))
      .map(({from, to, port}) => ({from, to, port, source: sources.get(from)}));
    return {nodes: structuredClone(nodes), edges, primary: model.selected};
  }

  function insert({nodes, edges, primary}) {
    if (model.nodes.length + nodes.length > 150) return notify('Project limit reached (150 nodes)');
    const copies = structuredClone(nodes);
    const ids = new Map();
    for (const node of copies) {
      const id = crypto.randomUUID();
      ids.set(node.id, id);
      node.id = id;
    }

    // Translate the whole group together. Alternate sides to stay near the original.
    let offset;
    for (let i = 1; i <= 300; i++) {
      const dy = 150 * Math.ceil(i / 2) * (i % 2 ? 1 : -1);
      if (copies.every(c => Math.abs(c.y + dy) <= 1e6 &&
          !model.nodes.some(n => Math.abs(n.x - c.x) < 155 && Math.abs(n.y - c.y - dy) < 135))) {
        offset = dy;
        break;
      }
    }
    if (!offset) return notify('No room for this group. Try Layout first.');
    for (const node of copies) node.y += offset;
    for (const {source, from, to, port} of edges) {
      if (ids.has(from) || model.nodes.includes(source)) {
        model.edges.push({from: ids.get(from) ?? from, to: ids.get(to), port});
      }
    }
    model.nodes.push(...copies);
    model.selection = copies.map(n => n.id);
    model.selected = ids.get(primary) ?? model.selection[0];
    changed();
    notify(copies.length === 1 ? 'Added ' + copies[0].type : 'Added ' + copies.length + ' nodes');
  }

  function keydown(event) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
        !(event.ctrlKey || event.metaKey) || event.target.isContentEditable ||
        event.target.closest?.('input, textarea, select, dialog')) return;
    const key = event.key.toLowerCase();
    if (!['c', 'd', 'v'].includes(key)) return;
    if (key === 'v' ? !clipboard : !model.nodes.some(n => n.id === model.selected)) return;
    event.preventDefault();
    if (event.repeat) return;
    if (key === 'c') {
      clipboard = snapshot();
      notify(clipboard.nodes.length === 1 ? 'Copied ' + clipboard.nodes[0].type :
        'Copied ' + clipboard.nodes.length + ' nodes');
    } else {
      insert(key === 'v' ? clipboard : snapshot());
    }
  }

  document.addEventListener('keydown', keydown);
  return () => document.removeEventListener('keydown', keydown);
}

export function mountLayout(model, changed, fit) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Layout';
  button.title = 'Arrange nodes from sources to outputs and frame the graph';
  button.onclick = () => {
    const parents = new Map(model.nodes.map(node => [node.id, []]));
    for (const edge of model.edges) parents.get(edge.to).push(edge.from);
    const depths = new Map();
    function depth(id) {
      if (!depths.has(id)) depths.set(id, 1 + Math.max(-1, ...parents.get(id).map(depth)));
      return depths.get(id);
    }
    // Graph edits and imports reject cycles. Preserve vertical order within each layer.
    const columns = [];
    for (const node of model.nodes) (columns[depth(node.id)] ??= []).push(node);
    columns.forEach((column, i) => {
      column.sort((a, b) => a.y - b.y);
      column.forEach((node, j) => {
        node.x = 220 * i;
        node.y = 160 * (j - (column.length - 1) / 2);
      });
    });
    changed();
    fit();
  };
  document.getElementById('tools').append(button);
}
