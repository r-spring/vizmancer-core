import {presets} from './presets.js';
import {validate} from './validate.js';

const storageKey = 'vizmancer.studio.project.v1';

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

  function load(raw, name) {
    const next = validate(raw);
    Object.assign(model, next);
    notify(`Opened ${name}`);
    changed();
  }

  demo.onchange = () => {
    const example = examples[demo.value];
    demo.value = '';
    if (example) load(example, example.name);
  };
  document.getElementById('open').onclick = () => file.click();
  file.onchange = async () => {
    const [project] = file.files;
    file.value = '';
    if (!project) return;
    if (project.size > 2 * 1024 * 1024) {
      notify('Project exceeds the 2 MiB import limit.');
      return;
    }
    try {
      load(JSON.parse(await project.text()), project.name);
    } catch (error) {
      notify(error instanceof SyntaxError ? 'Invalid project JSON.' : error.message);
    }
  };
  document.getElementById('save').onclick = () => {
    const link = document.createElement('a');
    const data = new Blob([JSON.stringify(model, null, 2)], {type: 'application/json'});
    link.href = URL.createObjectURL(data);
    link.download = 'vizmancer.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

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
