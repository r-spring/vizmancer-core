#!/bin/bash
# SPDX-License-Identifier: GPL-3.0-or-later
# test_vz.sh: self-test of vz with a stub compiler and a stub source, in a copied tree whose own pins match them. No network, no proofs.
# out: `ok|FAIL check`; last `test_vz: N ok N fail`; exit 0 = no FAIL
# shellcheck disable=SC2016,SC2329
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf -- "${work:?}"' EXIT
repo=$work/repo src=$work/src home=$work/home oks=0 fails=0
mkdir -p "$repo/build" "$src/rattle/"{bazel,bootstrap,logic/one/src,antt/lib/src} "$home/.cache/vizmancer"
cp "$here/vz" "$repo/build/vz"

check() { # NAME COMMAND..
  if "${@:2}"; then oks=$((oks + 1)); echo "ok $1"; else fails=$((fails + 1)); echo "FAIL $1"; sed 's/^/  /' "$work/out" | head -n 40; fi
}
has() { grep -qE -- "$1" "$work/out"; }
lacks() { ! has "$1"; }
calls() { grep -qE -- "$1" "$work/calls"; }
vz() { # STATUS ARGUMENT..: runs vz, and fails unless it exits with STATUS.
  local status=0
  : > "$work/calls"
  env HOME="$home" RATTLE="${rattle-$work/rattle}" RATTLE_SRC="$src" VZ_TEST_TIMEOUT=2 GITHUB_STEP_SUMMARY="$work/summary" \
    "$repo/build/vz" "${@:2}" > "$work/out" 2>&1 || status=$?
  [[ $status == "$1" ]] || { echo "exit $status, not $1" >> "$work/out"; return 1; }
}
crate() { # NAME CRATE.TXT SOURCE
  mkdir -p "$repo/$1/"{src,tests}
  printf '%b' "$2" > "$repo/$1/CRATE.txt"
  echo "$3" > "$repo/$1/src/lib.rt"
}

# The stub: a theorem is its source, and a verdict is the shell script after //sh in the program's source.
cat > "$work/rattle" << END
#!/bin/bash
echo "\$*" >> "$work/calls"
END
cat >> "$work/rattle" << 'END'
step=$1 last=${*: -1}
[[ " $* " != *' --unproved '* && -z ${ANTT_CACHE_DIR:-} ]] || exit 9
while (($#)); do
  case $1 in --output) out=$2 ;; --codegen-output) echo layouts > "$2" ;; --crate-name) name=$2 ;; --contracts | --interface | --codegen-interface | --image | --checked-logic) [[ -s $2 ]] || { echo "error: no $2"; exit 1; } ;; esac
  shift
done
[[ ! -e $out && ! -e $out.cache ]] || { echo 'error: stale output'; exit 1; }
mkdir "$out.cache"
case $step in
  logic) mkdir "$out"; echo x > "$out/libraries" ;;
  theorem)
    if grep -q '^//bad' "$last"; then for i in {1..90}; do echo "note $i"; done; echo "error: goal of $name"; for i in {1..90}; do echo "goal $i"; done; exit 1; fi
    cat "$last" > "$out" ;;
  imports) echo 'int main(void) { return 0; }' | cc -x c -c - -o "$out" ;;
  verdict) { echo '#!/bin/sh'; sed -n 's|^//sh ||p' "$last"; } > "$out" ;;
  *) echo "$step" > "$out" ;;
esac
END
chmod +x "$work/rattle"

# The stub's source.
for it in core os access heap global alloc std; do
  mkdir -p "$src/rattle/library/$it/"{src,specs,proofs/Impls}
  echo "// $it" > "$src/rattle/library/$it/src/lib.rt"
  touch "$src/rattle/library/$it/"{specs/Lib,proofs/Lib,proofs/Impls,proofs/Impls/One}.antt
done
mkdir -p "$src/antt/"{lib,port} "$src/x86-model" "$src/rattle/library"
touch "$src/antt/"{lib,port}/x "$src/x86-model/x" "$src/rattle/logic/one/src/Lib.antt" "$src/rattle/antt/lib/src/Lib.antt"
printf 'logic(\n    name = "compiler_logic",\n    libraries = {\n        "//antt:std": "std",\n        "//logic/linux/table": "Table",\n    },\n)\nlogic(\n    name = "linux_logic",\n    libraries = {"//logic/one": "One"},\n)\n' > "$src/rattle/bazel/BUILD.bazel"
# shellcheck disable=SC2016
echo 'write_call_table() { mkdir -p "$1"; echo t > "$1/Lib.antt"; }' > "$src/rattle/bootstrap/steps.sh"
echo 'echo "$1 hash ${*:3}"' > "$src/rattle/bazel/hash_library.sh"
stub_git() { git -C "$src" -c user.name=stub -c user.email=stub@localhost -c commit.gpgsign=false "$@"; }
stub_git init -q && stub_git add -A && stub_git commit -qm stub
stub_git rev-parse HEAD > "$repo/build/toolchain.src"
tag=$(cut -c 1-9 "$repo/build/toolchain.src")

