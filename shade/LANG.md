# shade LANG v2 = subset of GLSL 4.60 fragment shaders + conveniences
purpose=GLSL fragment source -> SPIR-V 1.3 (Vulkan 1.3); api=INTERFACES.md##shade; norm=Khronos GLSL 4.60.8 (S x.y = its section); anything not listed here behaves as the spec says or is refused with a message
goal=artists paste common fragment shaders (desktop GL, compat profile, ES 1.00/3.00) and run them with few or no edits; every refusal names the thing and says in plain words what to change
impl: pre.rt(text->tokens, preprocessor) parse.rt(tokens->ast.rt) check.rt(ast->ir.rt, names+types) builtin.rt(function overloads) fold.rt(constants) emit.rt(ir->SPIR-V) asm.rt(words) vs.rt

## host interface
sampler: `uniform sampler2D name;` -> Module.inputs, set0 binding 1.. in declaration order (`a, b` lists ok)
param: `uniform T name [= const];` T in float vec2 vec3 vec4 int bool -> Module.params, set0 binding0 std140
param default: initializer = constant expression (S4.3.3, implicit conv ok), omitted=0/false
param range: comment on the declaration's last line, first thing in it `LO..HI` or `LO to HI`: `uniform float gain = 1.0; // 0..4` ; `uniform vec3 tint = vec3(1); // 0 to 2 colour of glow`. applies to every declarator of that declaration. omitted: lo=min(0,def..) hi=max(1,def..). LO<=HI and defs inside else err. ignored on bool/samplers. other comments = plain comments
host values, no declaration needed; a `uniform` of same name+type without initializer = the host value; any other declaration of the name, in any scope, hides it (an initializer or another type makes it a param): float time (s) ; float dt (s) ; int frame ; vec2 res (px) ; vec2 uv (0..1, 0,0=bottom-left)
in: at most one `in|varying vec2 NAME;` (any name, opt. layout/interpolation qualifiers) = uv ; other `in` refused
out: `out vec4 NAME;` (any name, at most one) or gl_FragColor / gl_FragData[0] (compat) ; starts (0,0,0,0)
gl_FragCoord: vec4 px, y up, .z=0 .w=1 ; gl_FragDepth, other gl_* refused
layout(...) parsed, content ignored ; explicit binding/set/location never change the order above
Param std140: float int bool align4 size4; vec2 8/8; vec3 16/12; vec4 16/16; ubo_len round up 16; 0 if none. host writes f32 LE / i32 / bool u32 0|1. Param.def: int,bool as f32; unused 0

## preprocessor (S3.3)
#version N [core|compatibility|es] first or anywhere: accepted, ignored ; #extension, #pragma, #line ignored ; #error -> Diag
#define object+function-like (incl. ## no; `#` no), #undef, #if #ifdef #ifndef #elif #else #endif, defined, int expr ; __LINE__ __FILE__=0 __VERSION__=460 ; GL_ES undefined ; line continuation `\`
unknown name in #if = 0 ; same #define twice ok, a different one err ; range = first comment after the `;` on its line, else plain
limits: name|number 1024 chars, macro params 256, expansion work 4M tokens, array dims 32
macro expansion result <=1M tokens, depth <=64 ; tokens from a macro carry position of its use

## accepted
types: void bool int uint float, [biu]vec2..4, mat2..4 matCxR, arrays (sized, or sized by initializer; arrays of arrays), structs (opt. with declarators), sampler2D as uniform or function parameter (passed on whole)
qualifiers: const in out inout uniform varying ; ignored: precision statements, lowp mediump highp, flat smooth noperspective centroid, invariant, precise, layout(...)
literals S4.1.3-4: dec octal hex, u, floats with f/F, `1.` `.5` ; 
expr S5: all operators incl ++ -- op= ?: && || ^^ bit ops shifts % , ; swizzles xyzw rgba stpq, also as lvalue ; .length() ; array/struct/matrix/vector constructors ; {..} initializer lists ; == != on every type but samplers ; short circuit and ?: evaluate only what is chosen
stmt S6: decl (lists), expr, if else, for while do (no declaration in while/for condition), switch (fallthrough), break continue return discard, blocks
functions: overloads, prototypes, in/out/inout/const params (copied), arrays+structs as params/results ; recursion refused ; `for` body and its header, and a function's body and params, share a scope ; user fn may redefine a builtin's signature
globals: const, plain (initializer any expr; set at start of main in order)
implicit conv S4.1.10: int->uint, int|uint->float, same for vectors
uninitialized variables = 0
builtins S8 (float genType unless said): radians degrees sin cos tan asin acos atan(1,2) sinh cosh tanh asinh acosh atanh ; pow exp log exp2 log2 sqrt inversesqrt ; abs sign floor trunc round roundEven ceil fract mod min max clamp mix(float, bool selector) step smoothstep isnan isinf fma modf ldexp frexp floatBitsToInt floatBitsToUint intBitsToFloat uintBitsToFloat (int/uint overloads for abs sign min max clamp mix) ; length distance dot cross normalize faceforward reflect refract ; matrixCompMult outerProduct transpose determinant inverse ; lessThan.. equal notEqual any all not ; bitCount bitfieldReverse bitfieldExtract bitfieldInsert findLSB findMSB ; packUnorm2x16 packSnorm2x16 packUnorm4x8 packSnorm4x8 packHalf2x16 + unpack* ; dFdx dFdy fwidth + Fine/Coarse
  textures(sampler2D): texture(s,p[,bias]) textureLod textureGrad textureOffset textureLodOffset texelFetch texelFetchOffset textureSize textureProj ; compat texture2D texture2DLod texture2DProj ; no mipmaps: lod/bias/grad args evaluated then lod 0 used
smoothstep: falling edges ok, equal edges give 0 or 1 by side

## deviations
while, do, for without condition: stop after 65536 turns ; for with condition: no cap
int / and % by 0: divisor 0 acts as 1 ; INT_MIN/-1 wraps ; float->int out of range clamps ; index out of range clamps to the array/vector/matrix
texelFetch outside clamps to the edge
nesting (blocks+expr tree) <=200 ; src <=1MiB ; samplers <=16 ; params <=256 ; array total <=65536 components ; ids <=4194303

## refused with advice
other samplers/images, uniform of other types (uint, ivec, mat, struct, array), interface/uniform/buffer blocks, double/dvec, atomics, subroutine, attribute, gl_FragDepth, 2nd out, recursion, #include, geometry/compute things, missing main, `mainImage`-style files without main: say to add `void main()`

## Diag
col=1-based byte column ; first error only ; pos: binary op wrong types=the operator ; preprocessor=its `#` ; unsupported type=the type ; not assignable=the thing written ; swizzle/field=the name after the dot ; wrong arg/no overload=function name ; unknown name=it ; assignment type=the `=` ; missing main=eof ; declaration=its name ; else first token of expr/stmt ; eof=1 past last byte ; msgs plain english, names in `backticks`, types in GLSL spelling
