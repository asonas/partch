# Task 3 Report — XIAO–Seed3 UART link

## Scope

Task 3 covers the transport-neutral Seed3 link codec/session and the Ruby
link API. The Task 3 commit contains the nine implementation/test files plus
the two Makefile Task 3 hunks listed below.

## Changes

- Kept the existing 20-byte, little-endian `PTCH` header and CRC-32/ISO-HDLC
  implementation from Task 2's `firmware-seed3/src/checksum/crc32.*`.
- Kept the HELLO, HELLO_ACK, HEARTBEAT, graph transfer, control event, ACK,
  and ERROR payload contracts unchanged.
- Made receiver request bookkeeping at-most-once even when an ACK write fails:
  same-sequence event and commit retries no longer repeat side effects.
  Matching duplicate graph chunks remain accepted without another write.
- Treated ACK status `Duplicate` as success for both C++ transfers and Ruby
  requests.
- Added Ruby heartbeat ACK tracking, three-attempt heartbeat timeout handling,
  disconnect status updates, non-blocking HELLO reconnect, and LinkError
  propagation for transfer timeout/write failures.
- Treated a transport EOF as a disconnect error rather than an implicit ACK;
  `send_param` and `send_graph` now propagate `Partch::LinkError`, and the
  existing graph failure path still attempts one `GRAPH_ABORT`.
- Sent one best-effort `GRAPH_ABORT` after a failed Ruby graph transfer. Seed3
  clears staging on receipt or disconnect, while the active graph remains
  unchanged until a valid commit handoff.
- Added regression coverage for duplicate ACKs, lost-ACK duplicate side
  effects, heartbeat reconnect, graph abort, and the 32 KiB/512-byte staging
  path.

## Makefile Task 3 hunks

- `firmware-seed3/Makefile` adds the Task 3 link sources and their required
  `src/graph/graph_ir.cpp` and `src/checksum/crc32.cpp` dependencies to
  `CPP_SOURCES`.
- `firmware-seed3/tests/Makefile` adds only the link test binary/source
  variables, `link_frame_test`/`link_session_test` targets, their `test`
  recipe wiring, and their `clean` wiring. The clean recipe keeps both link
  binaries on the same `rm` command.
- Existing dirty additions for Graph IR, USB protocol, QSPI/storage, boot
  diagnostics, and deleted source-history tests remain unstaged.

## Contract decisions

- Graph data remains limited to 512 bytes per frame and 32 KiB per
  transaction. The active graph changes only after complete bytes pass CRC,
  Graph IR decode/validation, and the graph-ready callback.
- Same-sequence requests are acknowledged from the recent-request table
  without repeating side effects. A matching duplicate generation/offset/chunk
  is accepted and acknowledged as `Duplicate`.
- ACK status `Duplicate` means the operation was already applied and is
  success-equivalent to `Ok` for the sender.
- A failed Ruby graph transfer emits one best-effort `GRAPH_ABORT`. If the
  UART cannot transmit that abort, remote staging can only be cleared by
  disconnect cleanup or the next transaction's `GRAPH_BEGIN`; the active graph
  is not changed by this failure path.
- Transport EOF is a failure, not an ACK: the Ruby API marks the link offline
  and raises `Partch::LinkError`; graph sends then use the existing abort
  attempt before propagating the error.
- Generation monotonicity is intentionally not defined in Task 3. The current
  rule only requires `GRAPH_DATA` and `GRAPH_COMMIT` to match the generation
  opened by `GRAPH_BEGIN`; no comparison against active or persisted generation
  is added here.
- Ruby link failures surface as `Partch::LinkError`; polling without a UART
  transport remains non-blocking and returns `false`.

## Test results

- `make -C firmware-seed3/tests link_frame_test link_session_test` — PASS;
  5 frame cases and 10 session cases.
- `mise exec ruby@4.0.6 -- ruby -I
  firmware-xiao/mrbgems/partch-xiao/mrblib
  firmware-xiao/mrbgems/partch-xiao/test/link_test.rb` — PASS; 12 runs,
  50 assertions, 0 failures, 0 errors, including EOF regression coverage for
  parameter and graph requests.
- `make -C firmware-seed3/tests test` — PASS; all existing and Task 3 host
  tests completed with exit 0, including the 32 KiB staging case.
- `git diff --check` is part of the final staged-state verification.

## Unresolved items and scope limits

- Physical UART initialization/driver integration and broader GraphEngine,
  GraphStore, and hardware integration remain for later tasks.
- The best-effort abort cannot clear a remote staging buffer when the UART
  cannot transmit; disconnect cleanup and the next BEGIN remain the recovery
  boundaries.
- Full tests ran in the shared dirty worktree. No unrelated test failure or
  hang occurred, but this does not establish a clean independent baseline for
  the other dirty changes.

## Working-tree preservation

Existing modified, deleted, and untracked files outside the Task 3 paths were
not reset, cleaned, reverted, or staged. In particular, the unrelated
`firmware-seed3/src/storage/crc32.*` files were not changed or staged. The
existing non-Task-3 Makefile hunks, build outputs, protocol/storage files, and
other dirty files remain unstaged.
