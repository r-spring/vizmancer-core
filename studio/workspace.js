export function mountWorkspace(canvas, invalidate) {
  const split = document.getElementById('split');
  const sidebar = document.getElementById('sidebar');
  const resolution = document.getElementById('resolution');
  const main = split.parentElement;
  const min = 300;
  const max = () => Math.max(min, Math.min(900, main.clientWidth - 340));
  let preferred = null;
  try {
    const saved = Number(localStorage.getItem('vizmancer.sidebar.width'));
    if (Number.isFinite(saved) && saved >= min) preferred = saved;
  } catch { /* Width remains session-local when storage is blocked. */ }

  function resize() {
    if (preferred === null) main.style.removeProperty('--side');
    else main.style.setProperty('--side', Math.min(max(), preferred) + 'px');
    split.setAttribute('aria-valuemin', min);
    split.setAttribute('aria-valuemax', max());
    split.setAttribute('aria-valuenow', Math.min(max(), sidebar.offsetWidth));
  }
  function saveWidth() {
    try {
      if (preferred === null) localStorage.removeItem('vizmancer.sidebar.width');
      else localStorage.setItem('vizmancer.sidebar.width', String(preferred));
    } catch { /* Keep the current layout. */ }
  }
  function setWidth(width) {
    preferred = Math.round(Math.max(min, Math.min(max(), width)));
    resize();
  }
  split.onpointerdown = event => {
    if (event.button === 0 && event.isPrimary) split.setPointerCapture(event.pointerId);
  };
  split.onpointermove = event => {
    if (split.hasPointerCapture(event.pointerId)) {
      setWidth(main.getBoundingClientRect().right - event.clientX - split.offsetWidth / 2);
    }
  };
  split.onlostpointercapture = saveWidth;
  split.ondblclick = () => {
    preferred = null;
    resize();
    saveWidth();
  };
  split.onkeydown = event => {
    const step = event.shiftKey ? 50 : 10;
    const widths = { ArrowLeft: sidebar.offsetWidth + step, ArrowRight: sidebar.offsetWidth - step, Home: min, End: max() };
    if (!Object.hasOwn(widths, event.key)) return;
    event.preventDefault();
    setWidth(widths[event.key]);
    saveWidth();
  };
  window.addEventListener('resize', resize);
  resize();

  for (const button of sidebar.querySelectorAll('.fold')) {
    const panel = document.getElementById(button.getAttribute('aria-controls'));
    button.onclick = () => {
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) invalidate();
    };
  }
  document.getElementById('full').addEventListener('click', () => {
    if (canvas.hidden) sidebar.querySelector('[aria-controls="screen"]').click();
  }, true);
  resolution.onchange = () => {
    canvas.width = Number(resolution.value);
    canvas.height = canvas.width * 9 / 16;
    invalidate();
  };
}
