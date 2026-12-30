# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
dmx|Art-Net ArtDmx packet layout (ID, OpCode 0x5000 LE, ProtVer 14, Net/SubUni, Length BE)|Art-Net 4 specification, Artistic Licence Holdings, ArtDmx section|public spec (artisticlicence.com Art-Net 4 PDF)
dmx|sACN E1.31 data packet layout (126-byte root/framing/DMP, flags+length, vectors, universe 1..63999)|ANSI E1.31-2018 Lightweight streaming protocol for DMX512 over ACN|public standard (ESTA)
dmx|sACN multicast 239.255.hi.lo|ANSI E1.31-2018 multicast addressing section|public standard (ESTA)
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
