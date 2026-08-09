TARGET = partch-seed3
CPP_SOURCES = src/main.cpp
CPP_SOURCES += src/audio/dsp_engine.cpp
CPP_SOURCES += \
    src/platform/usb_console.cpp \
    src/runtime/picoruby_runtime.cpp \
    picoruby/ports/seed3/hal.cpp \
    picoruby/ports/seed3/io_console.cpp \
    picoruby/ports/seed3/machine.cpp
C_SOURCES += \
    ../lib/picoruby/mrbgems/picoruby-machine/ports/common/machine.c

LIBDAISY_DIR = ../lib/libDaisy
DAISYSP_DIR = ../lib/DaisySP
SYSTEM_FILES_DIR = $(LIBDAISY_DIR)/core
APP_TYPE = BOOT_NONE
CPP_STANDARD = -std=gnu++17

PICORUBY_DIR = ../lib/picoruby
PICORUBY_CONFIG = picoruby/seed3.rb
PICORUBY_LIB = $(PICORUBY_DIR)/build/partch-seed3/lib/libmruby.a
PICORUBY_MACHINE_COMMON_SOURCE = \
    ../lib/picoruby/mrbgems/picoruby-machine/ports/common/machine.c
SEED3_MACHINE_SOURCE = picoruby/ports/seed3/machine.cpp

include $(SYSTEM_FILES_DIR)/Makefile

C_DEFS += \
    -DPICORB_PLATFORM_SEED3 \
    -DPICORB_VM_MRUBY \
    -DPICORB_ALLOC_ESTALLOC=1 \
    -DPICORB_ALLOC_ALIGN=8 \
    -DMRB_INT64 \
    -DMRB_NO_BOXING \
    -DMRB_32BIT \
    -DMRB_UTF8_STRING \
    -DNO_CLOCK_GETTIME=1 \
    -DMRB_USE_TASK_SCHEDULER
C_INCLUDES += \
    -Isrc \
    -I$(PICORUBY_DIR)/build/partch-seed3/include \
    -I$(PICORUBY_DIR)/mrbgems/picoruby-mruby/lib/mruby/include \
    -I$(PICORUBY_DIR)/mrbgems/picoruby-mruby/lib/mruby/mrbgems/mruby-task/include \
    -I$(PICORUBY_DIR)/mrbgems/picoruby-machine/include \
    -I$(PICORUBY_DIR)/mrbgems/picoruby-io-console/include
LIBDIR += -L$(PICORUBY_DIR)/build/partch-seed3/lib
LIBS += -lmruby

# The core recipe derives object names from basenames. The PicoRuby common
# machine.c and the Seed3 machine.cpp intentionally share a basename, so keep
# both sources explicit with collision-free object names.
OBJECTS := $(filter-out $(BUILD_DIR)/machine.o,$(OBJECTS))
OBJECTS += $(BUILD_DIR)/picoruby_machine_common.o
OBJECTS += $(BUILD_DIR)/seed3_machine.o

$(BUILD_DIR)/picoruby_machine_common.o: $(PICORUBY_MACHINE_COMMON_SOURCE) Makefile | $(BUILD_DIR)
	$(CC) -c $(CFLAGS) $(C_STANDARD) -Wa,-a,-ad,-alms=$(BUILD_DIR)/picoruby_machine_common.lst $< -o $@

$(BUILD_DIR)/seed3_machine.o: $(SEED3_MACHINE_SOURCE) Makefile | $(BUILD_DIR)
	$(CXX) -c $(CPPFLAGS) $(CPP_STANDARD) -Wa,-a,-ad,-alms=$(BUILD_DIR)/seed3_machine.lst $< -o $@

$(BUILD_DIR)/$(TARGET).elf: $(BUILD_DIR)/picoruby_machine_common.o \
    $(BUILD_DIR)/seed3_machine.o

$(PICORUBY_LIB): picoruby/seed3.rb
	MRUBY_CONFIG=$(PICORUBY_CONFIG) mise exec ruby@4.0.6 -- rake -f $(PICORUBY_DIR)/Rakefile

$(BUILD_DIR)/boot_rb.inc: ruby/boot.rb | $(BUILD_DIR)
	xxd -i -n partch_boot_rb $< $@

$(BUILD_DIR)/picoruby_runtime.o: $(BUILD_DIR)/boot_rb.inc $(PICORUBY_LIB)
$(BUILD_DIR)/$(TARGET).elf: $(PICORUBY_LIB)

# The pinned libDaisy core recipe prefixes the DFU VID with an extra comma.
# Keep the dependency untouched and provide the correct Seed3 flash command.
program-dfu:
	dfu-util -a 0 -s $(FLASH_ADDRESS):leave -D $(BUILD_DIR)/$(TARGET_BIN) -d 0483:$(USBPID)
