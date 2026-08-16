TARGET = partch-seed3
CPP_SOURCES = src/main.cpp
CPP_SOURCES += src/audio/dsp_engine.cpp
CPP_SOURCES += src/audio/graph_engine.cpp
CPP_SOURCES += $(DAISYSP_DIR)/Source/Control/adsr.cpp
CPP_SOURCES += $(DAISYSP_DIR)/Source/Synthesis/oscillator.cpp
CPP_SOURCES += src/runtime/control_transaction.cpp
CPP_SOURCES += src/runtime/mrubyc_runtime.cpp
CPP_SOURCES += src/link/link_frame.cpp
CPP_SOURCES += src/link/link_session.cpp
CPP_SOURCES += src/graph/graph_ir.cpp
CPP_SOURCES += src/checksum/crc32.cpp

LIBDAISY_DIR = ../lib/libDaisy
DAISYSP_DIR = ../lib/DaisySP
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core
APP_TYPE = BOOT_QSPI
LDSCRIPT = LinkerScripts/STM32H750IB_qspi_partch.lds
CPP_STANDARD = -std=gnu++17

MRUBYC_BUILD_DIR = ../lib/picoruby/build/partch-seed3-mrubyc
MRUBYC_LIB = $(MRUBYC_BUILD_DIR)/lib/libmruby.a
C_INCLUDES += -I../firmware-seed3/src
C_INCLUDES += -I$(DAISYSP_DIR)/Source/Utility
C_INCLUDES += -I$(MRUBYC_BUILD_DIR)/include
C_INCLUDES += -I../lib/picoruby/mrbgems/picoruby-mrubyc/include
C_INCLUDES += -I../lib/picoruby/mrbgems/picoruby-mrubyc/lib/mrubyc/src
C_INCLUDES += -I../firmware-seed3/picoruby/mrbgems/partch-seed3/include
LIBDIR += -L$(MRUBYC_BUILD_DIR)/lib
LIBS += -lmruby

include $(SYSTEM_FILES_DIR)/Makefile

$(BUILD_DIR)/$(TARGET).elf: $(MRUBYC_LIB)

# The pinned libDaisy core recipe prefixes the DFU VID with an extra comma.
# Keep the dependency untouched and provide the correct Seed3 flash command.
program-dfu:
	dfu-util -a 0 -s $(FLASH_ADDRESS):leave -D $(BUILD_DIR)/$(TARGET_BIN) -d 0483:$(USBPID)
