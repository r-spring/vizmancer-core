export function mountExport(canvas, notify) {
  const shot = document.getElementById('shot');
  const full = document.getElementById('full');

  function download(blob, extension) {
    if (!blob?.size) return notify('No output captured. Try again during playback.');
    const link = document.createElement('a');
    link.download = 'Vizmancer-' + Date.now() + '.' + extension;
    link.href = URL.createObjectURL(blob);
    try {
      link.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }
  }

  shot.onclick = () => {
    try {
      canvas.toBlob(blob => download(blob, 'png'), 'image/png');
    } catch {
      notify('Cannot export this canvas as PNG.');
    }
  };
  full.disabled = !document.fullscreenEnabled || !canvas.requestFullscreen;
  full.onclick = async () => {
    try {
      if (document.fullscreenElement === canvas) await document.exitFullscreen();
      else await canvas.requestFullscreen();
    } catch {
      notify('Fullscreen is unavailable in this window.');
    }
  };

  if (!canvas.captureStream || !window.MediaRecorder?.isTypeSupported) return;
  const mimeType = ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm']
    .find(type => MediaRecorder.isTypeSupported(type));
  if (!mimeType) return;

  const record = document.createElement('button');
  record.type = 'button';
  record.title = 'Record output for up to 60 seconds or 64 MiB';
  shot.after(record);

  function reset() {
    record.textContent = 'Record WebM';
    record.disabled = false;
    record.onclick = start;
    record.style.color = '';
  }

  function start() {
    const chunks = [];
    let stream, recorder, timer, bytes = 0;
    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener('pagehide', cleanup);
      if (recorder) {
        recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
      }
      stream?.getTracks().forEach(track => track.stop());
      reset();
    }
    function fail() {
      cleanup();
      notify('Recording failed. Check browser support or try a shorter clip.');
    }
    function stop() {
      record.disabled = true;
      if (recorder.state !== 'inactive') recorder.stop();
    }
    try {
      stream = canvas.captureStream(30);
      recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: 4000000});
      recorder.ondataavailable = ({data}) => {
        if (!data.size) return;
        bytes += data.size;
        if (bytes > 64 * 1024 * 1024) {
          stop();
          notify('Reached the 64 MiB recording limit. Saving the captured portion.');
          return;
        }
        chunks.push(data);
      };
      recorder.onerror = fail;
      recorder.onstop = () => {
        cleanup();
        download(new Blob(chunks, {type: mimeType}), 'webm');
      };
      recorder.start(1000);
      record.onclick = stop;
      record.textContent = '● Stop WebM';
      record.style.color = '#ff8989';
      timer = setTimeout(stop, 60000);
      window.addEventListener('pagehide', cleanup);
      notify('Recording output for up to 60 seconds. Stop to download.');
    } catch {
      fail();
    }
  }
  reset();
}
