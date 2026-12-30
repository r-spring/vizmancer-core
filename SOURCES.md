# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
shade|language syntax, types, scoping, limits|own design for this project|shade/LANG.md
shade|SPIR-V words, layout, structured control flow|Khronos SPIR-V unified1|spirv.core.grammar.json + spirv.h (Ubuntu spirv-headers); spec sec 2.4, 2.11
shade|elementary functions|Khronos GLSL.std.450|extinst.glsl.std.450.grammar.json + GLSL.std.450.h
shade|uniform layout std140; undefined SRem/SMod signs|Khronos Vulkan 1.3|chapters "Shader Interfaces", "Vulkan Environment for SPIR-V"
shade|luma weights 0.2126 0.7152 0.0722|ITU-R BT.709|sec 3 luminance
shade|test generator xorshift 13,17,5|Marsaglia 2003, "Xorshift RNGs", J. Stat. Software 8(14)|sec 3
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
