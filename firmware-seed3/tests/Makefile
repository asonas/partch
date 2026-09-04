CXX ?= c++
CXXFLAGS ?= -std=c++17 -Wall -Wextra -Wpedantic
CXXFLAGS += -I$(CURDIR)/../src -I$(CURDIR)
DSP_CXXFLAGS := $(CXXFLAGS) -Wno-unused-private-field \
	-DPARTCH_GRAPH_ENGINE_TEST_HOOKS

BUILD_DIR ?= /tmp/partch-seed3-tests
SPSC_TEST_BINARY := $(BUILD_DIR)/spsc_command_queue_test
DSP_TEST_BINARY := $(BUILD_DIR)/dsp_state_test
GRAPH_ENGINE_TEST_BINARY := $(BUILD_DIR)/graph_engine_test
PARAMETER_SMOOTHER_TEST_BINARY := $(BUILD_DIR)/parameter_smoother_test
LINK_AUDIO_BRIDGE_TEST_BINARY := $(BUILD_DIR)/link_audio_bridge_test
GRAPH_IR_TEST_BINARY := $(BUILD_DIR)/graph_ir_test
LINK_FRAME_TEST_BINARY := $(BUILD_DIR)/link_frame_test
LINK_SESSION_TEST_BINARY := $(BUILD_DIR)/link_session_test
POT_INPUT_TEST_BINARY := $(BUILD_DIR)/pot_input_test
MIDI_INPUT_TEST_BINARY := $(BUILD_DIR)/midi_input_test
STATUS_INDICATOR_TEST_BINARY := $(BUILD_DIR)/status_indicator_test
GRAPH_STORE_TEST_BINARY := $(BUILD_DIR)/graph_store_test
GRAPH_BOOT_TEST_BINARY := $(BUILD_DIR)/graph_boot_test
QSPI_GRAPH_STORAGE_DEVICE_TEST_BINARY := $(BUILD_DIR)/qspi_graph_storage_device_test
UART_DIAGNOSTIC_TEST_BINARY := $(BUILD_DIR)/uart_diagnostic_test
SPSC_BYTE_QUEUE_TEST_BINARY := $(BUILD_DIR)/spsc_byte_queue_test
DSP_TEST_SOURCES := dsp_state_test.cpp \
	../src/audio/dsp_engine.cpp \
	../src/audio/graph_engine.cpp \
	../src/graph/graph_ir.cpp \
	../src/checksum/crc32.cpp
GRAPH_ENGINE_TEST_SOURCES := graph_engine_test.cpp \
	../src/audio/graph_engine.cpp \
	../src/graph/graph_ir.cpp \
	../src/checksum/crc32.cpp
PARAMETER_SMOOTHER_TEST_SOURCES := parameter_smoother_test.cpp
LINK_AUDIO_BRIDGE_TEST_SOURCES := link_audio_bridge_test.cpp \
	../src/audio/link_audio_bridge.cpp ../src/audio/dsp_engine.cpp \
	../src/audio/graph_engine.cpp ../src/link/link_frame.cpp \
	../src/link/link_session.cpp ../src/graph/graph_ir.cpp \
	../src/checksum/crc32.cpp
GRAPH_IR_TEST_SOURCES := graph_ir_test.cpp ../src/graph/graph_ir.cpp \
	../src/checksum/crc32.cpp
LINK_FRAME_TEST_SOURCES := link_frame_test.cpp ../src/link/link_frame.cpp \
	../src/checksum/crc32.cpp
LINK_SESSION_TEST_SOURCES := link_session_test.cpp ../src/link/link_frame.cpp \
	../src/link/link_session.cpp ../src/graph/graph_ir.cpp \
	../src/checksum/crc32.cpp
POT_INPUT_TEST_SOURCES := pot_input_test.cpp ../src/input/pot_input.cpp \
	../src/input/midi_input.cpp ../src/input/input_router.cpp
MIDI_INPUT_TEST_SOURCES := midi_input_test.cpp ../src/input/midi_input.cpp
STATUS_INDICATOR_TEST_SOURCES := status_indicator_test.cpp \
	../src/status/status_indicator.cpp
