# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
draw2d|exact pixel area of a line by integrating a clamped linear function, winding as signed area|own derivation (Green's theorem)|draw2d/STREAM.md
draw2d|16px tile lists, winding carried from the left per pixel row, one fullscreen pass|own derivation|draw2d/STREAM.md
draw2d|over, multiply, screen, plus on premultiplied color|W3C Compositing and Blending Level 1|https://www.w3.org/TR/compositing-1/
draw2d|sRGB transfer function|IEC 61966-2-1 values as restated by W3C CSS Color 4|https://www.w3.org/TR/css-color-4/
draw2d|tiles.frag language|GLSL 4.60 specification|https://registry.khronos.org/OpenGL/specs/gl/GLSLangSpec.4.60.html
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
