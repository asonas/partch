# frozen_string_literal: true

require "ffi"

module GamepadChord
  # Homebrew の hidapi を FFI で呼ぶ。ゲームパッドの生のHIDレポートを読むために使う。
  module HID
    extend FFI::Library
    ffi_lib ["hidapi", "/opt/homebrew/lib/libhidapi.dylib"]

    class DeviceInfo < FFI::Struct
      layout :path, :string,
             :vendor_id, :ushort,
             :product_id, :ushort,
             :serial_number, :pointer,
             :release_number, :ushort,
             :manufacturer_string, :pointer,
             :product_string, :pointer,
             :usage_page, :ushort,
             :usage, :ushort,
             :interface_number, :int,
             :next, :pointer,
             :bus_type, :int
    end

    attach_function :hid_init, [], :int
    attach_function :hid_enumerate, %i[ushort ushort], :pointer
    attach_function :hid_free_enumeration, [:pointer], :void
    attach_function :hid_open_path, [:string], :pointer
    attach_function :hid_close, [:pointer], :void
    attach_function :hid_read_timeout, %i[pointer pointer size_t int], :int
    attach_function :hid_get_report_descriptor, %i[pointer pointer size_t], :int
    attach_function :hid_error, [:pointer], :pointer

    Device = Struct.new(:path, :vendor_id, :product_id, :manufacturer, :product,
                        :usage_page, :usage, :interface_number, keyword_init: true) do
      def label
        format("%04x:%04x %s %s (usage_page=0x%04x usage=0x%04x interface=%d)",
               vendor_id, product_id, manufacturer, product, usage_page, usage, interface_number)
      end

      # Generic Desktop の Joystick(0x04) と Gamepad(0x05)
      def gamepad?
        usage_page == 0x01 && [0x04, 0x05].include?(usage)
      end
    end

    module_function

    def devices
      hid_init
      head = hid_enumerate(0, 0)
      result = []
      pointer = head
      until pointer.null?
        info = DeviceInfo.new(pointer)
        result << Device.new(
          path: info[:path], vendor_id: info[:vendor_id], product_id: info[:product_id],
          manufacturer: wide_string(info[:manufacturer_string]),
          product: wide_string(info[:product_string]),
          usage_page: info[:usage_page], usage: info[:usage],
          interface_number: info[:interface_number]
        )
        pointer = info[:next]
      end
      result
    ensure
      hid_free_enumeration(head) if head && !head.null?
    end

    # macOS の wchar_t は4バイト（UTF-32LE）。
    def wide_string(pointer)
      return "" if pointer.null?

      chars = []
      offset = 0
      loop do
        code = pointer.get_uint32(offset)
        break if code.zero?

        chars << code
        offset += 4
      end
      chars.pack("U*")
    end

    class Handle
      def initialize(path)
        @device = HID.hid_open_path(path)
        raise IOError, "hid_open_path failed: #{path}" if @device.null?

        @buffer = FFI::MemoryPointer.new(:uchar, 256)
      end

      # timeout_ms 以内に届いたレポートを返す。届かなければ nil。
      def read(timeout_ms = 20)
        size = HID.hid_read_timeout(@device, @buffer, 256, timeout_ms)
        raise IOError, HID.wide_string(HID.hid_error(@device)) if size.negative?
        return nil if size.zero?

        @buffer.get_bytes(0, size).bytes
      end

      def report_descriptor
        buffer = FFI::MemoryPointer.new(:uchar, 4096)
        size = HID.hid_get_report_descriptor(@device, buffer, 4096)
        size.positive? ? buffer.get_bytes(0, size).bytes : []
      end

      def close
        HID.hid_close(@device) unless @device.null?
      end
    end
  end
end