GRAPH_STORE_TEST_SOURCES := graph_store_test.cpp \
	../src/storage/graph_store.cpp ../src/graph/graph_ir.cpp \
	../src/checksum/crc32.cpp
GRAPH_BOOT_TEST_SOURCES := graph_boot_test.cpp \
	../src/storage/graph_boot.cpp ../src/storage/graph_store.cpp \
	../src/graph/graph_ir.cpp ../src/checksum/crc32.cpp
QSPI_GRAPH_STORAGE_DEVICE_TEST_SOURCES := qspi_graph_storage_device_test.cpp \
	../src/platform/qspi_graph_storage_device.cpp
UART_DIAGNOSTIC_TEST_SOURCES := uart_diagnostic_test.cpp
SPSC_BYTE_QUEUE_TEST_SOURCES := spsc_byte_queue_test.cpp

.PHONY: test dsp_state_test graph_ir_test graph_engine_test parameter_smoother_test \
	link_audio_bridge_test link_frame_test link_session_test pot_input_test \
	midi_input_test status_indicator_test graph_store_test graph_boot_test \
	qspi_graph_storage_device_test uart_diagnostic_test spsc_byte_queue_test clean

dsp_state_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(DSP_CXXFLAGS) $(DSP_TEST_SOURCES) -o $(DSP_TEST_BINARY)
	$(DSP_TEST_BINARY)

graph_engine_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(DSP_CXXFLAGS) $(GRAPH_ENGINE_TEST_SOURCES) \
		-o $(GRAPH_ENGINE_TEST_BINARY)
	$(GRAPH_ENGINE_TEST_BINARY)

parameter_smoother_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(PARAMETER_SMOOTHER_TEST_SOURCES) \
		-o $(PARAMETER_SMOOTHER_TEST_BINARY)
	$(PARAMETER_SMOOTHER_TEST_BINARY)

link_audio_bridge_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(DSP_CXXFLAGS) $(LINK_AUDIO_BRIDGE_TEST_SOURCES) \
		-o $(LINK_AUDIO_BRIDGE_TEST_BINARY)
	$(LINK_AUDIO_BRIDGE_TEST_BINARY)

graph_ir_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(GRAPH_IR_TEST_SOURCES) -o $(GRAPH_IR_TEST_BINARY)
	$(GRAPH_IR_TEST_BINARY)

link_frame_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(LINK_FRAME_TEST_SOURCES) -o $(LINK_FRAME_TEST_BINARY)
	$(LINK_FRAME_TEST_BINARY)

link_session_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(LINK_SESSION_TEST_SOURCES) -o $(LINK_SESSION_TEST_BINARY)
	$(LINK_SESSION_TEST_BINARY)

pot_input_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(POT_INPUT_TEST_SOURCES) -o $(POT_INPUT_TEST_BINARY)
	$(POT_INPUT_TEST_BINARY)

midi_input_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(MIDI_INPUT_TEST_SOURCES) -o $(MIDI_INPUT_TEST_BINARY)
	$(MIDI_INPUT_TEST_BINARY)

status_indicator_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(STATUS_INDICATOR_TEST_SOURCES) \
		-o $(STATUS_INDICATOR_TEST_BINARY)
	$(STATUS_INDICATOR_TEST_BINARY)

graph_store_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(GRAPH_STORE_TEST_SOURCES) \
		-o $(GRAPH_STORE_TEST_BINARY)
	$(GRAPH_STORE_TEST_BINARY)

graph_boot_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(GRAPH_BOOT_TEST_SOURCES) \
		-o $(GRAPH_BOOT_TEST_BINARY)
	$(GRAPH_BOOT_TEST_BINARY)

qspi_graph_storage_device_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(QSPI_GRAPH_STORAGE_DEVICE_TEST_SOURCES) \
		-o $(QSPI_GRAPH_STORAGE_DEVICE_TEST_BINARY)
	$(QSPI_GRAPH_STORAGE_DEVICE_TEST_BINARY)

uart_diagnostic_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(UART_DIAGNOSTIC_TEST_SOURCES) \
		-o $(UART_DIAGNOSTIC_TEST_BINARY)
	$(UART_DIAGNOSTIC_TEST_BINARY)

