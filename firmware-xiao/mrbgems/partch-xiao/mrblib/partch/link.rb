# frozen_string_literal: true

module Partch
  class LinkError < StandardError; end

  module Link
    FRAME_HEADER_BYTES = 20
    PROTOCOL_VERSION = 1
    MAX_GRAPH_BYTES = 32 * 1024
    GRAPH_DATA_BYTES = 512
    GRAPH_DATA_PREFIX_BYTES = 8
    MAX_FRAME_PAYLOAD_BYTES = GRAPH_DATA_BYTES + GRAPH_DATA_PREFIX_BYTES
    ACK_TIMEOUT_MILLISECONDS = 100
    GRAPH_INSTALL_TIMEOUT_MILLISECONDS = 10_000
    MAX_TRANSFER_ATTEMPTS = 3

    HELLO = 0x01
    HELLO_ACK = 0x02
    HEARTBEAT = 0x03
    GRAPH_BEGIN = 0x10
    GRAPH_DATA = 0x11
    GRAPH_COMMIT = 0x12
    GRAPH_ABORT = 0x13
    GRAPH_GET = 0x14
    GRAPH_READ_BEGIN = 0x15
    GRAPH_READ_DATA = 0x16
    GRAPH_READ_END = 0x17
    PARAM_SET = 0x20
    NOTE_EVENT = 0x21
    POT_EVENT = 0x22
    MIDI_EVENT = 0x23
    STATUS = 0x30
    ACK = 0x7f
    ERROR = 0x80

    module Frame
      module_function

      def encode(type, sequence, payload = "".b)
        payload = payload.to_s.b
        header = ["PTCH", PROTOCOL_VERSION, type, FRAME_HEADER_BYTES,
                  sequence, payload.bytesize, Link.crc32(payload)].pack("a4CCvVVV")
        header + payload
      end
    end

    class << self
      def configure(transport)
        @transport = transport
        @connected = false
        @rx_buffer = "".b
        @next_sequence = 1
        @hello_sent_at = nil
        @hello_sent_count = 0
        @hello_ack_count = 0
        @last_error_message = nil
        @last_heartbeat_sent_at = nil
        @waiting_sequence = nil
        @ack_error = nil
        @status = {
          connected: false,
          state: :running_xiao_offline,
          active_generation: 0,
          active_crc32: 0,
          persisted_generation: 0,
          feature_bits: 0
        }
        @heartbeat_sequence = nil
        @heartbeat_sent_at = nil
        @heartbeat_attempts = 0
        @pot_callback = nil
        @midi_callback = nil
        self
      end

      def transport=(transport)
        configure(transport)
      end

      def connected?
        @connected == true
      end

      def poll
        return false unless @transport

        if !connected?
          if hello_due?
            sequence = next_sequence
            write_frame(HELLO, sequence, hello_payload)
            @hello_sent_count += 1
            @hello_sent_at = monotonic_time
          end
          read_available
          return connected?
        end

        read_available
        return false unless connected?
        return true if @waiting_sequence

        now = monotonic_time
        if heartbeat_expired?(now)
          mark_disconnected!
        elsif heartbeat_due?(now)
          send_heartbeat(now)
        end
        connected?
      end

      def status
        @status.dup
      end

      def diagnostics
        {
          hello_sent: @hello_sent_count,
          hello_ack_received: @hello_ack_count,
          last_error_message: @last_error_message
        }
      end

      def on_pot(&callback)
        @pot_callback = callback
      end

      def on_midi(&callback)
        @midi_callback = callback
      end

      def send_graph(graph, mode = :volatile)
        ensure_connected!
        @last_error_message = nil
        generation = nil
        bytes = graph.respond_to?(:to_graph_ir) ? graph.to_graph_ir : graph
        unless bytes.is_a?(String) && bytes.bytesize <= MAX_GRAPH_BYTES &&
               bytes.bytesize >= FRAME_HEADER_BYTES
          raise LinkError, "invalid Graph IR"
        end

        generation = bytes.byteslice(8, 4).unpack1("V")
        mode_id = graph_mode(mode)
        request(GRAPH_BEGIN,
                [generation, bytes.bytesize, crc32(bytes), mode_id, 0, 0, 0].pack("V3C4"))
        offset = 0
        while offset < bytes.bytesize
          chunk = bytes.byteslice(offset, GRAPH_DATA_BYTES)
          request(GRAPH_DATA, [generation, offset].pack("V2") + chunk)
          offset += chunk.bytesize
        end
        commit_timeout = mode_id == 1 ? GRAPH_INSTALL_TIMEOUT_MILLISECONDS :
                                       ACK_TIMEOUT_MILLISECONDS
        request(GRAPH_COMMIT, [generation, crc32(bytes)].pack("V2"),
                commit_timeout, mode_id == 1 ? 1 : MAX_TRANSFER_ATTEMPTS)
        true
      rescue StandardError => error
        message = error.message
        send_graph_abort(generation) if generation
        raise LinkError, message
      end

      def send_param(node_id, parameter_id, target, ramp_ms = 0, **options)
        ensure_connected!
        ramp_ms = options.fetch(:ramp_ms, ramp_ms)
        payload = [node_id, parameter_id, target.to_f, ramp_ms, 0].pack("vvevv")
        request(PARAM_SET, payload)
        true
      rescue StandardError => error
        raise error if error.is_a?(LinkError)

        raise LinkError, error.message
      end

      def send_note(channel, note, velocity, on = true, **options)
        ensure_connected!
        on = options.fetch(:on, on)
        request(NOTE_EVENT, [channel, note, velocity, on ? 1 : 0].pack("C4"))
        true
      rescue StandardError => error
        raise error if error.is_a?(LinkError)

        raise LinkError, error.message
      end

      def crc32(bytes)
        value = 0xffffffff
        bytes.to_s.each_byte do |byte|
          value ^= byte
          8.times do
            value = (value >> 1) ^ ((value & 1).zero? ? 0 : 0xedb88320)
          end
        end
        (~value) & 0xffffffff
      end

      private

      def ensure_connected!
        raise LinkError, "Seed3 is not connected" unless connected?
      end

      def hello_due?(now = monotonic_time)
        @hello_sent_at.nil? || now - @hello_sent_at >= ACK_TIMEOUT_MILLISECONDS
      end

      def heartbeat_due?(now = monotonic_time)
        @heartbeat_sequence.nil? &&
          (@last_heartbeat_sent_at.nil? || now - @last_heartbeat_sent_at >= ACK_TIMEOUT_MILLISECONDS)
      end

      def heartbeat_expired?(now)
        return false unless @heartbeat_sequence

        return false if now - @heartbeat_sent_at < ACK_TIMEOUT_MILLISECONDS

        if @heartbeat_attempts >= MAX_TRANSFER_ATTEMPTS
          return true
        end

        write_frame(HEARTBEAT, @heartbeat_sequence, "".b)
        @heartbeat_sent_at = now
        @heartbeat_attempts += 1
        false
      end

      def send_heartbeat(now)
        @heartbeat_sequence = next_sequence
        write_frame(HEARTBEAT, @heartbeat_sequence, "".b)
        @heartbeat_sent_at = now
        @heartbeat_attempts = 1
        @last_heartbeat_sent_at = now
      end

      def hello_payload
        [PROTOCOL_VERSION, 0, MAX_GRAPH_BYTES, 32, 0, 0, 0].pack("v2Vv2V2")
      end

      def graph_mode(mode)
        case mode
        when :volatile, 0 then 0
        when :install, 1 then 1
        else raise LinkError, "unknown graph mode: #{mode.inspect}"
        end
      end

      def next_sequence
        sequence = @next_sequence
        @next_sequence = (@next_sequence + 1) & 0xffffffff
        @next_sequence = 1 if @next_sequence.zero?
        sequence
      end

      def write_frame(type, sequence, payload)
        bytes = Frame.encode(type, sequence, payload)
        result = @transport.write(bytes)
        unless result.nil? || result == bytes.bytesize
          mark_disconnected!
          raise LinkError, "UART write failed"
        end
        bytes
      rescue NoMethodError => error
        mark_disconnected!
        raise LinkError, error.message
      end

      def request(type, payload, timeout_milliseconds = ACK_TIMEOUT_MILLISECONDS,
                  max_attempts = MAX_TRANSFER_ATTEMPTS)
        sequence = next_sequence
        max_attempts.times do
          @waiting_sequence = sequence
          @ack_error = nil
          write_frame(type, sequence, payload)
          deadline = monotonic_time + timeout_milliseconds
          while @waiting_sequence && monotonic_time < deadline
            read_available
            break unless @waiting_sequence

            sleep(0.001)
          end
          return true unless @waiting_sequence
        end

        @waiting_sequence = nil
        @last_error_message = "ACK timeout for sequence #{sequence}"
        mark_disconnected!
        raise LinkError, @last_error_message
      rescue LinkError
        mark_disconnected!
        raise
      end

      def send_graph_abort(generation)
        return unless @transport

        write_frame(GRAPH_ABORT, next_sequence, [generation].pack("V"))
      rescue StandardError
        nil
      end

      def read_available
        return unless @transport.respond_to?(:read_nonblock)

        loop do
          chunk = @transport.read_nonblock(1024)
          break if chunk.nil? || chunk.empty?

          @rx_buffer << chunk.to_s.b
          decode_frames
        end
      rescue StandardError => error
        if defined?(EOFError) && error.is_a?(EOFError)
          mark_disconnected!
          raise LinkError, "UART disconnected"
        end
        if error.is_a?(NoMethodError)
          mark_disconnected!
          raise LinkError, error.message
        end
        raise error
      end

      def decode_frames
        loop do
          return if @rx_buffer.bytesize < FRAME_HEADER_BYTES
          unless @rx_buffer.byteslice(0, 4) == "PTCH" &&
                 @rx_buffer.getbyte(4) == PROTOCOL_VERSION &&
                 @rx_buffer.byteslice(6, 2).unpack1("v") == FRAME_HEADER_BYTES
            @rx_buffer = "".b
            raise LinkError, "invalid UART frame header"
          end

          payload_size = @rx_buffer.byteslice(12, 4).unpack1("V")
          if payload_size > MAX_FRAME_PAYLOAD_BYTES
            @rx_buffer = "".b
            raise LinkError, "UART payload is too large"
          end
          total_size = FRAME_HEADER_BYTES + payload_size
          return if @rx_buffer.bytesize < total_size

          frame = @rx_buffer.byteslice(0, total_size)
          @rx_buffer = @rx_buffer.byteslice(total_size..-1).to_s.b
          payload = frame.byteslice(FRAME_HEADER_BYTES, payload_size)
          expected_crc = frame.byteslice(16, 4).unpack1("V")
          raise LinkError, "UART CRC mismatch" unless crc32(payload) == expected_crc

          handle_frame(frame.getbyte(5), frame.byteslice(8, 4).unpack1("V"), payload)
        end
      end

      def handle_frame(type, sequence, payload)
        case type
        when HELLO_ACK
          raise LinkError, "invalid HELLO_ACK" unless payload.bytesize == 16

          fields = payload.unpack("V2C4V")
          @hello_ack_count += 1
          @connected = true
          @status = {
            connected: true,
            state: link_state(fields[2]),
            active_generation: fields[0],
            active_crc32: 0,
            persisted_generation: fields[1],
            feature_bits: fields[6]
          }
          @heartbeat_sequence = nil
          @heartbeat_sent_at = nil
          @heartbeat_attempts = 0
        when ACK
          raise LinkError, "invalid ACK" unless payload.bytesize == 8

          target, ack_status, _detail = payload.unpack("VCCx2")
          return unless @waiting_sequence == target || @heartbeat_sequence == target

          accepted = ack_status == 0 || ack_status == 2
          if @waiting_sequence == target
            @waiting_sequence = nil
            @ack_error = !accepted
            unless accepted
              @last_error_message = "Seed3 rejected sequence #{target}"
              raise LinkError, @last_error_message
            end
          elsif @heartbeat_sequence == target
            if accepted
              @heartbeat_sequence = nil
              @heartbeat_sent_at = nil
              @heartbeat_attempts = 0
              @last_heartbeat_sent_at = monotonic_time
            else
              mark_disconnected!
              raise LinkError, "Seed3 rejected heartbeat #{target}"
            end
          end
        when ERROR
          raise LinkError, "invalid ERROR" unless payload.bytesize == 4

          @last_error_message =
            "Seed3 error sequence=#{sequence} code=#{payload.getbyte(0)} " \
            "detail=#{payload.getbyte(1)}"
          raise LinkError, @last_error_message
        when POT_EVENT
          raise LinkError, "invalid POT_EVENT" unless payload.bytesize == 8

          event = {
            index: payload.getbyte(0),
            normalized: payload.byteslice(2, 2).unpack1("v"),
            sample_counter: payload.byteslice(4, 4).unpack1("V")
          }
          @pot_callback.call(event) if @pot_callback
          send_event_ack(sequence)
        when MIDI_EVENT
          raise LinkError, "invalid MIDI_EVENT" unless payload.bytesize == 8

          event = {
            status: payload.getbyte(0),
            data1: payload.getbyte(1),
            data2: payload.getbyte(2),
            byte_count: payload.getbyte(3),
            timestamp_ms: payload.byteslice(4, 4).unpack1("V")
          }
          raise LinkError, "invalid MIDI_EVENT byte count" unless event[:byte_count].between?(1, 3)

          @midi_callback.call(event) if @midi_callback
          send_event_ack(sequence)
        end
      end

      def send_event_ack(sequence)
        write_frame(ACK, next_sequence, [sequence, 0, 0].pack("VCCx2"))
      end

      def link_state(value)
        {
          0 => :booting,
          1 => :running_connected,
          2 => :running_xiao_offline,
          3 => :no_valid_graph,
          4 => :graph_error,
          5 => :protocol_error,
          6 => :storage_error
        }.fetch(value, :protocol_error)
      end

      def monotonic_time
        if defined?(Machine) && Machine.respond_to?(:board_millis)
          Machine.board_millis
        elsif defined?(Process) && Process.respond_to?(:clock_gettime) &&
           defined?(Process::CLOCK_MONOTONIC)
          (Process.clock_gettime(Process::CLOCK_MONOTONIC) * 1000).to_i
        else
          (Time.now.to_f * 1000).to_i
        end
      end

      def mark_disconnected!
        @connected = false
        @waiting_sequence = nil
        @ack_error = true
        @heartbeat_sequence = nil
        @heartbeat_sent_at = nil
        @heartbeat_attempts = 0
        @status = @status.merge(
          connected: false,
          state: :running_xiao_offline
        )
      end
    end

    configure(nil)
  end
end
