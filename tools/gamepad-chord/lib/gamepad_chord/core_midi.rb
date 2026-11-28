# frozen_string_literal: true

require "ffi"

module GamepadChord
  # macOS の CoreMIDI を FFI で呼び、USB MIDI デバイス（Seed3）へメッセージを送る。
  module CoreMIDI
    module CF
      extend FFI::Library
      ffi_lib "/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation"

      UTF8 = 0x08000100

      attach_function :CFStringCreateWithCString, %i[pointer string uint32], :pointer
      attach_function :CFStringGetCString, %i[pointer pointer long uint32], :bool
      attach_function :CFRelease, [:pointer], :void

      def self.string(value)
        CFStringCreateWithCString(nil, value, UTF8)
      end

      def self.to_ruby(cf_string)
        buffer = FFI::MemoryPointer.new(:char, 256)
        CFStringGetCString(cf_string, buffer, 256, UTF8) ? buffer.read_string : ""
      end
    end

    extend FFI::Library
    ffi_lib "/System/Library/Frameworks/CoreMIDI.framework/CoreMIDI"

    attach_variable :kMIDIPropertyName, :pointer
    # 表示名はデバイス名を含む（例: "Daisy Seed Built In"）。エンドポイント名だけだと "MIDI 1" 等になる場合がある。
    attach_variable :kMIDIPropertyDisplayName, :pointer
    attach_function :MIDIClientCreate, %i[pointer pointer pointer pointer], :int32
    attach_function :MIDIOutputPortCreate, %i[uint32 pointer pointer], :int32
    attach_function :MIDIGetNumberOfDestinations, [], :ulong
    attach_function :MIDIGetDestination, [:ulong], :uint32
    attach_function :MIDIObjectGetStringProperty, %i[uint32 pointer pointer], :int32
    attach_function :MIDIPacketListInit, [:pointer], :pointer
    attach_function :MIDIPacketListAdd, %i[pointer ulong pointer uint64 ulong pointer], :pointer
    attach_function :MIDISend, %i[uint32 uint32 pointer], :int32

    module_function

    def destination_names
      Array.new(MIDIGetNumberOfDestinations()) { |index| name_of(MIDIGetDestination(index)) }
    end

    def name_of(endpoint)
      out = FFI::MemoryPointer.new(:pointer)
      return "" unless MIDIObjectGetStringProperty(endpoint, kMIDIPropertyDisplayName, out).zero?

      cf_string = out.read_pointer
      name = CF.to_ruby(cf_string)
      CF.CFRelease(cf_string)
      name
    end

    class Output
      PACKET_LIST_SIZE = 1024

      attr_reader :name

      # name_pattern に一致する最初の送信先を開く。
      def initialize(name_pattern)
        index = CoreMIDI.destination_names.index { |name| name.match?(name_pattern) }
        raise IOError, "MIDI destination not found: #{name_pattern.inspect} (#{CoreMIDI.destination_names.inspect})" unless index

        @destination = CoreMIDI.MIDIGetDestination(index)
        @name = CoreMIDI.name_of(@destination)
        @port = create_port
        @packet_list = FFI::MemoryPointer.new(:uchar, PACKET_LIST_SIZE)
      end

      def note_on(note, velocity, channel = 0) = send_bytes([0x90 | channel, note, velocity])
      def note_off(note, channel = 0) = send_bytes([0x80 | channel, note, 0])
      def all_notes_off(channel = 0) = send_bytes([0xB0 | channel, 123, 0])

      def send_bytes(bytes)
        data = FFI::MemoryPointer.new(:uchar, bytes.length)
        data.put_array_of_uchar(0, bytes)
        packet = CoreMIDI.MIDIPacketListInit(@packet_list)
        CoreMIDI.MIDIPacketListAdd(@packet_list, PACKET_LIST_SIZE, packet, 0, bytes.length, data)
        status = CoreMIDI.MIDISend(@port, @destination, @packet_list)
        raise IOError, "MIDISend failed: #{status}" unless status.zero?
      end

      private

      def create_port
        client = FFI::MemoryPointer.new(:uint32)
        port = FFI::MemoryPointer.new(:uint32)
        name = CF.string("partch-gamepad-chord")
        check(CoreMIDI.MIDIClientCreate(name, nil, nil, client), "MIDIClientCreate")
        check(CoreMIDI.MIDIOutputPortCreate(client.read_uint32, name, port), "MIDIOutputPortCreate")
        port.read_uint32
      end

      def check(status, label)
        raise IOError, "#{label} failed: #{status}" unless status.zero?
      end
    end
  end
end
