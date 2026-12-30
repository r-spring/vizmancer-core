# SOURCES v1
rule=append 1 line per design; fmt `subsys|design|source|url/section`; src=public standards or user-supplied specs only
root|license text|GPL-3.0-or-later|/usr/share/common-licenses/GPL-3 (Debian), sha256 3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986
build|foreign link steps imports->cc image->link|rattle 3237c1496|rattle/compiler/backend/abi/ffi/README.md "Building"
build|unproved build, std crate order|rattle 3237c1496|rattle/README.md "Building without proofs"
build|compiler bootstrap stages|rattle 3237c1496|rattle/bootstrap/README.md
win|requests,replies,events,setup,keysym rules,legacy keysym table|X Window System Protocol, X11R7 (X.Org)|x.org/releases/current/doc/xproto/x11protocol.html secs 1,5,8-12, app A,B; table values from x11proto keysymdef.h
win|detectable autorepeat, group bits, ALPHABETIC shift/caps|X Keyboard Extension protocol (X.Org)|x.org/releases/current/doc/kbproto/xkbproto.html
win|WM_NAME WM_CLASS WM_DELETE_WINDOW|ICCCM (X.Org)|secs 4.1.2,4.2.8
win|_NET_WM_NAME _NET_WM_PING|EWMH (freedesktop.org)|specifications.freedesktop.org/wm-spec
win|cookie file format|Xsecurity, Xau docs (X.Org)|x.org/releases/current/doc/man/man7/Xsecurity.7.xhtml
win|fake input (tests only)|XTEST extension protocol (X.Org)|x.org/releases/current/doc/xextproto/xtest.html
build|proving steps, std options|rattle 3237c1496|rattle/bazel/{rules,proofs,logic}.bzl, library/*/BUILD.bazel
build|call table, logic hashes|rattle 3237c1496|rattle/bootstrap/steps.sh, bazel/hash_library.sh
build|cache deletion|rattle 3237c1496|rattle/docs/THREAT_MODEL.md "Stale AnTT caches"
