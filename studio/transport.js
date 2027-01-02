export function mountTransport(draw) {
  const play = document.getElementById('play');
  const reset = document.getElementById('reset');
  const tick = document.getElementById('tick');
  const duration = 30;
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 0;
  slider.max = duration;
  slider.step = 'any';
  slider.value = 0;
  slider.style.cssText = 'flex:1 0 120px;width:auto;max-width:720px';
  slider.setAttribute('aria-label', 'Timeline in seconds');
  const loop = document.createElement('button');
  loop.textContent = 'Loop';
  const fps = document.createElement('span');
  fps.style.cssText = 'font:12px monospace;color:#aeb8c6;min-width:6ch';
  tick.after(slider, loop, fps);
  reset.title = 'Return to start';
  reset.setAttribute('aria-label', reset.title);
  play.title = 'Play or pause (Space)';

  let playing = true, looping = true, scrubbing = false;
  let seconds = 0, anchor = null, lastDraw = -Infinity, pending = 0;
  let frames = 0, sample = null;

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
    if (now - lastDraw < 1000 / 30 - 0.1) return invalidate();
    lastDraw = now;
    if (playing && !scrubbing) {
      if (anchor !== null) seconds += (now - anchor) / 1000;
      anchor = now;
      if (seconds >= duration) {
        if (looping) seconds %= duration;
        else {
          seconds = duration;
          playing = false;
          updateControls();
        }
      }
    }
    slider.value = seconds;
    tick.textContent = seconds.toFixed(2).padStart(5, '0') + ' s';
    draw(seconds);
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

  function toggle() {
    playing = !playing;
    if (playing && seconds >= duration) seconds = 0;
    updateControls();
    invalidate();
  }
  play.addEventListener('click', toggle);
  reset.addEventListener('click', () => {
    seconds = 0;
    anchor = null;
    invalidate();
  });
  loop.addEventListener('click', () => {
    looping = !looping;
    updateControls();
  });
  slider.addEventListener('pointerdown', event => {
    slider.setPointerCapture(event.pointerId);
    scrubbing = true;
  });
  slider.addEventListener('lostpointercapture', () => {
    scrubbing = false;
    updateControls();
    invalidate();
  });
  slider.addEventListener('input', () => {
    seconds = slider.valueAsNumber;
    anchor = null;
    invalidate();
  });
  document.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.defaultPrevented || event.altKey ||
        event.ctrlKey || event.metaKey || event.target.isContentEditable ||
        event.target.closest('input,select,textarea,button')) return;
    event.preventDefault();
    if (!event.repeat) toggle();
  });
  document.addEventListener('visibilitychange', () => {
    if (pending) cancelAnimationFrame(pending);
    pending = 0;
    scrubbing = false;
    updateControls();
    invalidate();
  });
  updateControls();
  invalidate();
  return invalidate;
}
