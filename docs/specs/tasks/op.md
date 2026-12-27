# op: what the code of one operator gets and gives; crate graph, files graph/src/{op,cx,types,rig}.rt
own design. rules named K N V M = specs core.cook, network, values, parameters. S<100 M<300 lines. Signatures merged together with `data world cmd reads`, before `ask` and every operator
## rule for all operator code
cook = read everything first, then compute, then put out. A read that needs another operator to cook first returns Err(Stop::Ask): pass it on with `?`; the graph cooks that one and calls cook again from the start. So no nested calls (K E2) and an operator that reads only one input asks only that one (K R6). Nothing before the last read may have an effect outside; outputs, info, warnings, state, spare_if_same, taken pulses of a cook that ended in Ask are thrown away
no global, no `static` with content, no `thread_local!`, no `unsafe` in operator files; nothing kept outside State
## types (op.rt)
enum Stop{Ask, Fail(String)}                  // Fail = K R10: outputs empty, text shown
type Cook = fn(&mut Cx)->Result<(),Stop>
struct OpDef{name:&'static str, family:Family, ins:&'static [InDef], many:bool, outs:&'static [Family], pars:&'static [ParDef], every_frame:bool, base:&'static str, flags:&'static [Flag], cook:Cook}   // name `flipTOP`; many = last input repeats; base = first part of a new operator's name, "" = type name without family (N R4); flags = switched on at creation beyond the usual ones (N R17), Flag = the enum of piece world
struct InDef{family:Family, need:bool, label:&'static str}
struct ParDef{name,label,page:&'static str, kind:Kind, default:Val, hard:(Option<f64>,Option<f64>), slider:(f64,f64), menu:&'static [(&'static str,&'static str)]}   // = one line of the spec's param table
trait State{fn any(&self)->&dyn Any}        // a named struct; its Drop closes devices and files
## Cx (cx.rt), a struct around `&mut dyn Host`; i = position in ins, p = position in pars (each operator file has `const FLIPX:usize=0;` ..)
input(i)->Result<Option<Data>,Stop>           // None: nothing wired; needed one unwired: Fail `input <i> missing` (K R11)
inputs()->usize                                // wired ones of a repeating input, counts as read
num(p) int(p) on(p) text(p) menu(p)->Result<f64|i64|bool|String|usize,Stop>    // after M R4 R5; menu = entry number; wrong kind = Fail naming the parameter
pulsed(p)->Result<bool,Stop>                   // M R9; taken only when the cook ends well
find(p)->Result<Option<Op>,Stop>               // operator an `op` parameter leads to; written down as read
data(op,out)->Result<Option<Data>,Stop>       // K R4; last(op,out) = earlier frame, K R13
frame()->u64  time()->f64  step()->u32         // step = frames gone since the frame before, 0 while time stands (core.time R2 R4); each counts as read: cooks again next frame it is asked
slice(rate:Rate)->Option<(i64,i64)>            // first and last sample due in this frame, None: none due or time stands, keep the old data; core.time, base Rate::last; counts as read
state::<T>()->Option<&T>  set_state(T)         // K R14: state is always that of the last finished frame, the new one replaces it when the cook ends well. Large content: counted pointer inside
out(k,Data)                                    // not called = empty data of that family
warn(text)                                     // K R10
info(name:&str,Val)                            // value the operator reports, `info:` lines of a spec; cases compare it under the key `info`
spare_if_same()                                // version goes up only when the new data differ (K R7)
service::<T>()->Option<&mut T>                 // what the program offers, by type: pictures+shaders, sound, worker pool. None -> Fail or fallback as the spec says. After the last read only
again()                                        // background work not ready: counts as reading the frame number
## host + types
trait Host = the same calls by number, no generics; implemented by the graph (piece ask) and by the rig
Types (types.rt): `add(&'static OpDef)->Result<(),Fail>` refuses a double or malformed name, a double parameter, default outside hard; `find(name)->Option<&'static OpDef>`; `names()` sorted. Every operator crate: `pub fn all()->&'static [&'static OpDef]`
operator crate `ops-<family>/`: imports base, graph; pictures also gfx, shade. 1 operator = 1 file `src/<name>.rt` + its cases from the spec; `lib.rt` = `mod` + list, one line each, sorted, written by the crate's owner thread only
## pieces
op | S opus | op.rt as above | builds, theorem; 1 made-up OpDef
cx (after op) | M sonnet | cx.rt: Cx over Host, conversions, throw-away on Ask | with rig: Ask leaves no trace; wrong kind; unwired
types (after op) | S haiku | types.rt | each refusal; order of names
rig (after cx) | M sonnet | rig.rt: Host without a graph: inputs, parameters, frame set by hand; can answer Ask for the first n reads; counts reads. For operator tests before the graph works | sum of two inputs right with Ask at each read; state over 3 frames; second cook in one frame gives the same
example (after rig) | S sonnet | tests/op_example.rt: one made-up operator each: CHOP, DAT, one with state, one with error, one with pulse. The pattern every operator builder copies | all pass on rig, later on the graph with the same source
