const duration = 30;
const maxKeys = 301;
let playhead = 0;
let activePanel;

export function setTime(seconds) {
  if (!Number.isFinite(seconds)) return;
  playhead = Math.round(Math.max(0, Math.min(duration, seconds)) * 100) / 100;
  if (activePanel?.host.isConnected) activePanel.update();
  else activePanel = undefined;
}

export function validateTracks(node, schemaFields) {
  if (node.tracks === undefined) return {};
  if (!node.tracks || typeof node.tracks !== 'object' || Array.isArray(node.tracks))
    throw new Error('Expected animation tracks on ' + node.id);
  const tracks = {};
  for (const [key, points] of Object.entries(node.tracks)) {
    const field = schemaFields.find(f => f.key === key && Number.isFinite(f.value));
    if (!field || !Array.isArray(points) || points.length > maxKeys)
      throw new Error('Invalid animation track on ' + node.id);
    let previous = -1;
    if (points.length) tracks[key] = points.map(point => {
      const {time, value} = point ?? {};
      if (!Number.isFinite(time) || time < 0 || time > duration || time <= previous ||
          !Number.isFinite(value) || value < field.min || value > field.max ||
          (field.step === 1 && !Number.isInteger(value)))
        throw new Error('Invalid keyframe on ' + node.id + ' · ' + key);
      previous = time;
      return {time, value};
    });
  }
  return tracks;
}

// Hold the end values outside the keyed interval. Discrete modes switch at keys.
function interpolation(node, key) {
  return key === 'mode' ? 'hold' : node.interpolation?.[key] ?? 'linear';
}

function sample(points, seconds, mode) {
  let low = 0, high = points.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (points[mid].time <= seconds) low = mid + 1;
    else high = mid;
  }
  if (!low) return points[0].value;
  const left = points[low - 1], right = points[low];
  if (!right || mode === 'hold') return left.value;
  const fraction = (seconds - left.time) / (right.time - left.time);
  const t = mode === 'smooth' ? fraction * fraction * (3 - 2 * fraction) : fraction;
  return left.value + (right.value - left.value) * t;
}

export function animatedParams(node, timeSeconds = playhead) {
  if (!node.tracks) return node.params ?? {};
  const params = {...node.params};
  for (const [key, points] of Object.entries(node.tracks)) {
    if (points.length) params[key] = sample(points, timeSeconds, interpolation(node, key));
  }
  return params;
}

