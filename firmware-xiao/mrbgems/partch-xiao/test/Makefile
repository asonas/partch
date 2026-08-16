CC ?= cc
CFLAGS ?= -std=c99 -Wall -Wextra -Werror

CPPFLAGS += -I../include
TARGET = frame_queue_test

.PHONY: test clean

test: $(TARGET)
	./$(TARGET)

$(TARGET): frame_queue_test.c ../src/partch_frame_queue.c
	$(CC) $(CFLAGS) $(CPPFLAGS) -o $@ frame_queue_test.c ../src/partch_frame_queue.c

clean:
	$(RM) $(TARGET)
