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
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
