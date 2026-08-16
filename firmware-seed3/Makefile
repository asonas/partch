TARGET = partch-seed3
CPP_SOURCES = src/main.cpp
CPP_SOURCES += src/audio/dsp_engine.cpp
CPP_SOURCES += src/audio/graph_engine.cpp
CPP_SOURCES += src/audio/link_audio_bridge.cpp
CPP_SOURCES += src/runtime/control_transaction.cpp
CPP_SOURCES += src/runtime/mrubyc_runtime.cpp
CPP_SOURCES += src/link/link_frame.cpp
CPP_SOURCES += src/link/link_session.cpp
CPP_SOURCES += src/graph/graph_ir.cpp
CPP_SOURCES += src/checksum/crc32.cpp

LIBDAISY_DIR = ../lib/libDaisy
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core
APP_TYPE = BOOT_QSPI
LDSCRIPT = LinkerScripts/STM32H750IB_qspi_partch.lds
CPP_STANDARD = -std=gnu++17

MRUBYC_BUILD_DIR = ../lib/picoruby/build/partch-seed3-mrubyc
MRUBYC_LIB = $(MRUBYC_BUILD_DIR)/lib/libmruby.a
C_INCLUDES += -I../firmware-seed3/src
C_INCLUDES += -I$(MRUBYC_BUILD_DIR)/include
C_INCLUDES += -I../lib/picoruby/mrbgems/picoruby-mrubyc/include
C_INCLUDES += -I../lib/picoruby/mrbgems/picoruby-mrubyc/lib/mrubyc/src
C_INCLUDES += -I../firmware-seed3/picoruby/mrbgems/partch-seed3/include
LIBDIR += -L$(MRUBYC_BUILD_DIR)/lib
LIBS += -lmruby

include $(SYSTEM_FILES_DIR)/Makefile

$(BUILD_DIR)/$(TARGET).elf: $(MRUBYC_LIB)

.PHONY: verify-task4
verify-task4: $(BUILD_DIR)/$(TARGET).elf
	sh tests/check_qspi_map.sh $(BUILD_DIR)/$(TARGET).map
	sh tests/check_audio_callback_sram.sh \
		$(BUILD_DIR)/$(TARGET).elf $(BUILD_DIR)/main.o \
		$(BUILD_DIR)/dsp_engine.o $(BUILD_DIR)/graph_engine.o

# The pinned libDaisy core recipe prefixes the DFU VID with an extra comma.
# Keep the dependency untouched and provide the correct Seed3 flash command.
program-dfu:
	dfu-util -a 0 -s $(FLASH_ADDRESS):leave -D $(BUILD_DIR)/$(TARGET_BIN) -d 0483:$(USBPID)