# Compiler lookup.
check 'unpinned $RATTLE is refused' vz 2 compiler
sha256sum < "$work/rattle" > "$repo/build/toolchain.sha256"
check 'pinned $RATTLE is found' vz 0 compiler
check 'its path is printed' has "^$work/rattle\$"
cp "$work/rattle" "$home/.cache/vizmancer/rattle-$tag"
rattle='' check 'the cache is next' vz 0 compiler
check 'its path is in the cache' has "/.cache/vizmancer/rattle-$tag\$"

# Order, SKIP, axioms, common modules.
crate zlow '' '// low'
crate high 'deps=zlow\nclibs=\naxioms=zlow::ffi::*, high::getpid\n' '// high'
echo '//sh echo fine' > "$repo/zlow/tests/good.rt"
echo '//sh echo SKIP no device' > "$repo/zlow/tests/skips.rt"
echo 'pub fn helper() {}' > "$repo/zlow/tests/common.rt"
echo '//sh true' > "$repo/high/tests/linked.rt"
check 'a passing test run' vz 0 test
check 'std is proved first' has '^ok std:logic prove [0-9]+s$'
check 'dependencies come first' diff <(grep -oE '^ok (zlow|high) prove' "$work/out") <(printf 'ok zlow prove\nok high prove\n')
check 'proved in that order' diff <(grep -oE '^contracts .*--crate-name (zlow|high)' "$work/calls" | grep -oE '[a-z]+$') <(printf 'zlow\nhigh\n')
check 'SKIP counts apart' has '^SKIP zlow test:skips [0-9]+s no device$'
check 'totals' has '^vz: 12 ok 0 fail 1 skip$'
check 'common.rt is no test' lacks 'test:common'
check 'the summary has it' grep -q '^vz: 12 ok' "$work/summary"
check 'axioms reach the verdict' calls '^verdict .*--crate-name t_high_linked .*--image [^ ]* .*--axiom zlow::ffi::\* --axiom high::getpid '
check 'a pure test has no image' calls '^verdict .*--crate-name t_zlow_good .*'
check 'nor imports' bash -c '! grep -E "^(imports|verdict .*--image) .*t_zlow_" "$1"' - "$work/calls"
check 'std is sliced, ours is not' bash -c 'grep -qE "^theorem .*--crate-name std .*--sliced" "$1" && ! grep -E "^theorem .*--crate-name (zlow|high) .*--sliced" "$1"' - "$work/calls"
check 'verdicts link typed theorems' calls '^verdict .*/core\.theorem .*/std\.theorem .*/zlow\.typed .*/high\.typed .*/linked\.theorem$'
check 'nothing is unproved' bash -c '! grep -qE -- "--unproved( |$)" "$1"' - "$work/calls"

# Failures.
echo '//sh echo SKIP but broken; exit 3' > "$repo/zlow/tests/broken.rt"
echo '//sh sleep 9' > "$repo/zlow/tests/hangs.rt"
echo '//bad' > "$repo/zlow/tests/unproven.rt"
check 'failed tests fail' vz 1 test zlow
check 'std is kept' lacks 'std:'
check 'a status is no SKIP' has '^FAIL zlow test:broken/run [0-9]+s exit 3$'
check 'a timeout' has '^FAIL zlow test:hangs/run [0-9]+s exit 124'
check 'an open goal' has '^FAIL zlow test:unproven/theorem '
check 'the log starts at the error' bash -c 'grep -A 1 "test:unproven" "$1" | grep -q "^  error: goal of t_zlow_unproven"' - "$work/out"
check 'the log is cut at 40 lines' has '^  goal 39$'
check 'and no more' lacks '^  goal 40$'
check 'the log is named' has '^  log: out/log/t:zlow:unproven.theorem.log$'
check 'failed totals' has '^vz: 2 ok 3 fail 1 skip$'
crate zlow '' '//bad'
check 'a failed dependency fails' vz 1 build high
check 'it is named' has '^FAIL high dep:zlow 0s$'
crate zlow '' '// low'

# Refusals.
crate cyc 'deps=cyc\n' ''
check 'a cycle is refused' vz 2 build cyc
crate cyc 'clibs=curl\naxioms=cyc\n' ''
check 'another C library is refused' vz 2 build cyc
crate cyc 'axioms=Prim.Axiom.lem\n' ''
check 'an axiom of the logic is refused' vz 2 build cyc
crate cyc '' '// proved = False'
check 'proved = False is refused' vz 2 build cyc
crate cyc '# --unproved\n' ''
check '--unproved is refused' vz 2 build cyc
crate cyc '' ''
mkdir "$repo/cyc/proofs" && touch "$repo/cyc/proofs/x.rt"
check 'code in proofs/ is refused' vz 2 build cyc
echo changed >> "$src/rattle/library/core/src/lib.rt"
check 'an edited std is refused' vz 2 build zlow
stub_git checkout -q .

printf 'fn a() {}  \t\n\n// b' > "$repo/zlow/src/lib.rt"
check fmt vz 0 fmt zlow
check 'fmt trims' cmp "$repo/zlow/src/lib.rt" <(printf 'fn a() {}\n\n// b\n')

echo "test_vz: $oks ok $fails fail"
exit $((fails > 0))
