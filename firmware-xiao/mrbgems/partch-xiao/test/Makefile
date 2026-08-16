CC ?= cc
CFLAGS ?= -std=c99 -Wall -Wextra -Werror

CPPFLAGS += -I../include
BUILD_DIR := /tmp/partch-xiao-frame-queue-test
TARGET = $(BUILD_DIR)/frame_queue_test
LEGACY_TARGET = frame_queue_test

.PHONY: test clean

test: clean
	$(MAKE) $(TARGET)
	$(TARGET)

$(TARGET): frame_queue_test.c ../src/partch_frame_queue.c
	@mkdir -p "$(BUILD_DIR)"
	$(CC) $(CFLAGS) $(CPPFLAGS) -o "$@" frame_queue_test.c ../src/partch_frame_queue.c

clean:
	$(RM) "$(TARGET)" "$(LEGACY_TARGET)"
