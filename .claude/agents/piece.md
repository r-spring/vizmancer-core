---
name: piece
description: one small code piece with its interface and test. model=haiku|sonnet|opus by the caller
tools: Bash, Read, Edit, Write
---
in: `piece | size model | signature or contract | test`. rules=INTERFACES.md; edit only the piece's crate dir; one SOURCES.md line per design.
verify: `build/vz test <crate>` green before return (proofs on; never --unproved). test expectations from a standard, second program or formula, never own output. no `thread_local!`. behaviour unstated -> return the question, don't guess.
out: files changed, tests run, open questions. <150 words.
