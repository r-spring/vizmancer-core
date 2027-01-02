// Browser resources stay outside the serializable project and undo snapshots.
const sources = new Map();
const panels = new WeakMap();
const changed = () => document.dispatchEvent(new Event('vz-media-change'));
const valid = entry => sources.get(entry.id) === entry;

function release(entry) {
  if (!valid(entry)) return;
  sources.delete(entry.id);
  const el = entry.el;
  el.onerror = el.onloadeddata = el.onseeked = el.onload = null;
  if (el instanceof HTMLMediaElement) {
    el.pause();
    el.srcObject?.getTracks().forEach(track => track.stop());
    el.srcObject = null;
  }
  el.removeAttribute('src');
  if (el instanceof HTMLMediaElement) el.load();
  if (entry.url) URL.revokeObjectURL(entry.url);
  entry.context?.close().catch(() => {});
  entry.refresh?.();
}

export function clearMedia() {
  for (const entry of sources.values()) release(entry);
}
globalThis.window?.addEventListener('pagehide', clearMedia);
globalThis.document?.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  for (const entry of sources.values()) {
    if (entry.type === 'camera') release(entry);
    else entry.el.pause?.();
  }
});

function prepareAudio(entry) {
  const context = entry.context = new AudioContext();
  const analyser = entry.analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  context.createMediaElementSource(entry.el).connect(analyser).connect(context.destination);
  entry.samples = new Uint8Array(analyser.fftSize);
  const canvas = entry.canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  context.resume().catch(() => {});
}

function waveform({canvas, analyser, samples}) {
  const g = canvas.getContext('2d');
  analyser.getByteTimeDomainData(samples);
  g.fillStyle = '#0c1421';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.strokeStyle = '#70efc3';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i < samples.length; i++) {
    g.lineTo(i * canvas.width / (samples.length - 1), samples[i] * canvas.height / 256);
  }
  g.stroke();
  return canvas;
}

export function mediaFrame(node) {
  const entry = sources.get(node.id);
  if (!entry || entry.type !== node.type) return null;
  const el = entry.el;
  if (entry.type === 'image') return el.complete && el.naturalWidth ? el : null;
  if (el.readyState < 2) return null;
  return entry.type === 'audio' ? waveform(entry) : el;
}

export function syncMedia(model, playing, timeSeconds, speed = 1) {
  if (!sources.size) return;
  const active = new Map(model.nodes.map(node => [node.id, node.type]));
  for (const entry of sources.values()) {
    const {el, type, id} = entry;
    if (active.get(id) !== type) {
      release(entry);
      continue;
    }
    if (type === 'image' || type === 'camera') continue;
    if (el.playbackRate !== speed) el.playbackRate = speed;
    if (!playing && !el.paused) el.pause();
    if (!Number.isFinite(el.duration) || !el.duration) continue;
    const t = timeSeconds % el.duration;
    if (!el.seeking && Math.abs(el.currentTime - t) > (playing ? .18 : .005)) el.currentTime = t;
    if (playing && el.paused && !entry.blocked && !entry.starting) {
      entry.starting = true;
      el.play().catch(error => {
        if (error.name === 'AbortError' || !valid(entry)) return;
        entry.blocked = true;
        entry.refresh();
      }).finally(() => { entry.starting = false; });
    }
  }
}

export function mountMedia(host, node, notify) {
  if (!node) return;
  const {type, id} = node;
  if (!['image','video','audio','camera'].includes(type)) return;
  const camera = type === 'camera';
  const box = document.createElement('div');
  box.style.cssText = 'margin:10px 16px;display:grid;gap:8px;overflow-wrap:anywhere';
  host.append(box);
  const button = (label, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = fn;
    box.append(b);
  };
  function refresh() {
    box.replaceChildren();
    const entry = sources.get(id);
    const note = document.createElement('small');
    note.textContent = camera ? 'Camera stops when you leave this tab.' :
      'Local only. Pack to include files, or reattach after opening a normal save.';
    box.append(note);
    if (entry && entry.type === type) {
      entry.refresh = refresh;
      box.append(entry.name);
      if (entry.blocked || (entry.context && entry.context.state === 'suspended')) {
        button('Enable playback', () => {
          entry.context?.resume().catch(() => {});
          entry.blocked = false;
          changed();
          refresh();
        });
      }
      button(camera ? 'Stop camera' : 'Detach', () => { release(entry); changed(); });
    }
    if (camera) {
      if (!entry) button('Start camera', () => attach());
    } else {
      const picker = document.createElement('input');
      picker.type = 'file';
      picker.accept = type + '/*';
      picker.setAttribute('aria-label', 'Choose local ' + type);
      picker.onchange = () => { if (picker.files[0]) attach(picker.files[0]); };
      box.append(picker);
    }
  }
  const attach = file => attachSource(node, file, refresh, notify);
  panels.set(node, refresh);
  refresh();
}

export function attachedFiles(model) {
  const files = [];
  for (const node of model.nodes) {
    const entry = sources.get(node.id);
    if (entry?.type === node.type && entry.file && node.type !== 'camera') {
      files.push({id: node.id, file: entry.file});
    }
  }
  return files;
}

export function restoreFiles(model, files, notify) {
  for (const {id, file} of files) {
    const node = model.nodes.find(n => n.id === id);
    if (node && node.type !== 'camera') {
      attachSource(node, file, panels.get(node) || (() => {}), notify);
    }
  }
}

async function attachSource({id, type}, file, refresh, notify) {
  const camera = type === 'camera';
  if (sources.has(id)) release(sources.get(id));
  const el = document.createElement(camera ? 'video' : type === 'image' ? 'img' : type);
  const entry = {id, type, el, refresh, file, name: file?.name ?? 'Requesting camera…'};
  sources.set(id, entry);
  refresh();
  function fail() {
    if (!valid(entry)) return;
    release(entry);
    notify(camera ? 'Camera unavailable or permission denied.' : 'Unable to open this ' + type + ' file.');
    changed();
  }
  el.onerror = fail;
  try {
    if (type === 'image') el.onload = changed;
    else {
      el.muted = type !== 'audio';
      el.playsInline = true;
      el.loop = !camera;
      el.onloadeddata = el.onseeked = changed;
    }
    if (camera) {
      const stream = await navigator.mediaDevices.getUserMedia({video:true, audio:false});
      if (!valid(entry) || document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        release(entry);
        return;
      }
      stream.getVideoTracks()[0].onended = fail;
      el.srcObject = stream;
      await el.play();
      entry.name = 'Camera live';
      entry.refresh();
    } else {
      if (type === 'audio') {
        prepareAudio(entry);
        entry.context.onstatechange = () => { if (valid(entry)) entry.refresh(); };
      }
      entry.url = URL.createObjectURL(file);
      el.src = entry.url;
    }
    changed();
  } catch {
    fail();
  }
}
