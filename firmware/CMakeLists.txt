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

# --- mruby/c library ---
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
# RP2040 (Cortex-M0+) requires 32-bit aligned memory access
target_compile_definitions(mrubyc PUBLIC MRBC_REQUIRE_32BIT_ALIGNMENT)
target_compile_definitions(mrubyc PRIVATE MRBC_NO_TIMER=1)
target_link_libraries(mrubyc pico_stdlib hardware_irq hardware_clocks hardware_sync)

# --- Compile Ruby to bytecode ---
find_program(MRBC mrbc REQUIRED)
set(RUBY_SRC ${CMAKE_CURRENT_LIST_DIR}/ruby/patch.rb)
set(RUBY_BYTECODE ${CMAKE_CURRENT_BINARY_DIR}/patch_bytecode.c)

add_custom_command(
    OUTPUT ${RUBY_BYTECODE}
    COMMAND ${MRBC} -B patch_bytecode -o ${RUBY_BYTECODE} ${RUBY_SRC}
    DEPENDS ${RUBY_SRC}
    COMMENT "Compiling patch.rb to bytecode"
)

# --- Main firmware ---
add_executable(partch
    src/main.c
    src/wm8960.c
    src/oscillator.c
    src/ruby_bridge.c
    ${RUBY_BYTECODE}
)

pico_generate_pio_header(partch ${CMAKE_CURRENT_LIST_DIR}/i2s.pio)

target_include_directories(partch PRIVATE src)

target_compile_definitions(partch PRIVATE
    PARTCH_BOARD_${PARTCH_BOARD}=1
    PICO_STACK_SIZE=4096
)

target_link_libraries(partch
    pico_stdlib
    hardware_i2c
    hardware_pio
    hardware_dma
    hardware_clocks
    hardware_irq
    mrubyc
)

# USB serial for debug output
pico_enable_stdio_usb(partch 1)
pico_enable_stdio_uart(partch 0)

pico_add_extra_outputs(partch)
