export function mountTransport(draw) {
  const play = document.getElementById('play');
  const reset = document.getElementById('reset');
  const tick = document.getElementById('tick');
  const duration = 30, frameRate = 30;
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 0;
  slider.max = duration;
  slider.step = 'any';
  slider.value = 0;
  slider.style.cssText = 'flex:1 0 100px;width:auto;max-width:720px';
  slider.setAttribute('aria-label', 'Timeline in seconds');

  function button(text, title, handler) {
    const control = document.createElement('button');
    control.textContent = text;
    control.title = title;
    control.setAttribute('aria-label', title);
    control.style.padding = '3px 6px';
    control.onclick = handler;
    return control;
  }

  function boundary(name, value) {
    const label = document.createElement('label');
    label.style.cssText = 'display:flex;gap:4px;padding:0;color:#aeb8c6';
    const field = document.createElement('input');
    field.type = 'number';
    field.min = 0;
    field.max = duration;
    field.step = 0.01;
    field.value = value;
    field.style.cssText = 'width:62px;padding:3px;background:#101216;color:#e6eaf1;border:1px solid #383f49;border-radius:4px';
    field.title = name + ' point in seconds';
    label.append(name, field);
    field.onchange = () => {
      const next = field.valueAsNumber;
      if (Number.isFinite(next)) {
        if (name === 'In') start = Math.max(0, Math.min(end - 1/frameRate, next));
        else end = Math.min(duration, Math.max(start + 1/frameRate, next));
      }
      field.value = Number((name === 'In' ? start : end).toFixed(4));
      slider.min = start;
      slider.max = end;
      seek(seconds);
    };
    return label;
  }

  let start = 0, end = duration;
  let playing = true, looping = true, scrubbing = false;
  let seconds = 0, anchor = null, lastDraw = -Infinity, pending = 0;
  let frames = 0, sample = null;
  const speed = document.createElement('select');
  speed.setAttribute('aria-label', 'Playback speed');
  speed.style.padding = '3px';
  for (const rate of [0.25, 0.5, 1, 1.5, 2, 4]) speed.add(new Option(rate + '×', rate));
  speed.value = '1';
  speed.onchange = () => seek(seconds);

  const loop = button('Loop', 'Loop playback range', () => {
    looping = !looping;
    updateControls();
  });
  const fps = document.createElement('span');
  fps.style.cssText = 'font:12px monospace;color:#aeb8c6;min-width:6ch';
  reset.after(button('◀', 'Previous frame (,)', () => step(-1)),
              button('▶', 'Next frame (.)', () => step(1)));
  tick.after(boundary('In', start), slider, boundary('Out', end), loop, speed, fps);
  reset.title = 'Return to in point';
  reset.setAttribute('aria-label', reset.title);
  play.title = 'Play or pause (Space)';

  function updateControls() {
    play.textContent = playing ? 'Pause' : 'Play';
    loop.setAttribute('aria-pressed', String(looping));
    loop.style.color = looping ? '#70efc3' : '#aeb8c6';
    fps.textContent = playing ? '— fps' : 'Paused';
    sample = anchor = null;
    frames = 0;
  }

  function invalidate() {
    if (!pending && !document.hidden) pending = requestAnimationFrame(frame);
  }

  function frame(now) {
    pending = 0;
    if (document.hidden) return;
    const running = playing && !scrubbing;
    if (running && anchor !== null && now - lastDraw < 1000 / frameRate - 0.1) return invalidate();
    lastDraw = now;
    if (running) {
      if (anchor !== null) seconds += (now - anchor) * Number(speed.value) / 1000;
      anchor = now;
      if (seconds >= end) {
        if (looping) seconds = start + (seconds - start) % (end - start);
        else {
          seconds = end;
          playing = false;
          updateControls();
        }
      }
    }
    slider.value = seconds;
    tick.textContent = seconds.toFixed(3).padStart(6, '0') + ' s';
    draw(seconds, playing && !scrubbing, Number(speed.value));
    if (!playing || scrubbing) return;
    if (sample === null) sample = now;
    else frames++;
    if (now - sample >= 1000) {
      fps.textContent = Math.round(1000 * frames / (now - sample)) + ' fps';
      sample = now;
      frames = 0;
    }
    invalidate();
  }

  function seek(value, pause = false) {
    if (!Number.isFinite(value)) return;
    if (pause) playing = false;
    seconds = Math.max(start, Math.min(end, value));
    updateControls();
    invalidate();
  }

  function step(direction) {
    seek(seconds + direction / frameRate, true);
  }

  function toggle() {
    playing = !playing;
    seek(playing && seconds >= end ? start : seconds);
  }
  play.addEventListener('click', toggle);
  reset.addEventListener('click', () => seek(start));
  slider.addEventListener('pointerdown', event => {
    slider.setPointerCapture(event.pointerId);
    scrubbing = true;
    invalidate();
  });
  slider.addEventListener('lostpointercapture', () => {
    scrubbing = false;
    updateControls();
    invalidate();
  });
  slider.addEventListener('input', () => seek(slider.valueAsNumber));
  document.addEventListener('vz-seek', event => seek(event.detail, true));
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.isContentEditable || event.target.closest('input,select,textarea,button')) return;
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) toggle();
    } else if (event.key === ',' || event.key === '.') {
      event.preventDefault();
      step(event.key === ',' ? -1 : 1);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (pending) cancelAnimationFrame(pending);
    pending = 0;
    scrubbing = false;
    updateControls();
    if (document.hidden) draw(seconds, false, Number(speed.value));
    else invalidate();
  });
  updateControls();
  invalidate();
  return invalidate;
}
