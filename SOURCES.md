# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
gltf|data model, GLB container, accessors, node transforms, validity rules|Khronos glTF 2.0|github.com/KhronosGroup/glTF@748284c specification/2.0/Specification.adoc
gltf|base64|RFC 4648|§4
gltf|data URI|RFC 2397|§3
gltf|percent-decoding|RFC 3986|§2.1
math/quat|unit-quaternion rotations, slerp, mat4|textbook quaternion algebra|Hamilton product; Euler-Rodrigues rotation formula; Shoemake slerp
math/vec|f32 V2/V3/V4 ops, cross, normalize, lerp|textbook linear algebra|standard vector algebra; IEEE 754 binary32
math/noise|hash lattice, 8 (2D) / 12 (3D) direction gradients, quintic fade, clamped output|textbook gradient and value noise (Perlin fade curve, lattice hashing)|K. Perlin, "Improving Noise", SIGGRAPH 2002
math/easing|easing curves (quad, cubic, sine, expo, circ, back, elastic, bounce)|textbook easing curve formulas (polynomial, trigonometric, exponential, back, elastic, bounce)|https://dlmf.nist.gov/4 (elementary functions); constant-restitution bouncing ball kinematics
math/mat|column-major 4x4 f32, Laplace-expansion inverse, GL clip depth [-1,1]|textbook linear algebra|Laplace expansion by 2x2 minors; OpenGL right-handed view/projection convention (from general knowledge, no code copied)
osc|codec layout: tag i f s b T F N I, bundle "#bundle\0"+u64 timetag+i32 size items|OSC 1.0 spec|http://opensoundcontrol.org/spec-1_0 (Data Types, Message, Bundle, Address Patterns)
mesh|OBJ ASCII read/write, fan triangulation, index rules|Wavefront OBJ format description (public)|community OBJ format spec, sections v/vt/vn/f
mesh|PLY ascii+binary_little_endian read, binary write|Greg Turk PLY format, 1994 (public)|PLY header and element/property description
mesh|STL binary+ASCII read, binary write, ASCII detection by length|3D Systems StereoLithography format (public)|binary layout 84+50n; ASCII facet grammar
dmx|Art-Net ArtDmx packet layout (ID, OpCode 0x5000 LE, ProtVer 14, Net/SubUni, Length BE)|Art-Net 4 specification, Artistic Licence Holdings, ArtDmx section|public spec (artisticlicence.com Art-Net 4 PDF)
dmx|sACN E1.31 data packet layout (126-byte root/framing/DMP, flags+length, vectors, universe 1..63999)|ANSI E1.31-2018 Lightweight streaming protocol for DMX512 over ACN|public standard (ESTA)
dmx|sACN multicast 239.255.hi.lo|ANSI E1.31-2018 multicast addressing section|public standard (ESTA)
compare|tolerance compare: per-sample abs diff + max bad fraction; boundary inclusive|own design from INTERFACES.md ##compare, ##data (no external source)|INTERFACES.md ##compare
audio|PCM open/set_params/get_params/writei/readi/recover/start/close|ALSA library API reference|https://www.alsa-project.org/alsa-doc/alsa-lib/group___p_c_m.html
audio|device-name filter (file/tee plugins write files or run commands)|ALSA PCM plugins reference; own probes on libasound 1.2.11|https://www.alsa-project.org/alsa-doc/alsa-lib/pcm_plugins.html
audio|foreign contracts as axioms, handle as &'static mut of a zero-size struct|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Writing an axiom"
audio|WAVE chunks, pad byte, fmt/fact/data|IBM+Microsoft Multimedia Programming Interface and Data Specifications 1.0, 1991|RIFF; WAVE
audio|WAVE_FORMAT_EXTENSIBLE|Microsoft WAVEFORMATEXTENSIBLE|https://learn.microsoft.com/windows/win32/api/mmreg/ns-mmreg-waveformatextensible
audio|radix-2 decimation-in-time FFT|DFT definition; Cooley+Tukey 1965, Math. Comp. 19(90):297-301|whole paper
audio|spectrum: periodic Hann, unscaled magnitudes|Hann window definition|0.5-0.5cos(2*pi*i/N)
json|JSON value model, parse, write, key-order object|RFC 8259|https://www.rfc-editor.org/rfc/rfc8259 sections 2-8
net|bounded byte/datagram queues, poll-driven sockets|rattle 3237c1496 std|library/std/src/net
net|HTTP/1.1 message syntax, framing, chunked|RFC 9112, RFC 9110|9112 sec 2-7; 9110 sec 5-6
net|WebSocket handshake, framing, close|RFC 6455|sec 4-5, 7
net|SHA-1|RFC 3174|sec 3-6
net|base64|RFC 4648|sec 4
win|requests,replies,events,setup,keysym rules,legacy keysym table|X Window System Protocol, X11R7 (X.Org)|x.org/releases/current/doc/xproto/x11protocol.html secs 1,5,8-12, app A,B; table values from x11proto keysymdef.h
win|detectable autorepeat, group bits, ALPHABETIC shift/caps|X Keyboard Extension protocol (X.Org)|x.org/releases/current/doc/kbproto/xkbproto.html
win|WM_NAME WM_CLASS WM_DELETE_WINDOW|ICCCM (X.Org)|secs 4.1.2,4.2.8
win|_NET_WM_NAME _NET_WM_PING|EWMH (freedesktop.org)|specifications.freedesktop.org/wm-spec
win|cookie file format|Xsecurity, Xau docs (X.Org)|x.org/releases/current/doc/man/man7/Xsecurity.7.xhtml
win|fake input (tests only)|XTEST extension protocol (X.Org)|x.org/releases/current/doc/xextproto/xtest.html
gfx|structs, constants, commands|Vulkan 1.3 registry header vulkan_core.h 1.3.275 (Apache-2.0)|https://github.com/KhronosGroup/Vulkan-Headers
gfx|instance/device/memory/image setup, sync2 barriers, dynamic rendering, descriptors, batch+fence|Vulkan 1.3 specification|https://registry.khronos.org/vulkan/specs/1.3/html/
gfx|module checks, test shader assembler|SPIR-V specification|https://registry.khronos.org/SPIR-V/specs/unified1/SPIRV.html
gfx|foreign contracts as axioms, slice as trailing addr+len, one-variant enum as null|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md
gfx|memcpy, bcopy|POSIX.1-2001|memcpy(3) bcopy(3)
base|crate layout, Fail and codes, Rate (last sample of a frame = floor(n*sample/frame+1/2)), Id|user-supplied task spec|TASKS2.md sec 1 + planning correction 2026-12-27
base|greatest common divisor|plain maths|Euclid, Elements book VII prop 2
dsp|biquad coefficients|W3C Note Audio EQ Cookbook|https://www.w3.org/TR/audio-eq-cookbook/
dsp|window functions (rect, Hann, Hamming, Blackman, 4-term Blackman-Harris)|F.J. Harris, "On the use of windows for harmonic analysis with the DFT", Proc. IEEE 66(1), 1978|DOI 10.1109/PROC.1978.10837
dsp|resampler: band-limited reconstruction by Kaiser-windowed sinc|C.E. Shannon, "Communication in the presence of noise", Proc. IRE 37(1), 1949; J.F. Kaiser window as in Harris 1978|DOI 10.1109/JRPROC.1949.232969
draw2d|exact pixel area of a line by integrating a clamped linear function, winding as signed area|own derivation (Green's theorem)|draw2d/STREAM.md
draw2d|16px tile lists, winding carried from the left per pixel row, one fullscreen pass|own derivation|draw2d/STREAM.md
draw2d|over, multiply, screen, plus on premultiplied color|W3C Compositing and Blending Level 1|https://www.w3.org/TR/compositing-1/
draw2d|sRGB transfer function|IEC 61966-2-1 values as restated by W3C CSS Color 4|https://www.w3.org/TR/css-color-4/
draw2d|tiles.frag language|GLSL 4.60 specification|https://registry.khronos.org/OpenGL/specs/gl/GLSLangSpec.4.60.html
font|sfnt directory, head, maxp, hhea, hmtx|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/otff , /head , /maxp , /hhea , /hmtx
font|cmap subtable choice, formats 0/4/6/12, symbol F0xx|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/cmap
font|loca, simple+composite glyf|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/loca , /glyf
font|GPOS pair adjustment|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/gpos , /chapter2
font|kern table|Microsoft OpenType spec; Apple TrueType RM|https://learn.microsoft.com/en-us/typography/opentype/spec/kern ; https://developer.apple.com/fonts/TrueType-Reference-Manual/RM06/Chap6kern.html
font|coverage rasteriser (signed area accumulation), quad flattening bound|own derivation|geometry
shade|language syntax, types, preprocessor, functions|Khronos GLSL 4.60.8|https://registry.khronos.org/OpenGL/specs/gl/GLSLangSpec.4.60.html
shade|parameter ranges, host values, limits, deviations|own design for this project|shade/LANG.md
shade|name suggestions|edit distance, Levenshtein 1966|public math
shade|SPIR-V words, layout, structured control flow|Khronos SPIR-V unified1|spirv.core.grammar.json + spirv.h (Ubuntu spirv-headers); spec sec 2.4, 2.11
shade|elementary functions|Khronos GLSL.std.450|extinst.glsl.std.450.grammar.json + GLSL.std.450.h
shade|uniform layout std140; undefined SRem/SMod signs|Khronos Vulkan 1.3|chapters "Shader Interfaces", "Vulkan Environment for SPIR-V"
shade|test generator xorshift 13,17,5|Marsaglia 2003, "Xorshift RNGs", J. Stat. Software 8(14)|sec 3
shade|test shaders luma weights|ITU-R BT.601 + BT.709|0.299 0.587 0.114; 0.2126 0.7152 0.0722
midi|messages, running status|MIDI 1.0 Detailed Specification (MIDI Manufacturers Association)|channel/system messages
midi|file read/write, tempo map|Standard MIDI Files 1.0 (RP-001)|chunks, track events, meta events
midi|sequencer ioctls, event records, limits|Linux UAPI headers|sound/asequencer.h
midi|SysEx event flags, constants cross-check|alsa-lib 1.2.11 public headers|seq_event.h, seq.h, seqmid.h
png|chunks, filters, Adam7, sample scaling, tRNS/PLTE rules, CRC-32|W3C PNG 3rd ed|https://www.w3.org/TR/png-3/ s5 s7-s13 annex D
png|zlib frame, Adler-32|RFC 1950|https://www.rfc-editor.org/rfc/rfc1950
png|deflate format, canonical codes, hashed chains, lazy matching|RFC 1951|https://www.rfc-editor.org/rfc/rfc1951 s3 s4
png|two-queue Huffman build, code length limit by halving frequencies, 10-bit decode table, block cost choice|own design|png/src/all/huffman.rt deflate.rt
png|test fixtures|own scratch generator from PNG3 + zlib module of Python; pixels compared with Pillow|png/tests/common/fixtures.rt
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
specs|values, network, cooking, task plan|user-supplied spec pack core-1 (2026-12-27)|docs/specs/, hashes docs/specs/packs.jsonl
graph|text, names, hash/rand|docs/specs/core/values.md (R2 R3 R11-R15 R17), network.md R3; Rattle std fmt/parse|docs/specs/core/
base|Rate::near (bounded best fraction by continued fraction), Block/Chan (CHOP data, names, sameness)|user-supplied spec|docs/specs/core/values.md R1 R2 R8 R9 R16, docs/specs/tasks/core-1.md
base|continued fraction convergents and intermediate fractions|plain maths|Khinchin, Continued Fractions, ch. 1-2
base|to_pcm from_pcm, Pix/Store tables, flip_rows|user-supplied spec|docs/specs/core/values.md R10, docs/specs/tasks/core-1.md
base|pixel pack/unpack, packed layouts A2B10G10R10_UNORM_PACK32 B10G11R11_UFLOAT_PACK32, small floats|Vulkan 1.3 spec; IEEE 754|Vulkan "Format Definition", "Unsigned 11/10-Bit Floating-Point Numbers", "16-Bit Floating-Point Numbers"
build|in-crate tests: --tests build, harness, runner|rattle 3237c1496|rattle/tests/runner/README.md, rattle/bazel/{rules.bzl,harness/plain.rt,run_tests.sh}
graph|data: families, Image/Dat/Handle/Data, empty data, sameness|user-supplied spec|docs/specs/core/values.md R4-R9 E1-E4, docs/specs/tasks/core-1.md
graph|op: operator types, flags, Host, NONE defaults as public constants|user-supplied spec; rattle 3237c1496|docs/specs/tasks/op.md, docs/specs/core/network.md R17; rattle/compiler/proving/proof-terms/README.md "Constants and statics"
graph|world, cmd, reads interfaces: noted changes as exact inverse, wires to In/Out operators by operator, restartable read list|own design over user-supplied spec|docs/specs/core/network.md R1-R4 R7-R10 R17-R20 R23 R24, docs/specs/core/cook.md R4 R7, docs/specs/tasks/op.md rules 5-9
graph|Cx over Host: parameter conversions, throw-away of a start with Ask, no read after service|own design from task spec|docs/specs/tasks/op.md rules 2,6,7
graph|reads: list of answers replayed over restarts, cut at the first other call; one version count for all operators and parameters|own design over user-supplied spec|docs/specs/core/cook.md R4-R7, docs/specs/tasks/op.md rules 5-9
graph|world, types: id-indexed operators, one noted change = its own inverse, numbered states for undo order, type table checks|own design over user-supplied spec|docs/specs/core/network.md R1-R4 R7 R17 E1, docs/specs/tasks/op.md Types
graph|path: find and relative path, what follows leading `..` is seen from beside the last one|own design over user-supplied spec|docs/specs/core/network.md R5 R6
graph|wire: connect/unwire by connector number, `0..` kept without gaps, lost names|own design over user-supplied spec|docs/specs/core/network.md R8 R9 R24
graph|comp: In/Out connector order; 3D and panel COMPs told by `ins` of family COMP labelled object or panel|own design over user-supplied spec|docs/specs/core/network.md R10 R11
graph|move: delete, move as unhook, reparent, rehook|own design over user-supplied spec|docs/specs/core/network.md R12-R14 R17 E3
graph|copy: create all, then fields, wires, paths rewritten part by part|own design over user-supplied spec|docs/specs/core/network.md R15
graph|collapse: ports numbered, set moved, saved link lists put back with ports in between|own design over user-supplied spec|docs/specs/core/network.md R16 E4
graph|cmd, undo: commands as flat JSON lists without recursion, apply = mark and take; undo stacks of reversible steps, changes outside steps taken back first|own design over user-supplied spec; RFC 8259|docs/specs/core/network.md R18-R20 R23 E1 E2; RFC 8259 §2-§7
graph/error|query of cook errors and warnings|own design from docs/specs|docs/specs/core/cook.md R10 R11
graph/flagcook|gate by flags, out-of-date stamp from flag versions|own design from docs/specs|docs/specs/core/cook.md R15-R18
graph/frame|roots, order in a frame, step hooks|own design from docs/specs|docs/specs/core/cook.md R2 R3
graph/testops|test operator types|own design from docs/specs|docs/specs/core/cook.md R20, network.md R22
graph/measure|per operator times, unload, timer handed in by the caller|own design from docs/specs|docs/specs/core/cook.md R21 E3
graph|rig: Host without a graph on the list and mark of piece reads; other operators, frame and waits set by hand; log of ended cooks|own design over user-supplied spec|docs/specs/tasks/op.md rules 2, 5-9
graph|twice: one case run without Ask and with Ask at every read, logs compared; state and handle content by a function of the test|own design from task spec|docs/specs/tasks/op.md pieces
graph|op example: one made-up operator per pattern, cases run on rig and graph|own design over user-supplied spec|docs/specs/tasks/op.md, docs/specs/core/cook.md R6 R10 R14
work|Jobs: thread pool with one queue, job ended by a flag when its last copy is dropped, results stamped with the frame, test forms without threads|own design from task spec|docs/specs/tasks/op.md services, piece jobs
spec_gen, graph_gen|operator files from param/in/out lines between marks, lib.rt from the folder, check, search for full literals|own design from task spec|docs/specs/FORMAT.md "spec file", docs/specs/tasks/op.md piece gen
