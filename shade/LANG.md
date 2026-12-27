# shade LANG v1
purpose=fragment shader source -> SPIR-V 1.3 (Vulkan 1.3); api=INTERFACES.md##shade; sources=SOURCES.md
impl: lex.rt(text->Tok) parse.rt(Tok->ast) check.rt(types) emit.rt(ast+types->asm) asm.rt(SPIR-V words) builtin.rt(fn table) vs.rt(fullscreen_vs)

## lex
utf8 src; non-ASCII only in comments; tab/CR/space=blank; `#`..eol=comment
NL=token; also `;`; dropped inside ( ) [ ]; dropped after: binary op `,` `(` `[` `{` `->` `=` `op=` `:` `..` and or not in; runs collapse
ident=[A-Za-z_][A-Za-z0-9_]*  int=[0-9]+  float=[0-9]+'.'[0-9]+(e[+-]?[0-9]+)? | [0-9]+e[+-]?[0-9]+   (`0..8` lexes 0 .. 8; `1.` `.5` invalid)
kw: input param fn out let var if else for in while break continue return and or not true false
int>2147483647 err; float not finite as f32 err
Diag col=1-based byte column; pos=first byte of offending token; eof pos=1 past last byte; pos: binary op wrong types=the operator; swizzle=its letters; wrong arg=the arg; param decl=its name; else first token of the expr

## grammar (EBNF; NL* allowed after `{` and before `}`)
file   = {NL|top} ; exactly one out
top    = "input" ident | "param" ident ":" type ["=" const] ["in" num ".." num] | "fn" ident "(" [p{"," p}] ")" "->" type block | "out" block      ; each top ends NL|eof
p      = ident ":" type
type   = f1|f2|f3|f4|i1|b1          (idents, reserved as names)
num    = ["-"] (int|float)
const  = num | "true" | "false" | "(" num {"," num} ")"
block  = "{" [stmt {NL stmt}] "}"
stmt   = ("let"|"var") ident [":" type] "=" expr | ident ["." swz] ("="|"+="|"-="|"*="|"/=") expr | "for" ident "in" expr ".." expr block | "while" expr block | "break" | "continue" | "return" expr | expr
expr   = or ; or=and{"or" and} ; and=cmp{"and" cmp} ; cmp=add[("=="|"!="|"<"|"<="|">"|">=") add]
add    = mul{("+"|"-") mul} ; mul=un{("*"|"/"|"//"|"%") un} ; un=("-"|"not") un | post ; post=prim{"." swz}
prim   = int | float | "true" | "false" | ident | ident "(" [expr{"," expr}] ")" | "(" expr ")" | if
if     = "if" expr block ["else" (block|if)]      ; `else` on same line as `}`
swz    = 1..4 of xyzw | 1..4 of rgba (no mixing)

## limits
src<=1MiB nest(expr tree depth, incl. operator chains; blocks)<=200 inputs<=16 params<=256 fn params<=16 while<=65536 iterations then exits

## types
f1..f4=f32 scalar/vec; i1=i32; b1=bool. widen: i1->f1 implicit everywhere f1 wanted; no other implicit conv
scope: names unique per scope; inner scope may shadow; fn/input/param/global/builtin names share top scope, not redefinable at top; `fn` visible only after its definition (no recursion); params immutable; inputs usable only as `src(uv)`, texel, size

## semantics
block value=last stmt if expr, else none. out block value: f4 (f3 -> alpha 1); fn block value=declared type; `return` allowed only in fn, `break|continue` only in loop; stmt after return/break/continue in same block=err
non-final expr stmt must be `if` (value dropped, must be none or never) else err "unused value"
if expr: cond b1; value used => both arms, types join(same | i1,f1->f1); arm ending in return/break/continue takes the other arm's type
if as final stmt without else => none
for: i1 bounds evaluated once, `a..b` excludes b, var immutable
and/or: both sides evaluated (exprs pure)
+ - * /: (fN,fN) (fN,f1) (f1,fN)->fN ; i1,i1->i1 for + - * (wrap); `/` always float; `//` `%` : i1,i1->i1 floor div/mod, b==0 acts as 1; `%` on floats=floor mod, broadcast as above; `//` i1 only
cmp: i1|f1 -> b1 ; == != also b1,b1
assign: target var; `v.swz = e` distinct components; e type = swz width; op= is `t = t op e`
conv/ctor: f1(i1|f1|b1) i1(f1|i1|b1)(f->i truncates, clamps to range, nan unspecified) b1(i1|f1|b1)(!=0) ; f2..f4(args f*: widths sum to N, or single f1 splat)
swizzle on f2..f4 only, component must exist
unspecified value: pow x<0; sqrt/log <0; asin/acos |x|>1; normalize(0); x/0 per IEEE driver

## globals (immutable)
uv:f2 (0,0=bottom-left, v up) time:f1 dt:f1 frame:i1 res:f2 pi:f1 tau:f1

## builtins (G=f1..f4; "bc"=f1 arg broadcasts to widest)
G->G: sign abs floor ceil fract round(half even) trunc sin cos tan asin acos atan sinh cosh tanh exp log exp2 log2 sqrt invsqrt radians degrees dx dy ; sat(clamp 0..1)
i1->i1: abs sign
bc: min max atan2 pow step(edge,x) clamp(x,lo,hi) mix(a,b,t) smoothstep(e0,e1,x; falling edges ok, equal edges unspecified) ; min max clamp also all-i1->i1
len(G)->f1 dist(G,G)->f1 dot(G,G)->f1 cross(f3,f3)->f3 norm(G)->G reflect(i,n)->G refract(i,n,eta:f1)->G
rot(v:f2,a:f1)->f2 = (x cos a - y sin a, x sin a + y cos a) ; counterclockwise
luma(f3)->f1 = dot(c,(0.2126,0.7152,0.0722))
IN(p:f2)->f4 for each input IN: sampler filter/wrap set by host, lod 0 ; texel(IN,x:i1,y:i1)->f4 clamped to edge, y=0 is the bottom row ; size(IN)->f2 pixels

## params
def omitted=0 (b1 false); scalar def splats to fN; tuple arity=N; range default lo=min(0,def..) hi=max(1,def..); range must lo<=hi, every def component in range; b1 no range
Module.params order=declaration; Param.off std140: f1,i1,b1 align4 size4; f2 8/8; f3 16/12; f4 16/16; ubo_len=round up 16; 0 if no params
host writes: f*=f32 LE; i1=i32; b1=u32 0|1 ; Param.def: i1,b1 stored as f32 value; unused comps 0
Module.inputs[k] -> set0 binding k+1; params -> set0 binding0

## example
```
input src
param gain: f1 = 1 in 0..4
param tint: f3 = (1, 0.5, 0.25)
fn ring(p: f2, r: f1) -> f1 {
  smoothstep(0.02, 0, abs(len(p) - r))
}
out {
  let p = (uv * 2 - 1) * f2(res.x / res.y, 1)
  var c = src(uv).rgb * gain
  for i in 0..4 { c += tint * ring(rot(p, time), i * 0.2 + 0.1) }
  f4(c, 1)
}
```
