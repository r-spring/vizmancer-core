# Vizmancer Studio

Run `python studio/serve.py` from the repository root. Open the loopback address printed by the server. Use `--port 0` to choose a free port. Autosave and snippets belong to the browser profile and port, so use the same port to resume a session.

## First session

1. Choose Prismatic Bloom and select Pulse. Pause playback, edit Angle and set a key at the playhead. Use the curve editor to adjust the timing.
2. Choose Orbit Study for a projected mesh with a modulated tilt. Signal Trace plots numeric columns pasted into its data field.
3. Add nodes with Tab. Drag an output to an input. Right-click a wire to disconnect it. Press V on a selected node to show its result and again to return to the output.
4. Shift-drag the background to select a group. Use Snippets to keep it for another project. Press F to frame the graph.

## Files and devices

Save writes JSON. Pack includes supported local media alongside the graph in a .vzpack file. Anyone with the pack can read those attachments. The limits are 150 nodes, 2 MiB of project metadata, 12 attached files and 32 MiB of media. Autosave, undo and snippets do not retain media bytes. Camera input and MIDI access require explicit interaction. Recording captures the output canvas only.

## Native graph check

Check graph validates project data in the browser. It submits numeric node port counts and edges to the loopback server. No media, text fields or filenames are included. The optional Linux x86-64 Rattle program constructs a graph and checks its connections. Rendering, animation and media processing run in the browser. A successful topology check covers neither their outputs nor the behavior of every operator.

Remote CI builds studio_graph and runs studio/check_native.py against the executable. On Linux, place the matching CI executable at `out/bin/studio_graph` with execute permission before using the server. The browser reports an unavailable checker separately from an invalid graph.
