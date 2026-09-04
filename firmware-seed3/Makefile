TARGET = partch-seed3
CPP_SOURCES = src/main.cpp
CPP_SOURCES += src/audio/dsp_engine.cpp
CPP_SOURCES += src/audio/graph_engine.cpp
CPP_SOURCES += src/audio/link_audio_bridge.cpp
CPP_SOURCES += src/link/link_frame.cpp
CPP_SOURCES += src/link/link_session.cpp
CPP_SOURCES += src/graph/graph_ir.cpp
CPP_SOURCES += src/checksum/crc32.cpp
CPP_SOURCES += src/platform/qspi_graph_storage_device.cpp
CPP_SOURCES += src/storage/graph_store.cpp
CPP_SOURCES += src/storage/graph_boot.cpp

LIBDAISY_DIR = ../lib/libDaisy
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core
APP_TYPE = BOOT_NONE
LDSCRIPT = $(SYSTEM_FILES_DIR)/STM32H750IB_flash.lds
CPP_STANDARD = -std=gnu++17

C_INCLUDES += -I../firmware-seed3/src

include $(SYSTEM_FILES_DIR)/Makefile

.PHONY: uart-diagnostic uart-loopback

UART_DIAGNOSTIC_BUILD_DIR ?= build/uart-diagnostic
UART_DIAGNOSTIC_BAUD ?= 1000000

uart-diagnostic:
	$(MAKE) BUILD_DIR=$(UART_DIAGNOSTIC_BUILD_DIR) \
		C_DEFS="$(C_DEFS) -DPARTCH_SEED3_UART_DIAGNOSTIC -DPARTCH_SEED3_XIAO_LINK_BAUD=$(UART_DIAGNOSTIC_BAUD)" all

UART_LOOPBACK_BUILD_DIR ?= build/uart-loopback
UART_LOOPBACK_BAUD ?= 115200

uart-loopback:
	$(MAKE) BUILD_DIR=$(UART_LOOPBACK_BUILD_DIR) \
		C_DEFS="$(C_DEFS) -DPARTCH_SEED3_UART_BYTE_LOOPBACK_DIAGNOSTIC -DPARTCH_SEED3_XIAO_LINK_BAUD=$(UART_LOOPBACK_BAUD)" all
