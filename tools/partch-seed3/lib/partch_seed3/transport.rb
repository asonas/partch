# frozen_string_literal: true

module PartchSeed3
  class TransportError < StandardError; end
  class TransportTimeout < TransportError; end
  class TransportDisconnected < TransportError; end

  class Transport
    def initialize(io, clock: -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) },
                   sleeper: ->(seconds) { sleep(seconds) }, poll_interval: 0.001)
      @io = io
      @clock = clock
      @sleeper = sleeper
      @poll_interval = poll_interval
    end

    def write_all(bytes)
      bytes = bytes.to_s.b
      offset = 0
      begin
        while offset < bytes.bytesize
          written = @io.write(bytes.byteslice(offset, bytes.bytesize - offset))
          raise TransportDisconnected, "transport closed while writing" if written.nil? || written.zero?

          offset += written
        end
      rescue EOFError, IOError, SystemCallError => error
        raise TransportDisconnected, error.message
      end
      @io.flush if @io.respond_to?(:flush)
      bytes.bytesize
    end

    def read_exact(bytes, timeout:)
      deadline = @clock.call + timeout
      result = "".b
      begin
        while result.bytesize < bytes
          chunk = @io.read(bytes - result.bytesize)
          if chunk && !chunk.empty?
            result << chunk.b
            next
          end

          raise TransportTimeout, "timed out waiting for #{bytes} bytes" if @clock.call >= deadline

          @sleeper.call(@poll_interval)
        end
      rescue EOFError, IOError, SystemCallError => error
        raise TransportDisconnected, error.message
      end
      result
    end

    def close
      @io.close if @io.respond_to?(:close) && !@io.closed?
    end
  end

  class SerialTransport < Transport
    def self.open(path, **options)
      io = File.open(path, "r+b")
      new(io, **options)
    rescue SystemCallError => error
      raise TransportDisconnected, error.message
    end
  end
end
