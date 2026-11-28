TARGET = partch-seed3-chord
CPP_SOURCES = src/main.cpp

LIBDAISY_DIR = ../lib/libDaisy
DAISYSP_DIR = ../lib/DaisySP
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core
APP_TYPE = BOOT_NONE
LDSCRIPT = $(SYSTEM_FILES_DIR)/STM32H750IB_flash.lds
CPP_STANDARD = -std=gnu++17

C_INCLUDES += -Isrc

include $(SYSTEM_FILES_DIR)/Makefile
