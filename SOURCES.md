# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
png|chunks, filters, Adam7, sample scaling, tRNS/PLTE rules, CRC-32|W3C PNG 3rd ed|https://www.w3.org/TR/png-3/ s5 s7-s13 annex D
png|zlib frame, Adler-32|RFC 1950|https://www.rfc-editor.org/rfc/rfc1950
png|deflate format, canonical codes, hashed chains, lazy matching|RFC 1951|https://www.rfc-editor.org/rfc/rfc1951 s3 s4
png|two-queue Huffman build, code length limit by halving frequencies, 10-bit decode table, block cost choice|own design|png/src/all/huffman.rt deflate.rt
png|test fixtures|own scratch generator from PNG3 + zlib module of Python; pixels compared with Pillow|png/tests/common/fixtures.rt
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
