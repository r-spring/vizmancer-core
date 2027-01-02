const X0 = 40, Y0 = 40, DX = 205, DY = 170;
const node = (id, type, col, row, params = {}) => ({ id, type, x: X0 + DX * col, y: Y0 + DY * row, params });
const edge = (from, to, port = 0) => ({ from, to, port });

export function presets() {
  return [
    {
      name: "Prismatic Bloom",
      selected: "petals",
      nodes: [
        {...node("petals", "stripes", 0, 0, {count: 9, angle: 20, speed: 0.25, low: "#15172e", high: "#ff8559"}),
          label: "Pulse", tracks: {angle: [{time:0,value:20},{time:8,value:130},{time:16,value:20}]}},
        node("fold", "kaleidoscope", 1, 0, {segments: 7, speed: 4}),
        node("wash", "gradient", 1, 1, {low: "#07555c", high: "#470a62", speed: -7}),
        node("mix", "blend", 2, 0, {mix: 0.85, mode: 1}),
        node("out", "output", 3, 0)
      ],
      edges: [edge("petals","fold"), edge("fold","mix"), edge("wash","mix",1), edge("mix","out")]
    },
    {
      name: "Orbit Study",
      selected: "ring",
      nodes: [
        {...node("ring", "geometry", 0, 0), mods:{tilt:{source:'sine',rate:0.12,depth:0.45,cc:1}}},
        node("echo", "feedback", 1, 0, {decay:0.72, zoom:1.05, angle:2}),
        node("out", "output", 2, 0)
      ],
      edges: [edge("ring","echo"),edge("echo","out")]
    },
    {
      name: "Signal Trace",
      selected: "series",
      nodes: [node("series","plot",0,0),node("out","output",1,0)],
      edges: [edge("series","out")]
    },
    {
      name: "Aurora Veil",
      nodes: [
        node("veil", "noise", 0, 0, { scale: 2.2, speed: 0.12, detail: 3, low: "#02121f", high: "#37f5b4" }),
        node("sky", "gradient", 0, 1, { angle: 90, speed: 5, low: "#1b0b45", high: "#1fb6ff" }),
        node("drift", "transform", 1, 0, { scale: 1.6, angle: 18, speed: 8 }),
        node("glow", "blend", 2, 0, { mix: 0.7, mode: 1 }),
        node("grade", "levels", 3, 0, { contrast: 1.15, saturation: 1.35 }),
        node("out", "output", 4, 0),
      ],
      edges: [
        edge("veil", "drift"), edge("drift", "glow"), edge("sky", "glow", 1),
        edge("glow", "grade"), edge("grade", "out"),
      ],
      selected: "glow",
    },
    {
      name: "Molten Core",
      nodes: [
        node("magma", "noise", 0, 0, { scale: 5, speed: 0.45, detail: 6, low: "#1a0000", high: "#ff7a00" }),
        node("crust", "noise", 0, 1, { scale: 9, speed: 0.1, detail: 5, low: "#050505", high: "#ffe2b0" }),
        node("cracks", "blend", 1, 0, { mix: 0.85, mode: 2 }),
        node("ember", "color", 1, 1, { color: "#ff2a12" }),
        node("heat", "blend", 2, 0, { mix: 0.45, mode: 3 }),
        node("sear", "levels", 3, 0, { contrast: 1.6, saturation: 1.2 }),
        node("out", "output", 4, 0),
      ],
      edges: [
        edge("magma", "cracks"), edge("crust", "cracks", 1), edge("cracks", "heat"),
        edge("ember", "heat", 1), edge("heat", "sear"), edge("sear", "out"),
      ],
      selected: "heat",
    },
    {
      name: "Prism Sweep",
      nodes: [
        node("bands", "gradient", 0, 0, { angle: 0, speed: 50, low: "#ff0080", high: "#00e5ff" }),
        node("cross", "gradient", 0, 1, { angle: 90, speed: 30, low: "#ffe600", high: "#3d00ff" }),
        node("spin", "transform", 1, 1, { scale: 2.5, angle: 45, speed: 25 }),
        node("weave", "blend", 2, 0, { mix: 0.5, mode: 3 }),
        node("tilt", "transform", 3, 0, { scale: 1.2, angle: 30 }),
        node("punch", "levels", 4, 0, { contrast: 1.3, saturation: 1.6 }),
        node("out", "output", 5, 0),
      ],
      edges: [
        edge("bands", "weave"), edge("cross", "spin"), edge("spin", "weave", 1),
        edge("weave", "tilt"), edge("tilt", "punch"), edge("punch", "out"),
      ],
      selected: "spin",
    },
    {
      name: "Ink Wash",
      nodes: [
        node("ink", "noise", 0, 0, { scale: 1.4, speed: 0.04, detail: 6, low: "#f4ecd8", high: "#101018" }),
        node("bleed", "transform", 1, 0, { scale: 0.7, angle: 90 }),
        node("paper", "color", 1, 1, { color: "#e9dcc0" }),
        node("stain", "blend", 2, 0, { mix: 0.6, mode: 2 }),
        node("shade", "gradient", 2, 1, { angle: 90, speed: 0, low: "#4a3f38", high: "#ffffff" }),
        node("fade", "blend", 3, 0, { mix: 0.5, mode: 2 }),
        node("wash", "levels", 4, 0, { contrast: 1.4, saturation: 0.35 }),
        node("out", "output", 5, 0),
      ],
      edges: [
        edge("ink", "bleed"), edge("bleed", "stain"), edge("paper", "stain", 1),
        edge("stain", "fade"), edge("shade", "fade", 1), edge("fade", "wash"), edge("wash", "out"),
      ],
      selected: "wash",
    },
    {
      name: "Velvet Tiles",
      nodes: [
        node("tiles", "checker", 0, 0, { columns: 11, low: "#140535", high: "#fe4f8d" }),
        node("turn", "transform", 1, 0, { scale: 2.1, angle: 24, speed: 8 }),
        node("soft", "blur", 2, 0, { radius: 23 }),
        node("out", "output", 3, 0),
      ],
      edges: [edge("tiles", "turn"), edge("turn", "soft"), edge("soft", "out")],
      selected: "soft",
    },
    {
      name: "Arcade Tide",
      nodes: [
        node("tide", "noise", 0, 0, { scale: 4, speed: 0.6, detail: 2, low: "#041429", high: "#54ffdd" }),
        node("blocks", "pixelate", 1, 0, { size: 30 }),
        node("grid", "checker", 1, 1, { columns: 32, low: "#11164b", high: "#feee45" }),
        node("light", "blend", 2, 0, { mix: 0.8, mode: 3 }),
        node("out", "output", 3, 0),
      ],
      edges: [
        edge("tide", "blocks"), edge("blocks", "light"), edge("grid", "light", 1), edge("light", "out"),
      ],
      selected: "blocks",
    },
    {
      name: "Solar Negative",
      nodes: [
        node("dusk", "gradient", 0, 0, { angle: -40, speed: -16, low: "#002b7d", high: "#f6eecc" }),
        node("film", "invert", 1, 0, { amount: 1 }),
        node("grain", "noise", 1, 1, { scale: 10, speed: 0.18, detail: 6, low: "#14090c", high: "#ffdfae" }),
        node("print", "blend", 2, 0, { mix: 0.9, mode: 3 }),
        node("out", "output", 3, 0),
      ],
      edges: [
        edge("dusk", "film"), edge("film", "print"), edge("grain", "print", 1), edge("print", "out"),
      ],
      selected: "film",
    },
  ];
}
