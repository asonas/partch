CC ?= cc
CFLAGS ?= -std=c99 -Wall -Wextra -Werror

CPPFLAGS += -I../include
LEGACY_BUILD_DIR := /tmp/partch-xiao-frame-queue-test
LEGACY_TARGET := frame_queue_test

.PHONY: test clean

test: clean
	@build_dir=$$(mktemp -d "$${TMPDIR:-/tmp}/partch-xiao-frame-queue-test.XXXXXX") || exit 1; \
	trap 'status=$$?; $(RM) "$$build_dir/frame_queue_test"; rmdir "$$build_dir" 2>/dev/null || true; exit $$status' EXIT; \
	$(CC) $(CFLAGS) $(CPPFLAGS) -o "$$build_dir/frame_queue_test" frame_queue_test.c ../src/partch_frame_queue.c && \
	"$$build_dir/frame_queue_test"

clean:
	$(RM) "$(LEGACY_BUILD_DIR)/frame_queue_test" "$(LEGACY_TARGET)"
