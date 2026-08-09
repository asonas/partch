#pragma once

#include "hid/usb.h"

#include <atomic>
#include <cstddef>
#include <cstdint>

class UsbConsole {
 public:
  static constexpr std::size_t kRxRingSize = 2048;
  static constexpr std::size_t kLineLimit = 1024;
  static constexpr std::size_t kTxChunkSize = 2048;

  void init(daisy::UsbHandle& usb_handle);

  bool poll_line(const char** line, std::size_t* bytes);
  int write(const void* data, std::size_t bytes);
  bool connected() const;

  int read_available() const;
  int getchar();
  bool push_byte(std::uint8_t byte);

  static int write_active(const void* data, std::size_t bytes);
  static bool connected_active();
  static int read_available_active();
  static int getchar_active();
  static bool push_byte_active(std::uint8_t byte);

 private:
  static void receive_callback(std::uint8_t* buffer, std::uint32_t* length);

  static UsbConsole* active_;

  daisy::UsbHandle* usb_handle_ = nullptr;
  alignas(4) std::uint8_t rx_ring_[kRxRingSize]{};
  std::atomic<std::uint32_t> rx_head_{0};
  std::atomic<std::uint32_t> rx_tail_{0};
  std::uint8_t line_buffer_[kLineLimit + 1]{};
  std::size_t line_bytes_ = 0;
  bool line_overflow_ = false;
};
