CXX ?= c++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -Wpedantic
CXXFLAGS += -I$(CURDIR)/../src

BUILD_DIR ?= /tmp/partch-seed3-chord-tests
VOICE_ALLOCATOR_TEST := $(BUILD_DIR)/voice_allocator_test

.PHONY: test
test: $(VOICE_ALLOCATOR_TEST)
	$(VOICE_ALLOCATOR_TEST)

$(VOICE_ALLOCATOR_TEST): voice_allocator_test.cpp ../src/voice_allocator.h
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) voice_allocator_test.cpp -o $@
