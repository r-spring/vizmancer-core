import {validate} from './validate.js';
import {inputs} from './render.js';

function topology({nodes,edges}) {
  const index = new Map(nodes.map((node,i) => [node.id,i]));
  return [
    nodes.map(n => [inputs(n.type), Number(n.type !== 'output')]),
    edges.map(e => [index.get(e.from),index.get(e.to),e.port])
  ];
}

export function mountChecks(model, notify) {
  const button = document.getElementById('checkGraph');
  button.onclick = async () => {
    let project;
    try { project = validate(model); }
    catch (err) { notify(err.message); return; }
    const payload = JSON.stringify(topology(project));
    const linked = new Set(project.edges.map(e => e.to + ':' + e.port));
    const missing = project.nodes.reduce((sum,n) => {
      for (let p=0;p<inputs(n.type);p++) if (!linked.has(n.id+':'+p)) sum++;
      return sum;
    },0);
    const issues = [];
    if (!project.nodes.some(n => n.type === 'output')) issues.push('no output');
    if (missing) issues.push(missing+' open inputs');
    const summary = ['Browser graph valid', ...issues].join(' · ');
    button.disabled = true;
    notify(summary + ' · Checking Rattle…');
    let result;
    try {
      const response = await fetch('/check', {method:'POST', body:payload,
        headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(8000)});
      result = response.ok ? 'Rattle topology passed' : response.status === 503 ?
        'Rattle executable unavailable' : response.status === 422 ?
        'Rattle rejected topology' : 'Native check failed';
    } catch { result = 'Native check unavailable'; }
    finally { button.disabled = false; }
    notify(JSON.stringify(topology(model)) === payload ? summary+' · '+result : 'Graph changed. Run Check again.');
  };
}
