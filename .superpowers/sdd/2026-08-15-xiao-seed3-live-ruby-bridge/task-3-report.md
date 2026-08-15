# Task 3 Report — XIAO–Seed3 UART link

## Scope

The staged Task 3 implementation currently contains these nine files:

- `firmware-seed3/src/link/link_frame.cpp`
- `firmware-seed3/src/link/link_frame.h`
- `firmware-seed3/src/link/link_protocol.h`
- `firmware-seed3/src/link/link_session.cpp`
- `firmware-seed3/src/link/link_session.h`
- `firmware-seed3/tests/link_frame_test.cpp`
- `firmware-seed3/tests/link_session_test.cpp`
- `firmware-xiao/mrbgems/partch-xiao/mrblib/partch/link.rb`
- `firmware-xiao/mrbgems/partch-xiao/test/link_test.rb`

## Confirmed changes

- Added the transport-neutral PTCH frame codec with the existing 20-byte,
  little-endian header and CRC-32/ISO-HDLC handling.
- Added the Task 3 message types and payload encoders/decoders for handshake,
  heartbeat, graph transfer, control events, ACK, and ERROR messages.
- Added Seed3-side graph staging with generation and offset checks, duplicate
  request handling, CRC/Graph IR validation, commit-time GraphView handoff,
  heartbeat timeout, and transfer retry bookkeeping.
- Added the Ruby `Partch::Link` API for polling, status, graph transfer,
  parameter events, note events, framing, ACK handling, and link errors.
- Added focused C++ and Ruby tests for framing, payload contracts, graph
  transactions, retries, disconnected polling, and 512-byte chunk transfer of
  a 32 KiB graph.

## Tests not run

No tests or builds were run during this finalization task, as requested.
The Task 3 verification commands remain unexecuted:

- `make -C firmware-seed3/tests test`
- `mise exec ruby@4.0.6 -- ruby -I firmware-xiao/mrbgems/partch-xiao/mrblib firmware-xiao/mrbgems/partch-xiao/test/link_test.rb`

## Makefile omission

The Task 3 build/test entries were not included. Both
`firmware-seed3/Makefile` and `firmware-seed3/tests/Makefile` contain existing
dirty changes with mixed hunks from multiple workstreams. Separating and
staging only the Task 3 portions could have changed or staged unrelated work,
so both Makefiles were deliberately left untouched and unstaged.

## Working-tree preservation

Existing modified, deleted, and untracked files outside the nine staged Task 3
files were not reset, cleaned, reverted, or staged. In particular, the mixed
Makefile hunks were preserved. This report is the only additional file staged
for the Task 3 finalization commit.
