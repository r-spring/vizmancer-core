# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
math/quat|unit-quaternion rotations, slerp, mat4|textbook quaternion algebra|Hamilton product; Euler-Rodrigues rotation formula; Shoemake slerp
math/vec|f32 V2/V3/V4 ops, cross, normalize, lerp|textbook linear algebra|standard vector algebra; IEEE 754 binary32
math/noise|hash lattice, 8 (2D) / 12 (3D) direction gradients, quintic fade, clamped output|textbook gradient and value noise (Perlin fade curve, lattice hashing)|K. Perlin, "Improving Noise", SIGGRAPH 2002
math/easing|easing curves (quad, cubic, sine, expo, circ, back, elastic, bounce)|textbook easing curve formulas (polynomial, trigonometric, exponential, back, elastic, bounce)|https://dlmf.nist.gov/4 (elementary functions); constant-restitution bouncing ball kinematics
math/mat|column-major 4x4 f32, Laplace-expansion inverse, GL clip depth [-1,1]|textbook linear algebra|Laplace expansion by 2x2 minors; OpenGL right-handed view/projection convention (from general knowledge, no code copied)
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
