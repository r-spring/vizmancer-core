# op: what the code of one operator gets and gives; crate graph, files graph/src/{op,cx,types,rig}.rt
own design, v2. rules named K N V M T = specs core.cook, network, values, parameters, time. S<100 M<300 lines. Signatures merged together with `data world cmd reads`, before `ask` and every operator. Host and Cx grow by new calls only
## rules for operator code
1. cook = read everything, then compute, then put out. A read that needs another operator to cook first returns Err(Stop::Ask): pass it on with `?`; the graph cooks that one, then calls cook again from the start. So no nested calls (K E2), and only inputs that are read are asked (K R6)
2. nothing before the last read has an effect outside. Outputs, info, warn(), state, spare_if_same, keep, taken pulses of a start that ended in Ask are thrown away; warnings set by the graph itself (K R12) stay. Such a start is no cook in `?cooks`; its time counts for the cook that ends; "still cooking" in K R12 includes waiting for a restart
3. no global, no `static` with content, no `thread_local!`, no `unsafe`; nothing kept outside State
4. what fails: `Err(Stop::Fail(text))` = K R10. A parameter without usable result: the read itself gives Fail `parameter <name>: <reason>`
## rules for graph and rig, one implementation (piece reads)
5. list of reads of this cook with their answers is kept over restarts. Read j of the new start, same call as j in the list: listed answer, no new test, expression not worked out again; first different call: list cut there. So at most reads+1 starts, same result as nested calls
6. mark "a read is pending" is set by the host, not taken from the return value: mark set + any return = restart; Ask returned without mark = Fail `ask without read`; more than reads+2 starts = Fail `cook does not settle`
7. read after `service()` = Fail `read after service`, also when it would have been answered
8. state: host keeps the state from the end of the operator's last cooked frame and the newest one; every cook in one frame starts from the former (K R14); Fail leaves it as it was
9. user scripts can't start again: the host keeps a running script over restarts and it goes on where it waited; operator code sees Ask until it has ended. Nesting of waiting scripts limited to 64, then error in the script; cook given up: its waiting script ends with an error. Rule 9 is settled together with the script interface: reads and rig build only "a read may stay pending over several starts"
## types (op.rt)
enum Stop{Ask, Fail(String)}
type Cook = fn(&mut Cx)->Result<(),Stop>
enum Family{Top,Chop,Sop,Pop,Dat,Mat,Comp}  enum Flag{..} = N R17  struct Op(Id)  enum Val{F(f64),I(i64),B(bool),S(String)}
enum Kind{Float,Int,Toggle,Str,Pulse,Momentary,Color,File,FileSave,Folder,Header,Python,Menu,StrMenu,Op(Option<Family>),Sequence}   // = FORMAT types; a narrower limit such as `op(COMP panel)` = rule of that operator
enum Def{F(f64),I(i64),B(bool),S(&'static str)}   // a static can't hold a String
enum Root{No, Always, While(usize)}   // K R2 cooks every frame: While = number of a toggle parameter, tested by the graph without a cook
struct OpDef{name:&'static str, family:Family, base:&'static str, flags:&'static [Flag], ins:&'static [InDef], many:bool, outs:&'static [Family], pars:&'static [ParDef], shared:&'static [ParDef], root:Root, entries:Option<fn(&mut Cx,usize)->Result<Vec<(String,String)>,Stop>>, cook:Cook}
- name `flipTOP`; base = first part of a new operator's name, "" = type name without family; flags = on at creation beyond the usual ones; many = last input repeats; shared = parameters of the family, one static per family, pages after the own ones; entries = menus filled at run time, called outside any cook with a Cx of its own; its reads belong to the parameter; such a menu is read with text(p), menu(p) = Fail; COMP types: ins, outs empty, connectors from inside, cook = `comp_cook` which does nothing
struct InDef{family:Family, need:bool, label:&'static str}
struct ParDef{name,label,page,help,off:&'static str, kind:Kind, default:Def, lo,hi:Option<f64>, slider:(f64,f64), menu:&'static [(&'static str,&'static str)], sep:bool, row:u8, seq:Option<usize>}   // 1 field of a param line; row = place in a group `t{x,y,z}` from 0; seq = number of the sequence parameter it belongs to, name then `value` of `const0value`; off = text of the condition
- always written `OpDef{name:"flipTOP",cook,..OpDef::NONE}`, `ParDef{name:"flipx",..ParDef::NONE}`; a full literal is refused by the check, so new fields touch no operator; tests make About the same way
## Cx<'a> (cx.rt) = {host:&'a mut dyn Host, old:Option<&'a dyn State>, ..}
i = position in ins. p = position in pars; shared ones: SHARED+position, SHARED=65536, same number in every operator of a family. Constants `FLIPX` written by the tool, never by hand
reads:
input(i)->Result<Option<Data>,Stop>            // None: not wired; needed one: Fail `input <i> missing` (K R11)
inputs()->Result<usize,Stop>                   // wires of the repeating input. all()->Result<Vec<Option<Data>>,Stop> = all of them, asked in one go
num(p) int(p) on(p) text(p) menu(p)            // Result<f64|i64|bool|String|usize,Stop>, by M R4 R5; menu = entry number; wrong kind = Fail
blocks(p)->Result<usize,Stop>  num_at(p,b) int_at on_at text_at menu_at    // sequences, M R14
pulsed(p)->Result<bool,Stop>                   // M R9; taken by every cook that ends, also with Fail
find(p)->Result<Option<Op>,Stop>  finds(p)->Result<Vec<Op>,Stop>    // operator(s) an `op` parameter leads to, order N
data(op,out)->Result<Option<Data>,Stop>        // K R4; last(op,out) = earlier frame, K R13
par_of(op,name)->Result<Option<Val>,Stop>      about(op)->Result<About,Stop>  // About{name,path,type_name:String, family:Family, flags:Vec<Flag>, children:Vec<Op>}
frame()->u64  time()->f64  step()->u32         // time = nearest double of the exact fraction; step = frames gone since the frame before, 0 while time stands (T R2 R4); cook again next frame it is asked
timeline(op:Option<Op>)->Result<Tl,Stop>       // own or another's; the read = which time component is in effect (T R11). Then one call per value, each a read of its own, so an operator that uses only the frame is not out of date when the seconds change:
tl_frame(t)->Result<i64,Stop> tl_pos(t)->(i128,i128) exact fraction  tl_seconds(t)->f64 tl_rate(t)->Rate tl_play(t)->i8 (-1 0 1, T R9) tl_range(t)->[i64;4] start end rangestart rangeend  tl_tempo(t)->f64 tl_sig(t)->(i64,i64) tl_looped(t)->bool (T R13)    // all in Result<..,Stop>
slice(rate:Rate)->Option<(i64,i64)>            // first and last sample due in this frame, base Rate::last; None: none due or time stands -> keep()
not reads:
state::<T:Any>()->Option<&'a T>  set_state(T)  // borrowed from old, so usable beside the other calls. Never changed in place; long buffers = `base::Tape`, a copy shares its pieces
out(k,Data)                                    // wrong family = Fail; not called = empty data
keep()                                         // outputs of the last frame stay, version not raised; also while background work runs
spare_if_same()                                // version goes up only when the new data differ (K R7)
warn(text)  info(name,Val)                     // info = `info:` lines of the spec
again()                                        // cook again next frame: counts as reading the frame number
service::<T:Any>()->Option<&mut T>             // only after the last read. Borrows Cx: take, use, let go, then out(); never two at once. None -> as the spec says, else Fail
## services: the only list; new one = change here. Signatures of Pictures, Sound, Devices follow; until then operators that need them wait
type | crate | gives | for tests
Pictures | pictures | gfx + compiled shaders + texture pool; passes run in the order given | software driver, records passes
Sound | sound | blocks to and from sound devices | records, plays given samples
Devices | devices | one inbox and outbox per open device | scripted readings
Jobs | work | give a closure to a thread, look for its result in a later frame | runs at once or after n frames
- each: a named struct without type parameters with `for_tests()`. Devices: what came in is taken once per frame (K R3 step 6), the same for all operators; what goes out is queued and sent in step 8, never during the cook
## proof limits, tried 2026-12-27
proves without proof text: static tables with `fn` pointers, `&mut dyn Host`, `Box<dyn State>` stored + dropped, `&dyn Any` -> downcast_ref, `&mut dyn Any` -> downcast_mut, `?`, boxed closures, `Arc<Mutex<Box<dyn Any+Send>>>` read in a thread. Bound `T: Any`, not `'static`. State and service types: no type parameters, wrap a `Vec<f32>`. Never `Box<dyn Any>::downcast`, `Rc<dyn Any>::downcast` (trial passes, verdict refuses). Not tried: `..NONE` inside a static, sending a job to a thread and reading it from State -> pieces op, jobs try it first
## Types (types.rt)
`add(&'static OpDef)->Result<(),Fail>` refuses a double or malformed name, double parameter, default outside lo..hi, seq that is no Sequence; `find(name)->Option<&'static OpDef>`; `names()` sorted. Data shares by `Arc`, so a job can take an input without a copy
operator crate `ops-<family>/`: imports base, graph and the crate of a service it uses. 1 operator = 1 file `src/<name>.rt`; `lib.rt` (`mod` lines + `pub fn all()->&'static [&'static OpDef]`) is written by the tool from the folder, never by hand
## pieces
op | S opus | op.rt | `..NONE` form builds, proves, runs in a static; 1 made-up OpDef
cx (after op) | M sonnet | cx.rt: Cx over Host, conversions, throw-away | with rig: a start with Ask leaves no trace; wrong kind; unwired; read after service
types (after op) | S haiku | types.rt | every refusal; order of names
rig (after cx, reads) | M sonnet | rig.rt: Host without a graph, on the list and mark of piece reads; inputs, parameters, frame set by hand; answers Ask at chosen reads; counts reads, starts, expressions | rules 5-8; expression counted once over 3 restarts; swallowed Ask restarts; made-up Ask fails; X changed by Y's cook ends
twice (after rig) | S sonnet | test helper: every operator case runs without Ask and with Ask at every read; outputs, info, warnings, state, service calls equal | an operator with an effect before a read is caught
gen | M sonnet | graph/tools/gen.py: from the param, in, out lines of a spec: `pars`, constants, ins, outs of `src/<name>.rt` between marks; `lib.rt` from the folder; `--check` for the checks: file = spec, lib.rt current, no full literal | made-up spec with sequence, group, separator, run-time menu; changed default is red
jobs (after rig) | S opus | crate work as service Jobs | job to a thread and back into State, with verdict; dropped operator ends its job
example (after all) | M sonnet | graph/tests/op_example.rt, the pattern to copy: CHOP with input; sliced CHOP with slice+keep; DAT; state; error; pulse; sequence; shared page | each twice; later on the graph with the same source
example_top (after example, Pictures) | S sonnet | first picture operator through Pictures, in ops-top | pixels right on the software driver
