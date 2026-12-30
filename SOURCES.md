# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
gfx|structs, constants, commands|Vulkan 1.3 registry header vulkan_core.h 1.3.275 (Apache-2.0)|https://github.com/KhronosGroup/Vulkan-Headers
gfx|instance/device/memory/image setup, sync2 barriers, dynamic rendering, descriptors, batch+fence|Vulkan 1.3 specification|https://registry.khronos.org/vulkan/specs/1.3/html/
gfx|module checks, test shader assembler|SPIR-V specification|https://registry.khronos.org/SPIR-V/specs/unified1/SPIRV.html
gfx|foreign contracts as axioms, slice as trailing addr+len, one-variant enum as null|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md
gfx|memcpy, bcopy|POSIX.1-2001|memcpy(3) bcopy(3)
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
