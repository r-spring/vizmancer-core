export function mountHelp() {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '?';
  button.title = 'Quick guide';
  button.setAttribute('aria-label', button.title);
  button.setAttribute('aria-haspopup', 'dialog');

  const guide = document.createElement('dialog');
  guide.id = 'quick-guide';
  guide.setAttribute('aria-labelledby', 'guide-title');
  guide.innerHTML = `
    <style>
      #quick-guide {width:min(440px,92vw);max-height:85dvh;padding:22px;color:#e6eaf1;
        background:#191d24;border:1px solid #434c59;border-radius:12px;line-height:1.55}
      #quick-guide::backdrop {background:#05080cc9}
      #quick-guide h2 {margin:0;font-size:18px}
      #quick-guide dt {margin-top:16px;font-weight:600;color:#70efc3}
      #quick-guide dd {margin:4px 0;color:#d1d8e1}
      #quick-guide kbd {border:1px solid #505967;border-radius:4px;background:#272d37;
        padding:1px 4px;white-space:nowrap}
      #quick-guide form {text-align:right}
      #quick-guide button:focus-visible {outline:2px solid #70efc3;outline-offset:2px}
    </style>
    <h2 id="guide-title">Quick guide</h2>
    <dl>
      <dt>Build a live graph</dt>
      <dd>Click the graph and press <kbd>Tab</kbd> to add a node. Drag from an
        output port to an input port. Connect the chain to Output to see changes
        live. Right-click a wire to remove it.</dd>
      <dt>Move around</dt>
      <dd>Drag a node to move it or drag the background to pan. Use the wheel
        to zoom. Press <kbd>F</kbd> in the graph to fit all nodes.</dd>
      <dt>Edit a node</dt>
      <dd>Select a node to adjust its parameters. Press <kbd>Ctrl+D</kbd> to
        duplicate it or <kbd>Delete</kbd> to remove it.</dd>
      <dt>Preview and export</dt>
      <dd>Pause playback and drag the timeline to choose a frame.
        Export PNG downloads that frame. Save downloads the editable graph
        as JSON. Use Open to load it again.</dd>
    </dl>
    <form method="dialog"><button autofocus>Close</button></form>`;
  guide.addEventListener('keydown', event => event.stopPropagation());
  button.addEventListener('click', () => guide.showModal());
  document.body.append(guide);
  document.querySelector('nav').append(button);
}
