#include "platform/usb_console.h"

#include "usbd_core.h"
#include "usbd_def.h"

#include <algorithm>

extern "C" {
extern USBD_HandleTypeDef hUsbDeviceFS;
}

UsbConsole* UsbConsole::active_ = nullptr;

void UsbConsole::init(daisy::UsbHandle& usb_handle) {
  usb_handle_ = &usb_handle;
  active_ = this;
  usb_handle_->Init(daisy::UsbHandle::FS_INTERNAL);
  usb_handle_->SetReceiveCallback(&UsbConsole::receive_callback,
                                  daisy::UsbHandle::FS_INTERNAL);
}

bool UsbConsole::poll_line(const char** line, std::size_t* bytes) {
  if (line == nullptr || bytes == nullptr) {
    return false;
  }

  std::uint8_t byte = 0;
  while (true) {
    const int received = getchar();
    if (received < 0) {
      break;
    }
    byte = static_cast<std::uint8_t>(received);
    if (byte == '\n') {
      if (line_overflow_) {
        line_bytes_ = 0;
        line_overflow_ = false;
        continue;
      }

      if (line_bytes_ > 0 && line_buffer_[line_bytes_ - 1] == '\r') {
        --line_bytes_;
      }
      line_buffer_[line_bytes_] = '\0';
      *line = reinterpret_cast<const char*>(line_buffer_);
      *bytes = line_bytes_;
      line_bytes_ = 0;
      return true;
    }

    if (line_overflow_) {
      continue;
    }
    if (line_bytes_ == kLineLimit) {
      line_overflow_ = true;
      continue;
    }
    line_buffer_[line_bytes_++] = byte;
  }
  return false;
}

int UsbConsole::write(const void* data, std::size_t bytes) {
  if (usb_handle_ == nullptr || data == nullptr || !connected()) {
    return 0;
  }

  const auto* input = static_cast<const std::uint8_t*>(data);
  std::size_t written = 0;
  while (written < bytes) {
    const std::size_t chunk =
        std::min(kTxChunkSize, bytes - written);
    if (usb_handle_->TransmitInternal(
            const_cast<std::uint8_t*>(input + written), chunk) !=
        daisy::UsbHandle::Result::OK) {
      break;
    }
    written += chunk;
  }
  return static_cast<int>(written);
}

bool UsbConsole::connected() const {
  return hUsbDeviceFS.dev_state == USBD_STATE_CONFIGURED;
}

int UsbConsole::read_available() const {
  const std::uint32_t head = rx_head_.load(std::memory_order_acquire);
  const std::uint32_t tail = rx_tail_.load(std::memory_order_relaxed);
  return static_cast<int>(head - tail);
}

int UsbConsole::getchar() {
  const std::uint32_t tail = rx_tail_.load(std::memory_order_relaxed);
  const std::uint32_t head = rx_head_.load(std::memory_order_acquire);
  if (tail == head) {
    return -1;
  }

  const std::uint8_t byte = rx_ring_[tail & (kRxRingSize - 1)];
  rx_tail_.store(tail + 1, std::memory_order_release);
  return byte;
}

bool UsbConsole::push_byte(std::uint8_t byte) {
  const std::uint32_t head = rx_head_.load(std::memory_order_relaxed);
  const std::uint32_t tail = rx_tail_.load(std::memory_order_acquire);
  if (head - tail >= kRxRingSize) {
    return false;
  }

  rx_ring_[head & (kRxRingSize - 1)] = byte;
  rx_head_.store(head + 1, std::memory_order_release);
  return true;
}

int UsbConsole::write_active(const void* data, std::size_t bytes) {
  return active_ == nullptr ? 0 : active_->write(data, bytes);
}

bool UsbConsole::connected_active() {
  return active_ != nullptr && active_->connected();
}

int UsbConsole::read_available_active() {
  return active_ == nullptr ? 0 : active_->read_available();
}

int UsbConsole::getchar_active() {
  return active_ == nullptr ? -1 : active_->getchar();
}

bool UsbConsole::push_byte_active(std::uint8_t byte) {
  return active_ != nullptr && active_->push_byte(byte);
}

void UsbConsole::receive_callback(std::uint8_t* buffer,
                                  std::uint32_t* length) {
  if (active_ == nullptr || buffer == nullptr || length == nullptr) {
    return;
  }
  for (std::uint32_t index = 0; index < *length; ++index) {
    if (!active_->push_byte(buffer[index])) {
      break;
    }
  }
}
