cmake_minimum_required(VERSION 3.13)

include(pico_sdk_import.cmake)

project(partch C CXX ASM)
set(CMAKE_C_STANDARD 11)
set(CMAKE_CXX_STANDARD 17)

# Board selection: "xiao_rp2040" (default) or "pico"
if(NOT DEFINED PARTCH_BOARD)
    set(PARTCH_BOARD "xiao_rp2040")
endif()
message(STATUS "Partch target board: ${PARTCH_BOARD}")

pico_sdk_init()

if(NOT PARTCH_BOARD STREQUAL "basic_oscillator_v11")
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

    find_program(MRBC mrbc REQUIRED)
    set(RUBY_SRC ${CMAKE_CURRENT_LIST_DIR}/ruby/patch.rb)
    set(RUBY_BYTECODE ${CMAKE_CURRENT_BINARY_DIR}/patch_bytecode.c)

    add_custom_command(
        OUTPUT ${RUBY_BYTECODE}
        COMMAND ${MRBC} -B patch_bytecode -o ${RUBY_BYTECODE} ${RUBY_SRC}
        DEPENDS ${RUBY_SRC}
        COMMENT "Compiling patch.rb to bytecode"
    )
endif()

# --- Main firmware ---
set(PARTCH_SOURCES
    src/main.c
    src/wm8960.c
    src/oscillator.c
)

if(NOT PARTCH_BOARD STREQUAL "basic_oscillator_v11")
    list(APPEND PARTCH_SOURCES src/ruby_bridge.c ${RUBY_BYTECODE})
endif()

add_executable(partch ${PARTCH_SOURCES})

pico_generate_pio_header(partch ${CMAKE_CURRENT_LIST_DIR}/i2s.pio)

target_include_directories(partch PRIVATE src)

target_compile_definitions(partch PRIVATE
    PARTCH_BOARD_${PARTCH_BOARD}=1
    PICO_STACK_SIZE=4096
)

target_link_libraries(partch
    pico_stdlib
    hardware_i2c
    hardware_adc
    hardware_pio
    hardware_dma
    hardware_clocks
    hardware_irq
)

if(NOT PARTCH_BOARD STREQUAL "basic_oscillator_v11")
    target_link_libraries(partch mrubyc)
endif()

# USB serial for debug output
pico_enable_stdio_usb(partch 1)
pico_enable_stdio_uart(partch 0)

pico_add_extra_outputs(partch)
