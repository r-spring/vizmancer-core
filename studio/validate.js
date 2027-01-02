import {validateMods} from './modulation.js';
import {validateTracks} from './animation.js';
import {schema, inputs} from './render.js';

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const coordinate = value => Number.isFinite(value) && Math.abs(value) <= 1e6;

export function validate(raw) {
  if (!record(raw) || !Array.isArray(raw.nodes) || !Array.isArray(raw.edges)) {
    throw new Error('Expected a project with nodes and edges.');
  }
  if (raw.nodes.length > 150) throw new Error('Project exceeds the 150 node limit.');
  if (raw.edges.length > raw.nodes.length * 2) throw new Error('Too many connections.');

  const index = new Map();
  const nodes = raw.nodes.map((item, i) => {
    if (!record(item)) throw new Error(`Invalid node at position ${i+1}.`);
    const {id, type, x, y, params: source = {}} = item;
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id) ||
        Object.hasOwn(Object.prototype, id) || index.has(id)) {
      throw new Error(`Invalid or duplicate node ID at position ${i+1}.`);
    }
    if (typeof type !== 'string' || !Object.hasOwn(schema, type)) throw new Error(`Unknown operator on ${id}.`);
    if (!coordinate(x) || !coordinate(y)) throw new Error(`Invalid position on ${id}.`);
    if (!record(source)) throw new Error(`Invalid parameters on ${id}.`);
    const params = {};
    for (const field of schema[type]) {
      const value = Object.hasOwn(source, field.key) ? source[field.key] : field.value;
      const valid = field.text ? typeof value === 'string' && value.length <= field.maxLength : field.color
        ? typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value)
        : Number.isFinite(value) && value >= field.min && value <= field.max &&
          (field.step !== 1 || Number.isInteger(value));
      if (!valid) throw new Error(`Invalid ${field.label} on ${id}.`);
      params[field.key] = value;
    }
    const ports = inputs(type);
    index.set(id, {type, ports, parents: new Map()});
    const label = typeof item.label === 'string' ? item.label.slice(0,64) : '';
    const tracks = validateTracks(item, schema[type]);
    const mods = validateMods(item, schema[type]);
    const interpolation = {};
    for (const field of schema[type]) {
      const mode = item.interpolation?.[field.key];
      if (['linear','hold','smooth'].includes(mode)) interpolation[field.key] = mode;
    }
    return {id, type, x, y, params, label, tracks, mods, interpolation, bypass: ports > 0 && item.bypass === true};
  });

  const edges = raw.edges.map((edge, i) => {
    if (!record(edge)) throw new Error(`Invalid connection ${i+1}.`);
    const {from, to, port} = edge;
    const src = index.get(from), dst = index.get(to);
    if (!src || !dst || src.type === 'output' || !Number.isInteger(port) ||
        port < 0 || port >= dst.ports || dst.parents.has(port)) {
      throw new Error(`Invalid or occupied port on connection ${i+1}.`);
    }
    dst.parents.set(port, from);
    return {from, to, port};
  });

  const visiting = new Set(), done = new Set();
  function visit(id) {
    if (done.has(id)) return;
    if (visiting.has(id)) throw new Error(`Connection loop at ${id}.`);
    visiting.add(id);
    for (const parent of index.get(id).parents.values()) visit(parent);
    visiting.delete(id);
    done.add(id);
  }
  for (const id of index.keys()) visit(id);
  const selected = index.has(raw.selected) ? raw.selected : null;
  const selection = selected ? [...new Set([selected, ...(Array.isArray(raw.selection)
    ? raw.selection.filter(id => index.has(id)) : [])])] : [];
  return {nodes, edges, selected, selection, viewer: index.has(raw.viewer) ? raw.viewer : null};
}
