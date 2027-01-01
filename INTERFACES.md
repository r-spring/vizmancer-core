# INTERFACES v5
owner=coordinator; master=this repo copy; change=PR touching only this file + notice to affected owners; impl never diverges silently.
sigs=normative for names,arg order,types,semantics; if rattle 3237c1496 rejects a sig: minimal fix + PR here.

## global
rattle=3237c1496bb7566637d2bacf51c67d8c984d4e56 (newest as of 2026-12-27)
lang: default `#![dialect(Rust)]` per .rt module (contracts allowed there; .rs files can't hold them, so no .rs); lib root plain: `mod all; pub use all::*;` with the attribute inside all.rt; plain-Rattle modules allowed for stronger proofs; `#![targets("x86_64-linux")]`; safety proof mandatory, functional contracts only where they matter; ref rattle/tests/dialect/README.md, rattle/docs/REFERENCE.md L81-141; proof checking ON in every build,local+CI; `--unproved`,`proved = False`,unproved modules forbidden; tests mandatory
link: no Bazel for our crates (its FFI rule links Rust std). Steps: `rattle imports` -> `cc` image -> `rattle verdict --image image --axiom PATH..` (never `link --unproved`); exact cmds=:build. ref: rattle/compiler/backend/abi/ffi/README.md
C libs: libc(all) vulkan(gfx) asound(audio); nothing else. midi = /dev/snd/seq via libc. win = X11 wire protocol over unix socket, no libX11/libxcb
axioms: only contracts of extern C fns (unavoidable at OS boundary); keep minimal+true, list each in crate CRATE.txt line3 `axioms=..`; no other axioms
deps: std only. `base` = the one crate every new crate may import; existing leaf crates stay import-free; also gltf->json, draw2d->gfx,shade,font. app/tests join the rest. Shared data = plain slices per ##data
errors: a crate importing base uses base::Fail + codes; leaf crates: own `#[derive(Drop)] pub struct Fail{pub code:i32,pub msg:String}`; fallible fn -> Result<T,Fail>; no panic on bad input or missing device
handles: owned struct, Drop frees OS resource; single-thread use unless stated
tests: headless; missing device => print `SKIP <reason>`, exit 0, never count as pass

## tree (dir=owner)
build/ .github/ :build  gfx/ :gfx  shade/ :shade  png/ :png  audio/ :audio  win/ :win
json/ math/ dsp/ mesh/ gltf/ font/ draw2d/ net/ osc/ midi/ dmx/ compare/ base/ : owner=same name
per crate: src/lib.rt tests/ CRATE.txt(line1 `deps=..`, line2 `clibs=..`, line3 `axioms=..`; empty = none, core+std implied)
root: INTERFACES.md SOURCES.md(append 1 line: `subsys|design|source|url/section`) LICENSE(GPL-3.0) 

## data
img8: &[u8] RGBA8 row-major BOTTOM-left origin (row 0 = bottom) tight stride=w*4 len=w*h*4; texture rows likewise. Only png files and window output flip.
pcm: &[f32] interleaved nominal [-1,1]; frames=len/ch
spirv: &[u32] host-endian word0=0x07230203 version 1.3..1.6 valid for Vulkan 1.3
color: textures linear unless fmt says srgb; png returns stored bytes, no conversion

## build
cmd `build/vz build [crate..]` `build/vz test [crate..]` `build/vz fmt`; exit!=0 on fail; out=out/
compiler lookup order: $RATTLE, ~/.cache/vizmancer/rattle-3237c1496, /mnt/project-files/toolchain/rattle-3237c1496, download URL in build/vz
compiler accepted iff sha256=f33002fbf311d44a0c1d4df229dbcbed5bdb06e401a992fb12f615fdc35747e0; never built from source
std proofs: made once per checkout path by vz (CI caches them); not movable between paths
tests: CRATE/tests/NAME.rt = standalone program, `fn main() -> u8`, 0=pass, public API only, shared modules tests/common/; `#[test]` fns in src/ (private access) also run, one process each, no `io` clauses; stdout line `SKIP why` + exit 0 = skip; `Validation Error` in output = fail; runs under ulimit -v 4000000 (vulkan 16000000)
CI: one required check `ci` = proof-checked build+test all crates present; auto-merge needs `ci` green; no merge while `ci` absent (exception: PR adding it)

## gfx (clib vulkan, API 1.3, dynamic rendering, sync2)
enum Fmt{R8=1,R16,R16f,R32f,Rg8,Rg16,Rg16f,Rg32f,Rgba8,Rgba16,Rgba16f,Rgba32f,Rgb10a2,Rg11b10f,Rgba8Srgb=15}  f.num()->u32  f.bytes()->u64 per texel; Rgb10a2,Rg11b10f red in lowest bits
Gpu::new(validate:bool)->Result<Gpu,Fail>            // no surface needed; software ICD ok
gpu.texture(w:u32,h:u32,fmt:Fmt)->Result<Tex,Fail>   // sampled+attachment+copy src/dst
gpu.upload(t:&Tex,data:&[u8])->Result<(),Fail>       // tight rows in fmt
gpu.pass(vs:&[u32],fs:&[u32],n_tex:u32,ubo_len:u32,out:Fmt)->Result<Pass,Fail>
gpu.run(p:&Pass,dst:&Tex,src:&[&Tex],ubo:&[u8],push:&[u8])->Result<(),Fail>  // clears dst, draws 3 verts; dst not in src
gpu.readback(t:&Tex)->Result<Vec<u8>,Fail>           // waits; tight rows in fmt
t.size()->(u32,u32)  t.fmt()->Fmt
gpu.caps(f:Fmt)->Caps{sample,filter_linear,render,blend}  // unrenderable fmt can be sampled; pass refuses it as output
gpu.swizzle(t:&Tex,s:[Swz;4])->Result<Tex,Fail>  enum Swz{R,G,B,A,Zero,One}  // shares image
run: push = exactly 32 bytes, or empty = zeros.  pass: n_tex<=16; shader capabilities allowed = Matrix,Shader,ImageQuery,DerivativeControl; else Fail
later: dmabuf export for win

## shade<->gfx ABI
entry `main` both stages; vs: fullscreen tri from VertexIndex, out loc0 vec2 uv (0,0 = bottom-left)
fs: in loc0 vec2 uv; out loc0 vec4
set0 b0 = UBO std140 (absent if no params); set0 b1..bn = combined image sampler 2D, declaration order
push 32B fs: f32 time@0, f32 dt@4, u32 frame@8, u32 pad@12, vec2 res@16, vec2 pad@24

## shade
compile(src:&str)->Result<Module,Diag>
fullscreen_vs()->Vec<u32>
struct Module{pub fs:Vec<u32>,pub params:Vec<Param>,pub inputs:Vec<String>,pub ubo_len:u32}
struct Param{pub name:String,pub ty:Ty,pub off:u32,pub def:[f32;4],pub min:f32,pub max:f32}  enum Ty{F1,F2,F3,F4,I1,B1}
struct Diag{pub line:u32,pub col:u32,pub msg:String}  // 1-based
lang: subset of GLSL 4.60, listed in shade/LANG.md; source=Khronos GLSL + SPIR-V + GLSL.std.450 specs

## png
decode(b:&[u8])->Result<Image,Fail>    // all color types/depths/interlace -> img8; 16bit -> high byte
encode(w:u32,h:u32,px:&[u8])->Result<Vec<u8>,Fail>
struct Image{pub w:u32,pub h:u32,pub px:Vec<u8>}   // px bottom row first, decode and encode
decode16(b:&[u8])->Result<Image16,Fail>  encode16(w:u32,h:u32,px:&[u16])->Result<Vec<u8>,Fail>  struct Image16{pub w:u32,pub h:u32,pub px:Vec<u16>} // RGBA, bottom row first
crc32(b:&[u8])->u32  adler32(b:&[u8])->u32
inflate(b:&[u8],max:usize)->Result<Vec<u8>,Fail>  deflate(b:&[u8])->Vec<u8>   // raw RFC1951
zlib_unpack(b:&[u8],max:usize)->Result<Vec<u8>,Fail>  zlib_pack(b:&[u8])->Vec<u8>

## audio (clib asound)
struct Spec{pub rate:u32,pub ch:u32,pub period:u32}
Out::open(dev:&str,s:Spec)->Result<Out,Fail>  o.spec()->Spec  o.write(p:&[f32])->Result<(),Fail>  // blocking; recovers xrun
In::open(dev:&str,s:Spec)->Result<In,Fail>    i.spec()->Spec  i.read(p:&mut [f32])->Result<usize,Fail> // frames
wav_read(b:&[u8])->Result<Wav,Fail>  wav_write(w:&Wav)->Vec<u8> // f32; read pcm8/16/24/32,f32
struct Wav{pub rate:u32,pub ch:u32,pub pcm:Vec<f32>}
limits: ch<=32; dev chars=[A-Za-z0-9:,=_.+-], `file:`|`tee:` refused (ALSA names can run shell cmds); wav_write -> empty Vec if ch==0||ch>16383
semantics: drop Out != drain (<=~4 periods lost); In.read blocks until slice full; spec().period may differ from requested; spectrum=periodic Hann, unscaled magnitudes
fft(re:&mut [f32],im:&mut [f32],inverse:bool)->Result<(),Fail> // len pow2; inverse scales 1/n
spectrum(p:&[f32])->Result<Vec<f32>,Fail> // mono, Hann, n/2+1 magnitudes

## win
Window::open(title:&str,w:u32,h:u32)->Result<Window,Fail>  // $DISPLAY, Xauthority
w.poll()->Result<Vec<Event>,Fail>  // non-blocking
w.size()->(u32,u32)  w.present(w:u32,h:u32,px:&[u8])->Result<(),Fail>  // img8 (bottom row first); clip if size differs
enum Event{Close,Resize(u32,u32),Focus(bool),Key{code:u32,sym:u32,down:bool,mods:u32},Text(char),Move(f32,f32),Button{n:u32,down:bool},Wheel(f32,f32)}
mods bits: 0 shift 1 ctrl 2 alt 3 super; sym=X11 keysym; Button 1 left 2 mid 3 right; coords px from top-left
v1 present=PutImage; later DRI3/Present dmabuf; Wayland later behind same API

## wave2 (sigs: first PR of each = src/lib.rt sigs+contracts; once merged = normative, no copy here)
json: RFC8259, keeps key order
math: vec mat quat noise easing
dsp: windows biquad resample; pcm per ##data; fft stays in audio
mesh: OBJ PLY STL read+write
gltf: glTF 2.0 read
font: TrueType outlines+raster, no hinting
draw2d: shapes text clip over gfx
net: TCP UDP bounded queues, then HTTP WebSocket
osc: OSC 1.0 codec bytes<->msgs, no sockets
midi: msgs, SMF files, ALSA sequencer
dmx: Art-Net sACN codec bytes<->frames, no sockets
compare: img8+pcm compare with tolerance, for tests

## base (deps none; add, don't change)
Fail{code:i32,msg:String}; codes ARG=1 IO=2 FULL=3 CLOSED=4 TIMEOUT=5 PROTO=6 LIMIT=7 SHAPE=8 MISSING=9 UNSUPPORTED=10 STALE=11
Fail::from_leaf(krate:&str,msg:&str,code:i32)->Fail  // for import-free crates' errors: caller picks code, msg `<krate>: <msg>`
Id(u64) 0=none (Id::NONE, is_none, raw); Ids::new(), starting_at(u64), next()->Option<Id>
Rate::new(num:u32,den:u32)->Option<Rate> (reduced); num() den() as_f64(); Rate::last(n:i64,sample:Rate,frame:Rate)->Option<i64>
