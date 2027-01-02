export function mountClipboard(model, changed, notify) {
  let clipboard;

  function snapshot(node) {
    const inputs = model.edges.filter(edge => edge.to === node.id)
      .map(({from, port}) => ({source: model.nodes.find(n => n.id === from), port}));
    return {node: structuredClone(node), inputs};
  }

  function insert({node, inputs}) {
    if (model.nodes.length >= 150) return notify('Project limit reached (150 nodes)');
    const copy = structuredClone(node);
    let suffix = 1;
    do { copy.id = copy.type + '_' + suffix++; }
    while (model.nodes.some(n => n.id === copy.id));

    const direction = copy.y > 950000 ? -1 : 1;
    do { copy.y += direction * 150; }
    while (model.nodes.some(n => Math.abs(n.x - copy.x) < 155 && Math.abs(n.y - copy.y) < 135));

    model.nodes.push(copy);
    // Avoid reconnecting to unrelated nodes with reused IDs after opening a project.
    for (const {source, port} of inputs) {
      if (model.nodes.includes(source)) model.edges.push({from: source.id, to: copy.id, port});
    }
    model.selected = copy.id;
    changed();
    notify('Added ' + copy.id);
  }

  function keydown(event) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
        !(event.ctrlKey || event.metaKey) || event.target.isContentEditable ||
        event.target.closest?.('input, textarea, select, dialog')) return;
    const key = event.key.toLowerCase();
    if (!['c', 'd', 'v'].includes(key)) return;
    const selected = model.nodes.find(n => n.id === model.selected);
    if (key === 'v' ? !clipboard : !selected) return;
    event.preventDefault();
    if (event.repeat) return;
    if (key === 'c') {
      clipboard = snapshot(selected);
      notify('Copied ' + selected.id);
    } else {
      insert(key === 'v' ? clipboard : snapshot(selected));
    }
  }

  document.addEventListener('keydown', keydown);
  return () => document.removeEventListener('keydown', keydown);
}
