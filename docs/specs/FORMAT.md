# FORMAT
spec = complete source for one piece; nothing outside these files + the public standards they cite is needed or allowed. Missing/contradictory -> issue with label `spec-question`, title `<id> rule <n>: <question>`; do not guess
## files
- `terms.md` vocabulary | `core/` values, network, cooking, time, parameters, patterns | `ops/<FAMILY>/<name>.md` one operator each; `ops/<FAMILY>/_*.md` rules + parameters several operators of the family share | `lang/` expressions, script API, callbacks | `component/` reusable components | `project/` files | `editor/`, `editor/panel/` | `devices/protocols/`
- `cases/` test vectors, run unchanged: `cases/TOP/blur.jsonl` for blurTOP, `cases/core/time.jsonl` for core.time
- `index.jsonl` generated: `{id,file,state,work,needs,open,hash}`; state draft | checked. Build from checked only. `packs.jsonl` = what came when, with hashes; `tasks/<pack>.md` = small build tasks with size and model. An id named here that is not in the folder comes with a later pack: leave that part out until then
- FAMILY: TOP images, CHOP channels of samples, SOP geometry on the processor, POP point sets on the graphics card, DAT text and tables, MAT materials, COMP components. id = type name `blurTOP`; others `<folder>.<file>`
## spec file
parts in this order, empty ones left out; content starts on the next line, one item per line, no indent
- `# <id>` first line | `title:` name shown to people | `does:` one sentence
- `work:` `<S|M|L> <light|standard|strong>`: S under 100 lines of code, M under 300, L more; model strength that should build it: light = formulas given, no choices; standard; strong = own algorithm or shared design
- `needs:` ids whose rules apply, with the rules that those need themselves; `id#R3` one rule; never repeated here
- `in:` `<n> <FAMILY> need|may: <role>`, `0.. <FAMILY> need|may: <role>` = any count, `core.network#R9`; from 0 | `out:` `<n> <FAMILY>: <shape of result>`; COMPs leave out `in:` and `out:`, their connectors come from the In and Out operators inside
- `param:` `page: <name>` = page of the parameter dialog; `--` = separator line above the next; else `name | label | type | default | range | effect`, in order of display
  - `t{x,y,z}` = parameters tx ty tz in one row; defaults separated by spaces, one = all equal; `const<n>name` = belongs to block n of sequence `const`, from 0
  - type: `float int toggle str pulse momentary color file filesave folder header python menu(name=Label,..) strmenu(..)` (a new entry begins only at a comma followed by `name=`; other commas belong to the label) (free text with suggestions), bare `menu` `strmenu` = entries appear at run time, a rule says from where; `op(<FAMILY>)` (path) `sequence(<blocks>)`
  - range: `lo..hi` = enforced, either side may be missing; `lo~hi` = span of the slider only
  - effect starting with `(off) <condition>:` = greyed out while all others are at their default; can be used while the condition holds
- `fn:` `name(args) | result | meaning` = functions that cases call; no operator, not visible to people
- `info:` `name | type | meaning` = values the operator reports | `callback:` `name(args) | when it is called` = script hooks
- editor specs: `state:` `name | type | default | project|layout|user|session|live | meaning`; `layout:` `L<n> <region, order, size>`; `command:` `id | label | key or - | context | enabled when | effect`; `pointer:` `gesture | on | effect`
- `rule:` `R<n> <mark> <statement>`, a later rule wins over an earlier one; `edge:` `E<n> <mark> <statement>` = limits, empty/wrong input, errors
  - mark: `!` exact, cases compare it | `~` any method inside the stated tolerance | `+` free choice, a later version may change it
- `open:` `O<n> <question>; meanwhile <behaviour to build now>`; does not block building
## cases
one JSON object per line, all lines of a file run unchanged by one runner. `t` unique in the file, `rule` = what it tests; `want` and `got` compared part by part; `null` in want: in `do` and `fn` cases compared like any value (nothing found, no wire, no result), in the other kinds = not compared; whole numbers, text, names, counts and order exactly, other numbers by `|got-want| <= tol*max(1,|want|)`; `"nan" "inf" "-inf"` as text, also in inputs and arguments of number functions. Five kinds, told apart by their key:
- `in` or `params`: one operator. `{"t":"T1","rule":["R1"],"in":[v,null],"params":{"size":3},"frames":1,"fps":60,"out":0,"want":v,"tol":1e-6}`: `in` = value per input connector, null = no wire, left out = none; `params` = values that differ from the default, by full name (`const0value`); block count of sequence `const` = `"const":2`; `"expr":{"size":"absTime.frame*2"}` = parameters in expression mode; `frames` = frames run, 1; `fps` 60; `out` = output connector, 0; `want` = output after the last frame, with `"each":true` a list with one entry per frame; `info` = `{name:value}` after the last frame; `"warning":1` = the operator shows a warning after the last frame, 0 = none, left out = not compared. An operator without input connectors that reads a device: `in[0]` = the reading, its form is in the spec. `"project":{name:value}` = project settings that differ from the default, names in the spec. In place of an input or a parameter value `{"per_frame":[v0,v1,..]}`: entry k in frame k (from 0), then the last one stays
- `do`: commands to a new empty project, `core.network` lists them; `want` = answers of the `?` commands in order; a refused command that is not a `?` command also answers `{"error":true}`
- `fn`: `{"fn":"num","args":["1e3"],"want":1000}` = function named under `fn:` of the spec
- `check`: `{"t":"T9","rule":["R4"],"check":"<sentence>"}` = to be shown by a test of your own; `want` not needed
- a spec may define another key in a rule
### values
- parameter: float, int -> number | toggle -> 0, 1 | str, file, folder, header, python, op -> text | menu -> name of the item, not its label | pulse, momentary -> 1 in the frame of the press, else 0 | groups (`t{x,y,z}`, colours) -> each parameter by its own name
- CHOP `{"rate":60,"start":0,"ch":{"chan1":[0,1]}}` order counts; `rate` 60, `start` 0 when left out; in want: left out = not compared
- TOP `{"w":2,"h":1,"px":[[r,g,b,a],..]}` rows from the bottom, or `"fill":[r,g,b,a]`, in want also `"at":[[x,y,[r,g,b,a]],..]`; in want also `"aspect"`; numbers = stored components as the shader reads them, alpha already multiplied in; inputs are made as `rgba32float` unless `"format":"rgba8fixed"` or another of the 22 names in `TOP._family`; shorter names `r8 rg16f rgba32f` .. = `mono8fixed rg16float rgba32float` ..; `tol` left out = 1/255
- DAT `{"text":".."}` or `{"table":[["a","b"],..]}` | SOP, POP, MAT: `_family.md`, where `"absent":[names]` in want = must not exist in the output, for CHOP and DAT tables too | error of the operator `{"error":true}`
## notation
- `x[c,i]` channel c sample i; `p` = pixel centre in 0..1, origin bottom left; `px` = pixels; `a.rgb`, `a.a` colour, alpha
- `clamp(x,lo,hi)`, `mix(a,b,t)=a+(b-a)*t`, `smooth(t)=t*t*(3-2t)`, `mod(a,b)=a-b*floor(a/b)`, `sat(x)=clamp(x,0,1)`
- numbers = 64-bit float on the processor, 32-bit on the graphics card, unless stated
- `tol` left out: 1e-6, images 1/255
