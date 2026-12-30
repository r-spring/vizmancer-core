# tasks core-1: values, network, cooking
source: `core/values.md` V, `core/network.md` N, `core/cook.md` K; done = the named cases pass, lines `check` have a test of their own, errors are results and never end the program
line: piece | size model | rules | file | needs | done
- model fails twice on the same case -> next stronger one, with the failing output
- crate `graph` in the root folder; may import crate `base` only: `Rate` with `near()` (V R16), `Block` (V R1), `Id` (N R1), 32-bit conversion (V R10), picture formats; never a second definition of these. Several pieces of one builder in one pull request
- what the code of one operator gets and gives: `tasks/op.md` = DRAFT, form may still change: plan with it, do not build its pieces (op cx types rig example) or any operator before the final version arrives; settled already: `Stop` with `Ask`, restart of the cook, a type table with the plain fields name family ins many outs pars every_frame base flags
- order: rest of `base`; signatures with empty bodies of `data world cmd reads` in one pull request; then all others at once
- `ask` cooks through `op.md`: a read that must wait gives `Stop::Ask`, the source cooks, the operator's cook starts again from the beginning; that is K E2
- every rule has one owner piece, its cases run there first; `runner` runs all
data | S sonnet | V R4-R9 E1-E4: family tag, DAT data, handles for image, geometry, material data whose content others own, empty data, same-data test; CHOP data = `base` Block | graph/src/data.rt | base | checks V R4-R9 E1 E2 E4
text | M sonnet | V R11 R12 R13 R17: str, sampletext, num, on; exact rounding both ways, 64 and 32 bit | graph/src/text.rt | | cases V R11-R13 R17
names | S haiku | V R2 R3, N R3 `legalname`: channelname, unique, legalname | graph/src/names.rt | | cases V R2 R3, N `fn` lines
random | S haiku | V R14 R15 | graph/src/random.rt | | cases V R14 R15
world | M opus | N R1-R4 R7 R17: operators, networks, names, type table = the `OpDef` of `tasks/op.md` (no second description of a type; flags at start and base name of names beside it), flags, current; no public fields | graph/src/world.rt | base data names op types | cases N R1-R4 R7 R17
path | S sonnet | N R5 R6: find; relative path from one operator to another | graph/src/path.rt | world | cases N R5 R6
wire | S sonnet | N R8 R9 R24 | graph/src/wire.rt | world | cases N R8 R9
comp | S sonnet | N R10 R11 | graph/src/comp.rt | world wire | cases N R10; check R11
move | S sonnet | N R12 R13 R14 E3: delete, rename, move | graph/src/move.rt | world wire comp | cases N R12-R14 E3
copy | S sonnet | N R15 | graph/src/copy.rt | move path | cases N R15
collapse | S sonnet | N R16 E4 | graph/src/collapse.rt | move comp | cases N R16 E4
cmd | M opus | N R18 R19 R23 E1 E2: one type for all commands, JSON both ways, apply to the world completely or not at all, exact inverse | graph/src/cmd.rt | world; bodies need move copy collapse | cases N R18 R19 E2; 10000 random commands, all undone: equal to the empty project
undo | S sonnet | N R20 | graph/src/undo.rt | cmd | cases N R20
runner | S sonnet | FORMAT cases, N R21, K R19: the one case runner of the whole project: reads every file under `cases/`, runs `fn` and `do` lines, later the other kinds, prints file, case, got, want | graph/tests/cases.rt | cmd ask | all cases found and run
reads | M opus | K R4 R7: list of what a cook read, versions | graph/src/reads.rt | data world | cases K R4 R7
ask | M opus | K R1 R5 R6 R8 R9 R22 E1 E2: up-to-date test, ask and cook with a stack of its own | graph/src/ask.rt | reads | cases K R1 R5-R9 E1; check E2
ring | M opus | K R12 R13 R14: rings, earlier frame, state | graph/src/ring.rt | ask | cases K R12-R14
error | S sonnet | K R10 R11 | graph/src/error.rt | ask | cases K R10 R11
flagcook | S sonnet | K R15-R18 | graph/src/flagcook.rt | ask comp | cases K R15-R18
frame | S sonnet | K R2 R3: roots, order in a frame, frame number | graph/src/frame.rt | ask ring | cases K R2; check R3
testops | S haiku | K R20, N R22 | graph/src/testops.rt | ask | cases K R20, N R22
measure | S haiku | K R21 E3 | graph/src/measure.rt | ask | checks K R21 E3
## rest of crate `base` (lib, rate, id are there already): piece | size model | signature + contract | test; files base/src/<piece>.rt
fraction (after rate) | S sonnet | `Rate::near(x:f64)->Rate` = core.values R16: clamp 0.001..10000000, smallest den with distance <= 1e-12*x; nan 60/1; 0, negative, -inf 1/1000; inf 10000000/1; none close enough: the closest, of equals the smaller den. x = m*2^e exactly; the answer is a convergent or intermediate fraction of its continued fraction; distance test in whole numbers, formula in R16 | all R16 cases of the spec
block | M sonnet | private fields, immutable once made. `Chan::new(name,v:Vec<f64>)->Result` name by R2; `Block::new(rate,start:i64,sliced,ch:Vec<Chan>)->Result` SHAPE for unequal lengths, ARG for a double name, LIMIT above 65536 channels or 2^28 samples; readers `rate() start() sliced() len() end() chans() find(name)`, `Chan: name() samples()`; `into_parts()` to build the next one. No `&mut` access. `empty()` no channels, rate 60, start 0, not sliced, len 0. `same(&Block)->bool` = R9 (nan equals nan, 0 equals -0). Graph shares it by counted pointer | cases of R1 R2 R8 R9; every refusal
pcm (after block) | S haiku | `to_pcm(&Block)->Vec<f32>` interleaved, nearest, beyond range -> infinity (R10); `from_pcm(&[f32],ch,rate,start)->Result<Block,Fail>` names chan1.. | f32 values round trip exact; length not divisible by ch: SHAPE
pix | S haiku | `Pix`: 22 formats of the table; `Store`: 14 stored kinds, `#[repr(u32)]`, numbers of the table; `store() channels() bytes() stride(w:u32)->Option<usize>`; `read(p:Pix,m:[f32;4])->[f32;4]` `write(p,rgba)->[f32;4]` by the table; `flip_rows(px:&mut [u8],w:u32,h:u32,s:Store)->Result<(),Fail>` | table; overflow -> None; flip twice = same; wrong length: SHAPE
pixcodec (after pix) | M sonnet | `pack(s:Store,v:[f32;4],out:&mut [u8])->Result`, `unpack(s:Store,b:&[u8])->Result<[f32;4],Fail>`, little endian, one pixel; storing: fixed n bit: nan to 0, clamp 0..1, floor(x*(2^n-1)+.5); 10/11-bit floats: negative to 0, nearest, above the largest finite value inf; 16/32-bit float: nearest, no clamp; packed kinds as in Vulkan's A2B10G10R10_UNORM_PACK32, B10G11R11_UFLOAT_PACK32 | per kind ties, nan, inf, negative, too large; all 65536 half floats that are not nan round trip
## stored kinds: number name channels bytes; gfx Fmt uses the same names and numbers, a test in the first crate that has both compares every line
1 R8 1 1 | 2 R16 1 2 | 3 R16f 1 2 | 4 R32f 1 4 | 5 Rg8 2 2 | 6 Rg16 2 4 | 7 Rg16f 2 4 | 8 Rg32f 2 8 | 9 Rgba8 4 4 | 10 Rgba16 4 8 | 11 Rgba16f 4 8 | 12 Rgba32f 4 16 | 13 Rgb10a2 4 4 | 14 Rg11b10f 3 4 ; gfx only: 15 Rgba8Srgb 4 4
## pix table: name | stored kind | read as r,g,b,a
rgba8fixed Rgba8 | rgba16fixed Rgba16 | rgba16float Rgba16f | rgba32float Rgba32f | rgb10a2fixed Rgb10a2 : r,g,b,a
rgba11float Rg11b10f : r,g,b,1
mono8fixed R8 | mono16fixed R16 | mono16float R16f | mono32float R32f : r,r,r,1
rg8fixed Rg8 | rg16fixed Rg16 | rg16float Rg16f | rg32float Rg32f : r,g,0,1
a8fixed R8 | a16fixed R16 | a16float R16f | a32float R32f : 0,0,0,r
monoalpha8fixed Rg8 | monoalpha16fixed Rg16 | monoalpha16float Rg16f | monoalpha32float Rg32f : r,r,r,g
