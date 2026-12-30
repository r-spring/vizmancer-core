# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
font|sfnt directory, head, maxp, hhea, hmtx|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/otff , /head , /maxp , /hhea , /hmtx
font|cmap subtable choice, formats 0/4/6/12, symbol F0xx|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/cmap
font|loca, simple+composite glyf|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/loca , /glyf
font|GPOS pair adjustment|Microsoft OpenType spec|https://learn.microsoft.com/en-us/typography/opentype/spec/gpos , /chapter2
font|kern table|Microsoft OpenType spec; Apple TrueType RM|https://learn.microsoft.com/en-us/typography/opentype/spec/kern ; https://developer.apple.com/fonts/TrueType-Reference-Manual/RM06/Chap6kern.html
font|coverage rasteriser (signed area accumulation), quad flattening bound|own derivation|geometry
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
