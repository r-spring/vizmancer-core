import {attachedFiles, restoreFiles} from './media.js';
import {presets} from './presets.js';
import {validate} from './validate.js';

const storageKey = 'vizmancer.studio.project.v1';

// A pack is a bounded JSON manifest followed by raw file bytes, never remote URLs.
const maxHeader = 2 * 1024 * 1024;
const maxMedia = 32 * 1024 * 1024;
const formats = {
  image: ['image/png','image/jpeg','image/webp','image/gif','image/avif'],
  video: ['video/webm','video/mp4','video/ogg'],
  audio: ['audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/x-wav','audio/webm','audio/flac']
};

function checkFiles(model, files) {
  if (!Array.isArray(files) || files.length > 12) throw new Error('Packs support up to 12 files.');
  const seen = new Set();
  let total = 0;
  for (const {id, name, type, size} of files) {
    const node = model.nodes.find(n => n.id === id);
    if (!node || seen.has(id) || !formats[node.type]?.includes(type) ||
        typeof name !== 'string' || !name.length || name.length > 255 ||
        /[\\/\u0000-\u001f]/.test(name) || !Number.isSafeInteger(size) || size <= 0) {
      throw new Error('Invalid attachment or unsupported media format.');
    }
    seen.add(id);
    total += size;
    if (total > maxMedia) throw new Error('Packed media exceeds 32 MiB.');
  }
  return total;
}

function packProject(model) {
  const items = attachedFiles(model);
  const files = items.map(({id, file: {name, type, size}}) => ({id, name, type, size}));
  checkFiles(model, files);
  const header = new Blob([JSON.stringify({model, files})]);
  if (header.size > maxHeader) throw new Error('Pack manifest exceeds 2 MiB.');
  const prefix = new DataView(new ArrayBuffer(8));
  prefix.setUint32(0, 0x565a5031); // VZP1
  prefix.setUint32(4, header.size);
  return new Blob([prefix, header, ...items.map(item => item.file)], {type:'application/octet-stream'});
}

async function unpack(project) {
  if (project.size < 8 || project.size > maxHeader + maxMedia + 8)
    throw new Error('Invalid pack size. Limits are 2 MiB for the manifest and 32 MiB for media.');
  const prefix = new DataView(await project.slice(0, 8).arrayBuffer());
  const length = prefix.getUint32(4);
  if (prefix.getUint32(0) !== 0x565a5031 || length > maxHeader || length + 8 > project.size)
    throw new Error('Invalid pack header.');
  let offset = 8 + length;
  const {model, files} = JSON.parse(await project.slice(8, offset).text());
  const next = validate(model);
  if (checkFiles(next, files) + offset !== project.size) throw new Error('Pack length mismatch.');
  const items = files.map(({id, name, type, size}) => {
    const bytes = project.slice(offset, offset + size);
    offset += size;
    return {id, file:new File([bytes], name, {type})};
  });
  return {next, items};
}

function download(data, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(data);
  link.download = name;
  try { link.click(); }
  finally { setTimeout(() => URL.revokeObjectURL(link.href), 1000); }
}

export function initialModel() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved) return validate(JSON.parse(saved));
  } catch {
    // A disabled store or an outdated project must not block startup.
  }
  return validate(presets()[0]);
}

export function mountProjects(model, changed, notify) {
  const file = document.getElementById('file');
  const demo = document.getElementById('demo');
  const examples = presets();
  demo.replaceChildren(new Option('Examples…', ''));
  examples.forEach(({name}, i) => demo.add(new Option(name, String(i))));

  function load(raw, name, items = []) {
    const next = validate(raw);
    Object.assign(model, next);
    notify(`Opened ${name}`);
    changed();
    restoreFiles(model, items, notify);
  }

  const fresh = document.createElement('button');
  fresh.textContent = 'New';
  fresh.onclick = () => {
    if (!model.nodes.length || confirm('Start an empty project? Save a copy first to keep the current project.'))
      load({nodes:[],edges:[]}, 'empty project');
  };
  demo.before(fresh);
  demo.onchange = () => {
    const example = examples[demo.value];
    demo.value = '';
    if (example) load(example, example.name);
  };
  document.getElementById('open').onclick = () => file.click();
  file.accept = '.json,.vzpack';
  file.onchange = async () => {
    const [project] = file.files;
    file.value = '';
    if (!project) return;
    try {
      if (project.name.toLowerCase().endsWith('.vzpack')) {
        const {next, items} = await unpack(project);
        load(next, project.name, items);
      } else {
        if (project.size > maxHeader) throw new Error('Project exceeds the 2 MiB import limit.');
        load(JSON.parse(await project.text()), project.name);
      }
    } catch (error) {
      notify(error instanceof SyntaxError ? 'Invalid project JSON.' : error.message);
    }
  };
  const save = document.getElementById('save');
  save.title = 'Save project JSON without attached files';
  save.onclick = () => download(new Blob([JSON.stringify(model)], {type:'application/json'}), 'vizmancer.json');
  const pack = document.createElement('button');
  pack.type = 'button';
  pack.textContent = 'Pack';
  pack.title = 'Include attached files and their names (up to 12 files, 32 MiB total). Camera excluded.';
  pack.onclick = () => {
    try {
      download(packProject(model), 'vizmancer.vzpack');
    } catch (error) {
      notify(error.message);
    }
  };
  save.after(pack);

  let warned = false;
  return function autosave() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(model));
      warned = false;
    } catch {
      if (!warned) notify('Autosave unavailable. Use Save to keep your work.');
      warned = true;
    }
  };
}
