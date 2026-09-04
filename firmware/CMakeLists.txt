cmake_minimum_required(VERSION 3.13)

include(pico_sdk_import.cmake)

project(partch C CXX ASM)
set(CMAKE_C_STANDARD 11)
set(CMAKE_CXX_STANDARD 17)

# Board selection: "xiao_rp2040" (default), "pico", or v1.1 variants
if(NOT DEFINED PARTCH_BOARD)
    set(PARTCH_BOARD "xiao_rp2040")
endif()
message(STATUS "Partch target board: ${PARTCH_BOARD}")

set(PARTCH_V11 FALSE)
if(PARTCH_BOARD STREQUAL "basic_oscillator_v11" OR
   PARTCH_BOARD STREQUAL "basic_oscillator_v11_ruby" OR
   PARTCH_BOARD STREQUAL "basic_oscillator_v11_midi_monitor" OR
   PARTCH_BOARD STREQUAL "basic_oscillator_v11_kick_test" OR
   PARTCH_BOARD STREQUAL "basic_oscillator_v11_midi_kick")
    set(PARTCH_V11 TRUE)
endif()

set(PARTCH_USE_MRUBYC TRUE)
if(PARTCH_BOARD STREQUAL "basic_oscillator_v11" OR
   PARTCH_BOARD STREQUAL "basic_oscillator_v11_midi_monitor" OR
   PARTCH_BOARD STREQUAL "basic_oscillator_v11_kick_test" OR
   PARTCH_BOARD STREQUAL "basic_oscillator_v11_midi_kick")
    set(PARTCH_USE_MRUBYC FALSE)
endif()

pico_sdk_init()

if(PARTCH_USE_MRUBYC)
    set(MRUBYC_DIR ${CMAKE_CURRENT_LIST_DIR}/../lib/mrubyc)
    file(GLOB MRUBYC_SOURCES ${MRUBYC_DIR}/src/*.c)
    add_library(mrubyc STATIC
        ${MRUBYC_SOURCES}
        ${MRUBYC_DIR}/hal/rp2040/hal.c
    )
    target_include_directories(mrubyc PUBLIC
        ${MRUBYC_DIR}/src
        ${MRUBYC_DIR}/hal/rp2040
    )
    target_compile_definitions(mrubyc PUBLIC MRBC_REQUIRE_32BIT_ALIGNMENT)
    target_compile_definitions(mrubyc PRIVATE MRBC_NO_TIMER=1)
    target_link_libraries(mrubyc pico_stdlib hardware_irq hardware_clocks hardware_sync)

    if(DEFINED ENV{MRBC} AND NOT DEFINED MRBC)
        set(MRBC "$ENV{MRBC}" CACHE FILEPATH "mruby/c bytecode compiler")
    endif()
    find_program(MRBC mrbc REQUIRED)
    set(RUBY_SRC ${CMAKE_CURRENT_LIST_DIR}/ruby/patch.rb)
    if(PARTCH_BOARD STREQUAL "basic_oscillator_v11_ruby")
        set(RUBY_SRC ${CMAKE_CURRENT_LIST_DIR}/ruby/patch_v11.rb)
    endif()
    set(RUBY_BYTECODE ${CMAKE_CURRENT_BINARY_DIR}/patch_bytecode.c)

    add_custom_command(
        OUTPUT ${RUBY_BYTECODE}
        COMMAND ${MRBC} -B patch_bytecode -o ${RUBY_BYTECODE} ${RUBY_SRC}
        DEPENDS ${RUBY_SRC}
        COMMENT "Compiling ${RUBY_SRC} to bytecode"
    )
endif()

# --- Main firmware ---
set(PARTCH_SOURCES
    src/main.c
    src/wm8960.c
    src/oscillator.c
)

if(PARTCH_USE_MRUBYC)
    list(APPEND PARTCH_SOURCES src/ruby_bridge.c ${RUBY_BYTECODE})
endif()

add_executable(partch ${PARTCH_SOURCES})

pico_generate_pio_header(partch ${CMAKE_CURRENT_LIST_DIR}/i2s.pio)

target_include_directories(partch PRIVATE src)

target_compile_definitions(partch PRIVATE
    PARTCH_BOARD_${PARTCH_BOARD}=1
    PICO_STACK_SIZE=4096
)

if(PARTCH_V11)
    target_compile_definitions(partch PRIVATE PARTCH_V11=1)
endif()

if(PARTCH_BOARD STREQUAL "basic_oscillator_v11_ruby")
    target_compile_definitions(partch PRIVATE PARTCH_RUBY=1)
endif()

if(PARTCH_BOARD STREQUAL "basic_oscillator_v11_midi_monitor")
    target_compile_definitions(partch PRIVATE PARTCH_MIDI_MONITOR=1)
endif()

if(PARTCH_BOARD STREQUAL "basic_oscillator_v11_kick_test")
    target_compile_definitions(partch PRIVATE PARTCH_KICK_TEST=1)
endif()

if(PARTCH_BOARD STREQUAL "basic_oscillator_v11_midi_kick")
    target_compile_definitions(partch PRIVATE PARTCH_MIDI_KICK=1)
endif()

target_link_libraries(partch
    pico_stdlib
    hardware_i2c
    hardware_adc
    hardware_pio
    hardware_dma
    hardware_clocks
    hardware_irq
    hardware_uart
)

if(PARTCH_USE_MRUBYC)
    target_link_libraries(partch mrubyc)
endif()

# USB serial for debug output
pico_enable_stdio_usb(partch 1)
pico_enable_stdio_uart(partch 0)

pico_add_extra_outputs(partch)
