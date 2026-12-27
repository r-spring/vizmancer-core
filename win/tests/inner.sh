#!/bin/bash
# inner.sh CRATE DIR OUT [DEP..]: proves CRATE with its #[test] functions, gives their harness a verdict, runs each test in its own process.
# env: RATTLE=compiler KIT=dir of prove.sh HARNESS=dir of Rattle's bazel/harness and run_tests.sh (rattle/bazel). DEPs as for prove.sh, already done in OUT.
set -eu
c=$1 d=$2 o=$3; shift 3
t=$o/$c.tests.d; rm -rf "$t"; mkdir -p "$t"
for x; do for f in rti rtc rtg rts contracts contracts.records contracts.below contracts.layouts typing theorem; do [ ! -e "$o/$x.$f" ] || ln -s "$(realpath "$o/$x.$f")" "$t/$x.$f"; done; done
# prove.sh has no --tests, so the compiler gets it from this wrapper, for this crate's own steps.
printf '#!/bin/bash\nstep=$1; shift\ncase $step in typing|object) exec %q $step "$@";; *) exec %q $step --tests "$@";; esac\n' "$RATTLE" "$RATTLE" > "$t/rattle"; chmod +x "$t/rattle"
for s in iface contracts theorem typing code; do RATTLE=$t/rattle "$KIT/prove.sh" $s "$c" "$d" "$t" "$@"; done
i=(); for x in core std; do i+=(--interface "$KIT/lib/$x.rti"); done; for x; do i+=(--interface "$t/$x.rti"); done
"$RATTLE" test-list --tests --crate-name "$c" --output "$t/list" "${i[@]}" "$d/src/lib.rt"
mkdir -p "$t/none"
for s in alone verdict; do ROOT=$HARNESS/harness/plain.rt "$KIT/prove.sh" $s "${c}_harness" "$t/none" "$t" "$@" "$c"; done
printf '#!/bin/sh\nexit 52\n' > "$t/io"; chmod +x "$t/io"   # no test here has io clauses
bash "$HARNESS/run_tests.sh" "$t/${c}_harness.exe" "$t/io" "$t/list"