export function mountAnimation(host, node, edited, schemaFields) {
  const fields = (schemaFields ?? Object.entries(node.params ?? {}).map(([key, value]) =>
    ({key, value, label:key}))).filter(f => Number.isFinite(f.value));
  if (!fields.length) return;
  const el = (tag, text = '') => {
    const item = document.createElement(tag);
    item.textContent = text;
    return item;
  };
  const panel = el('div');
  const toolbar = el('div');
  toolbar.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 16px';
  const picker = el('select');
  picker.style.cssText = 'min-width:0;flex:1 1 100px';
  picker.setAttribute('aria-label', 'Animated parameter');
  for (const field of fields) picker.add(new Option(field.label, field.key));
  picker.value = (fields.find(f => node.tracks?.[f.key]?.length) ?? fields[0]).key;
  const add = el('button');
  const clear = el('button', 'Clear track');
  add.type = clear.type = 'button';
  const status = el('p');
  const list = el('div');
  list.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:0 16px;max-height:115px;overflow:auto';
  const mode = el('select');
  mode.setAttribute('aria-label', 'Interpolation');
  for (const name of ['Linear','Hold','Smooth']) mode.add(new Option(name, name.toLowerCase()));
  mode.onchange = () => {
    (node.interpolation ??= {})[picker.value] = mode.value;
    showKeys();
    edited();
  };
  const svg = (tag, attrs) => {
    const item = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attrs)) item.setAttribute(name, value);
    return item;
  };
  const graph = svg('svg',{viewBox:'0 0 320 116',preserveAspectRatio:'none'});
  graph.style.cssText='width:calc(100% - 32px);height:116px;margin:4px 16px 10px;touch-action:none;background:#101318;border-radius:4px';
  const cursor = svg('line',{y1:0,y2:116,stroke:'#ffc16c','pointer-events':'none'});
  const x = t => 8 + t * 304 / duration;
  const seek = time => document.dispatchEvent(new CustomEvent('vz-seek',{detail:time}));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi,v));
  toolbar.append(picker, mode, add, clear);
  panel.append(el('h3', 'Keyframes'), toolbar, status, graph, list);
  host.append(panel);

  function update() {
    const key = picker.value;
    const points = node.tracks?.[key] ?? [];
    const exists = points.some(p => p.time === playhead);
    add.disabled = !exists && points.length >= maxKeys;
    add.textContent = (exists ? 'Replace' : 'Key') + ' at ' + playhead.toFixed(2) + 's';
    clear.disabled = !points.length;
    cursor.setAttribute('x1', x(playhead));
    cursor.setAttribute('x2', x(playhead));
    if (!points.length) {
      status.textContent = 'Pause, set a parameter above, then key it at two different times.';
      return;
    }
    const value = sample(points, playhead, interpolation(node, key));
    status.textContent = 'Live ' + Number(value.toFixed(3)) + ' · ' + points.length +
      (points.length === 1 ? ' key' : ' keys') + (add.disabled ? ' · track full' : '');
  }

  function showKeys() {
    const key = picker.value;
    const points = node.tracks?.[key] ?? [];
    const field = fields[picker.selectedIndex];
    mode.value = interpolation(node, key);
    mode.disabled = key === 'mode';
    list.replaceChildren();
    graph.replaceChildren();
    graph.style.display = points.length ? 'block' : 'none';
    if (!points.length) return update();

    const min = field.min ?? Math.min(0,...points.map(p => p.value));
    const max = field.max ?? Math.max(1,...points.map(p => p.value));
    const y = v => 108 - (v-min)*100/(max-min);
    const curve = svg('path',{stroke:'#74deb9',fill:'none','stroke-width':2});
    for (let t = 0; t <= duration; t += 5) {
      graph.append(svg('line',{x1:x(t),x2:x(t),y1:0,y2:116,stroke:'#29313c'}));
    }
    graph.append(curve,cursor);

    function path() {
      let d = 'M8 ' + y(points[0].value);
      for (let i=1; i<points.length; i++) {
        const a=points[i-1], b=points[i];
        if (mode.value === 'hold') d += ' H'+x(b.time)+' V'+y(b.value);
        else if (mode.value === 'smooth') {
          const dx=(x(b.time)-x(a.time))/3;
          d += ' C'+[x(a.time)+dx,y(a.value),x(b.time)-dx,y(b.value),x(b.time),y(b.value)].join(' ');
        } else d += ' L'+x(b.time)+' '+y(b.value);
      }
      curve.setAttribute('d',d+' H312');
    }

    for (const point of points) {
      const row = el('div');
      row.style.cssText='display:flex;gap:4px;width:100%;align-items:center';
      const jump = el('button','↦');
      jump.title = 'Jump to key at '+point.time+'s';
      jump.setAttribute('aria-label',jump.title);
      jump.onclick = () => seek(point.time);
      const remove = el('button','×');
      remove.title = 'Delete key at '+point.time+'s';
      remove.setAttribute('aria-label',remove.title);
      remove.onclick = () => save(points.filter(p => p !== point));
      const number = (label, value, lo, hi, step) => {
        const input=el('input');
        Object.assign(input,{type:'number',value,min:lo,max:hi,step});
        input.setAttribute('aria-label',label+' at '+point.time+'s');
        input.style.cssText='flex:1 1 62px;min-width:0;width:62px;padding:4px;color:inherit;background:#101318;border:1px solid #383f49;border-radius:4px';
        return input;
      };
      const time = number('Time in seconds',point.time,0,duration,0.01);
      const value = number('Key value',point.value,min,max,field.step ?? 'any');
      row.append(jump,time,el('span','s'),value,remove);
      list.append(row);

      function move(t,v) {
        t = clamp(Number(t.toFixed(2)),0,duration);
        if (!points.some(p => p!==point && p.time===t)) point.time=t;
        point.value=clamp(field.step===1 ? Math.round(v) : Number(v.toFixed(5)),min,max);
        points.sort((a,b)=>a.time-b.time);
        time.value=point.time;
        value.value=point.value;
        dot.setAttribute('cx',x(point.time));
        dot.setAttribute('cy',y(point.value));
        path();
        seek(point.time);
      }
      time.onchange = value.onchange = () => {
        if (!Number.isFinite(time.valueAsNumber) || !Number.isFinite(value.valueAsNumber)) return showKeys();
        move(time.valueAsNumber,value.valueAsNumber);
        save(points);
      };
      const dot = svg('circle',{cx:x(point.time),cy:y(point.value),r:5,fill:'#dbfff3',stroke:'#1c7560'});
      dot.style.cursor='grab';
      graph.append(dot);
      dot.onpointerdown = e => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.preventDefault();
        dot.setPointerCapture(e.pointerId);
        seek(point.time);
      };
      dot.onpointermove = e => {
        if (!dot.hasPointerCapture(e.pointerId)) return;
        const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(graph.getScreenCTM().inverse());
        move((pos.x-8)*duration/304,min+(108-pos.y)*(max-min)/100);
      };
      dot.onlostpointercapture = () => save(points);
    }
    path();
    update();
  }

  function save(points) {
    const key = picker.value;
    if (points.length) (node.tracks ??= {})[key] = points;
    else if (node.tracks) delete node.tracks[key];
    showKeys();
    edited();
  }

  picker.onchange = showKeys;
  clear.onclick = () => save([]);
  add.onclick = () => {
    const key = picker.value;
    const value = node.params?.[key] ?? fields[picker.selectedIndex].value;
    const points = (node.tracks?.[key] ?? []).filter(p => p.time !== playhead);
    if (points.length >= maxKeys) return;
    points.push({time:playhead, value});
    save(points.sort((a,b) => a.time - b.time));
  };
  activePanel = {host:panel, update};
  showKeys();
}
