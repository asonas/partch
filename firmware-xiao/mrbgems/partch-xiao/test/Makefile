CC ?= cc
CFLAGS ?= -std=c99 -Wall -Wextra -Werror

CPPFLAGS += -I../include
LEGACY_BUILD_DIR := /tmp/partch-xiao-frame-queue-test
LEGACY_TARGET := frame_queue_test

.PHONY: test clean

test: clean
	@build_dir=$$(mktemp -d "$${TMPDIR:-/tmp}/partch-xiao-frame-queue-test.XXXXXX") || exit 1; \
	trap 'status=$$?; $(RM) "$$build_dir/frame_queue_test" "$$build_dir/uart_config_default_test" "$$build_dir/uart_config_override_test"; rmdir "$$build_dir" 2>/dev/null || true; exit $$status' EXIT; \
	$(CC) $(CFLAGS) $(CPPFLAGS) -o "$$build_dir/frame_queue_test" frame_queue_test.c ../src/partch_frame_queue.c && \
	"$$build_dir/frame_queue_test" && \
	$(CC) $(CFLAGS) $(CPPFLAGS) -DEXPECTED_UART_BAUDRATE=115200u -o "$$build_dir/uart_config_default_test" uart_config_test.c && \
	"$$build_dir/uart_config_default_test" && \
	$(CC) $(CFLAGS) $(CPPFLAGS) -DPARTCH_XIAO_UART_BAUDRATE=115200u -DEXPECTED_UART_BAUDRATE=115200u -o "$$build_dir/uart_config_override_test" uart_config_test.c && \
	"$$build_dir/uart_config_override_test"

clean:
	$(RM) "$(LEGACY_BUILD_DIR)/frame_queue_test" "$(LEGACY_TARGET)"
