CXX ?= c++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -Wpedantic
CXXFLAGS += -I$(CURDIR)/../src -I$(CURDIR)
DSP_CXXFLAGS := $(CXXFLAGS) -Wno-unused-private-field

BUILD_DIR ?= /tmp/partch-seed3-tests
SPSC_TEST_BINARY := $(BUILD_DIR)/spsc_command_queue_test
DSP_TEST_BINARY := $(BUILD_DIR)/dsp_state_test
DAISYSP_SOURCE_DIR := ../../lib/DaisySP/Source
DAISYSP_UTILITY_DIR := $(DAISYSP_SOURCE_DIR)/Utility
DSP_TEST_SOURCES := dsp_state_test.cpp \
	../src/audio/dsp_engine.cpp \
	$(DAISYSP_SOURCE_DIR)/Synthesis/oscillator.cpp

.PHONY: test clean

test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) spsc_command_queue_test.cpp -o $(SPSC_TEST_BINARY)
	$(CXX) $(DSP_CXXFLAGS) -I$(DAISYSP_SOURCE_DIR) -I$(DAISYSP_UTILITY_DIR) $(DSP_TEST_SOURCES) -o $(DSP_TEST_BINARY)
	$(SPSC_TEST_BINARY)
	$(DSP_TEST_BINARY)

clean:
	rm -f $(SPSC_TEST_BINARY) $(DSP_TEST_BINARY)
