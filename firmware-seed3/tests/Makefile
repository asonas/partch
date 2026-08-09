CXX ?= c++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -Wpedantic
CXXFLAGS += -I$(CURDIR)/../src -I$(CURDIR)

BUILD_DIR ?= /tmp/partch-seed3-tests
TEST_BINARY := $(BUILD_DIR)/spsc_command_queue_test

.PHONY: test clean

test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) spsc_command_queue_test.cpp -o $(TEST_BINARY)
	$(TEST_BINARY)

clean:
	rm -f $(TEST_BINARY)
