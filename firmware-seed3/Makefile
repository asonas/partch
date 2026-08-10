TARGET = partch-seed3
CPP_SOURCES = src/main.cpp
CPP_SOURCES += src/audio/dsp_engine.cpp

LIBDAISY_DIR = ../lib/libDaisy
DAISYSP_DIR = ../lib/DaisySP
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core
APP_TYPE = BOOT_QSPI
LDSCRIPT = LinkerScripts/STM32H750IB_qspi_partch.lds
CPP_STANDARD = -std=gnu++17

include $(SYSTEM_FILES_DIR)/Makefile

# The pinned libDaisy core recipe prefixes the DFU VID with an extra comma.
# Keep the dependency untouched and provide the correct Seed3 flash command.
program-dfu:
	dfu-util -a 0 -s $(FLASH_ADDRESS):leave -D $(BUILD_DIR)/$(TARGET_BIN) -d 0483:$(USBPID)
