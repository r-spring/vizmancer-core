// Return a grouping key only when a single parameter changed.
function parameterEdit(before, after) {
  const structure = ({nodes, selected, selection, ...rest}) =>
    JSON.stringify([rest, nodes.map(({params, ...node}) => node)])
  if (structure(before) !== structure(after)) return null
  let edit = null
  for (const [i, node] of after.nodes.entries()) {
    const a = before.nodes[i].params ?? {}
    const b = node.params ?? {}
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (a[key] === b[key]) continue
      if (edit !== null) return null
      edit = JSON.stringify([node.id, key])
    }
  }
  return edit
}

export function historyFor(model, refresh) {
  const back = document.getElementById('undo')
  const forward = document.getElementById('redo')
  const entries = [structuredClone(model)]
  let cursor = 0, lastEdit = null, lastTime = 0

  function sync() {
    back.disabled = cursor === 0
    forward.disabled = cursor === entries.length - 1
  }

  function record() {
    const current = entries[cursor]
    const {selected, selection, ...graph} = model
    // Selection changes should not consume undo steps or discard redo.
    if (JSON.stringify({...current, selected: undefined, selection: undefined}) === JSON.stringify(graph)) {
      if (selected !== current.selected || JSON.stringify(selection) !== JSON.stringify(current.selection)) lastEdit = null
      current.selected = selected
      current.selection = structuredClone(selection)
      return
    }
    const now = performance.now()
    const edit = parameterEdit(current, model)
    entries.length = cursor + 1
    if (edit && edit === lastEdit && now - lastTime < 500) {
      entries[cursor] = structuredClone(model)
    } else {
      entries.push(structuredClone(model))
      if (entries.length > 101) entries.shift()
      cursor = entries.length - 1
    }
    lastTime = now
    lastEdit = edit
    sync()
  }

  function restore(index) {
    if (index < 0 || index >= entries.length) return
    cursor = index
    lastEdit = null
    const state = structuredClone(entries[index])
    for (const key of Object.keys(model)) {
      if (!Object.hasOwn(state, key)) delete model[key]
    }
    Object.assign(model, state)
    sync()
    refresh()
  }

  const undo = () => restore(cursor - 1)
  const redo = () => restore(cursor + 1)
  back.onclick = undo
  forward.onclick = redo
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.altKey ||
        !(event.ctrlKey || event.metaKey)) return
    const target = event.target
    if (target.isContentEditable || target.matches?.('textarea, select, input:not([type=range])')) return
    const key = event.key.toLowerCase()
    if (key !== 'z' && key !== 'y') return
    event.preventDefault()
    if (key === 'y' || event.shiftKey) redo()
    else undo()
  })
  sync()
  return {record, undo, redo}
}
