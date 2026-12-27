# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
mesh|OBJ ASCII read/write, fan triangulation, index rules|Wavefront OBJ format description (public)|community OBJ format spec, sections v/vt/vn/f
mesh|PLY ascii+binary_little_endian read, binary write|Greg Turk PLY format, 1994 (public)|PLY header and element/property description
mesh|STL binary+ASCII read, binary write, ASCII detection by length|3D Systems StereoLithography format (public)|binary layout 84+50n; ASCII facet grammar
