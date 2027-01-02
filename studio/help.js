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
      <dd>Click the graph and press <kbd>Tab</kbd> to find a node by name or purpose. Drag from an
        output port to an input port. Connect the chain to Output to see changes
        live. Right-click a wire to remove it.</dd>
      <dt>Move around</dt>
      <dd>Drag a node to move it or drag the background to pan. Use the wheel
        to zoom. Press <kbd>F</kbd> in the graph to fit all nodes.
        Use Layout to arrange the graph automatically.</dd>
      <dt>Work with a group</dt>
      <dd>Hold <kbd>Shift</kbd> and drag the background to select a rectangle.
        Shift-click nodes to toggle them or press <kbd>Ctrl+A</kbd> to select all.
        Drag the selection to move it together.</dd>
      <dt>Edit a node</dt>
      <dd>Select a node to edit its label and parameters. Toggle bypass on
        an effect to pass its input through unchanged. Press <kbd>Ctrl+D</kbd> to
        duplicate it or <kbd>Delete</kbd> to remove it.</dd>
      <dt>Animate a value</dt>
      <dd>Pause, choose a time on the timeline and set a keyframe for a numeric
        parameter. Move to another time, change the value and set another keyframe.
        Press play to see the transition.</dd>
      <dt>Use your own media</dt>
      <dd>Add an Image, Video or Audio node and choose a local file. Use Pack to include up to 12 files totaling 32 MiB. Save and autosave keep only
        the graph, so reattach files when reopening JSON. Select Camera to start a live feed
        when you grant access.</dd>
      <dt>Drive a parameter</dt>
      <dd>Choose a modulation source and depth in the inspector. Pointer X and Y
        follow the cursor. MIDI CC requires enabling the device in this session.</dd>
      <dt>Reuse a network</dt>
      <dd>Select nodes and use Snippets to keep a reusable group in this browser.
        Layout arranges the graph by dependency.</dd>
      <dt>Check connections</dt>
      <dd>Check graph validates the project and reports open inputs.
        The optional Rattle checker checks wiring only. It does not prove image output.</dd>
      <dt>Preview and export</dt>
      <dd>Select a node and press <kbd>V</kbd> to preview it. Press
        <kbd>V</kbd> again on that node to return to Output.</dd>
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