spsc_byte_queue_test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) $(SPSC_BYTE_QUEUE_TEST_SOURCES) \
		-o $(SPSC_BYTE_QUEUE_TEST_BINARY)
	$(SPSC_BYTE_QUEUE_TEST_BINARY)

test:
	mkdir -p $(BUILD_DIR)
	$(CXX) $(CXXFLAGS) spsc_command_queue_test.cpp -o $(SPSC_TEST_BINARY)
	$(CXX) $(DSP_CXXFLAGS) $(DSP_TEST_SOURCES) -o $(DSP_TEST_BINARY)
	$(CXX) $(DSP_CXXFLAGS) $(GRAPH_ENGINE_TEST_SOURCES) -o $(GRAPH_ENGINE_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(PARAMETER_SMOOTHER_TEST_SOURCES) -o $(PARAMETER_SMOOTHER_TEST_BINARY)
	$(CXX) $(DSP_CXXFLAGS) $(LINK_AUDIO_BRIDGE_TEST_SOURCES) -o $(LINK_AUDIO_BRIDGE_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(GRAPH_IR_TEST_SOURCES) -o $(GRAPH_IR_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(LINK_FRAME_TEST_SOURCES) -o $(LINK_FRAME_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(LINK_SESSION_TEST_SOURCES) -o $(LINK_SESSION_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(POT_INPUT_TEST_SOURCES) -o $(POT_INPUT_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(MIDI_INPUT_TEST_SOURCES) -o $(MIDI_INPUT_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(STATUS_INDICATOR_TEST_SOURCES) -o $(STATUS_INDICATOR_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(GRAPH_STORE_TEST_SOURCES) -o $(GRAPH_STORE_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(GRAPH_BOOT_TEST_SOURCES) -o $(GRAPH_BOOT_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(QSPI_GRAPH_STORAGE_DEVICE_TEST_SOURCES) -o $(QSPI_GRAPH_STORAGE_DEVICE_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(UART_DIAGNOSTIC_TEST_SOURCES) -o $(UART_DIAGNOSTIC_TEST_BINARY)
	$(CXX) $(CXXFLAGS) $(SPSC_BYTE_QUEUE_TEST_SOURCES) -o $(SPSC_BYTE_QUEUE_TEST_BINARY)
	$(SPSC_TEST_BINARY)
	$(DSP_TEST_BINARY)
	$(GRAPH_ENGINE_TEST_BINARY)
	$(PARAMETER_SMOOTHER_TEST_BINARY)
	$(LINK_AUDIO_BRIDGE_TEST_BINARY)
	$(GRAPH_IR_TEST_BINARY)
	$(LINK_FRAME_TEST_BINARY)
	$(LINK_SESSION_TEST_BINARY)
	$(POT_INPUT_TEST_BINARY)
	$(MIDI_INPUT_TEST_BINARY)
	$(STATUS_INDICATOR_TEST_BINARY)
	$(GRAPH_STORE_TEST_BINARY)
	$(GRAPH_BOOT_TEST_BINARY)
	$(QSPI_GRAPH_STORAGE_DEVICE_TEST_BINARY)
	$(UART_DIAGNOSTIC_TEST_BINARY)
	$(SPSC_BYTE_QUEUE_TEST_BINARY)

clean:
	rm -f $(SPSC_TEST_BINARY) $(DSP_TEST_BINARY) \
	$(GRAPH_ENGINE_TEST_BINARY) $(PARAMETER_SMOOTHER_TEST_BINARY) \
		$(LINK_AUDIO_BRIDGE_TEST_BINARY) \
		$(GRAPH_IR_TEST_BINARY) \
		$(LINK_FRAME_TEST_BINARY) $(LINK_SESSION_TEST_BINARY) \
		$(POT_INPUT_TEST_BINARY) $(MIDI_INPUT_TEST_BINARY) \
		$(STATUS_INDICATOR_TEST_BINARY) $(GRAPH_STORE_TEST_BINARY) \
		$(GRAPH_BOOT_TEST_BINARY) $(QSPI_GRAPH_STORAGE_DEVICE_TEST_BINARY) \
		$(UART_DIAGNOSTIC_TEST_BINARY) $(SPSC_BYTE_QUEUE_TEST_BINARY)
