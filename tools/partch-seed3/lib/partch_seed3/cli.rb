# frozen_string_literal: true

require "optparse"

require_relative "compiler"
require_relative "repl"
require_relative "session"

module PartchSeed3
  class CLI
    def self.run(argv = ARGV, out: $stdout, err: $stderr, input: $stdin,
                 compiler: Compiler.new, transport_factory: nil,
                 clock: -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) },
                 sleeper: ->(seconds) { sleep(seconds) })
      command = argv.shift
      case command
      when "run"
        new(out: out, err: err, input: input, compiler: compiler,
            transport_factory: transport_factory, clock: clock,
            sleeper: sleeper).run(argv)
      when "watch"
        new(out: out, err: err, input: input, compiler: compiler,
            transport_factory: transport_factory, clock: clock,
            sleeper: sleeper).watch(argv)
      when "repl"
        new(out: out, err: err, input: input, compiler: compiler,
            transport_factory: transport_factory, clock: clock,
            sleeper: sleeper).repl(argv)
      when "status"
        new(out: out, err: err, input: input, compiler: compiler,
            transport_factory: transport_factory, clock: clock,
            sleeper: sleeper).status(argv)
      when "reboot"
        new(out: out, err: err, input: input, compiler: compiler,
            transport_factory: transport_factory, clock: clock,
            sleeper: sleeper).reboot(argv)
      when "install"
        new(out: out, err: err, input: input, compiler: compiler,
            transport_factory: transport_factory, clock: clock,
            sleeper: sleeper).install(argv)
      else
        err.puts usage
        1
      end
    rescue OptionParser::ParseError, ArgumentError, BytecodeError,
           TransportError, ResponseError, DeviceResponseError => error
      err.puts error.message
      1
    end

    def self.usage
      <<~USAGE
        Usage:
          partch-seed3 run PATCH.rb --device /dev/cu.usbmodem...
          partch-seed3 watch PATCH.rb --device /dev/cu.usbmodem...
          partch-seed3 repl PATCH.rb --device /dev/cu.usbmodem...
          partch-seed3 install PATCH.rb --device /dev/cu.usbmodem... [--yes]
          partch-seed3 status --device /dev/cu.usbmodem...
          partch-seed3 reboot --device /dev/cu.usbmodem...
      USAGE
    end

    def initialize(
      out:, err:, compiler: Compiler.new, input: $stdin,
      transport_factory: nil,
      clock: -> { Process.clock_gettime(Process::CLOCK_MONOTONIC) },
      sleeper: ->(seconds) { sleep(seconds) }
    )
      @out = out
      @err = err
      @compiler = compiler
      @input = input
      @transport_factory = transport_factory
      @clock = clock
      @sleeper = sleeper
    end

    def run(argv)
      options, source_path = parse_source_options(argv, source_required: true)
      with_session(options.fetch(:device), options.fetch(:timeout)) do |session|
        artifact = @compiler.compile(source_path)
        ensure_ok!(session.ping, "ping")
        ensure_ok!(session.load_volatile(artifact.bytes), "load volatile")
        @out.puts "loaded #{artifact.source_path} (crc32=#{format("%08x", artifact.crc32)})"
      end
      0
    end

    def watch(argv)
      options, source_path = parse_source_options(argv, source_required: true)
      with_session(options.fetch(:device), options.fetch(:timeout)) do |session|
        run_once(session, source_path)
        last_signature = file_signature(source_path)
        stable_polls = 0
        loop do
          sleep 0.2
          current_signature = file_signature(source_path)
          last_signature, stable_polls, ready = watch_state(
            last_signature,
            stable_polls,
            current_signature
          )
          next unless ready

          run_once(session, source_path)
        end
      end
    end

    def repl(argv)
      options, source_path = parse_source_options(argv, source_required: true)
      with_session(options.fetch(:device), options.fetch(:timeout)) do |session|
        Repl.new(
          source_file: SourceFile.new(source_path),
          session: session,
          compiler: @compiler,
          input: @input,
          out: @out,
          err: @err
        ).run
      end
    end

    def status(argv)
      options, = parse_source_options(argv, source_required: false)
      with_session(options.fetch(:device), options.fetch(:timeout)) do |session|
        response = session.status
        ensure_ok!(response, "status")
        @out.puts [
          "protocol_version=#{FrameCodec::PROTOCOL_VERSION}",
          "active_bytecode_crc=#{format("%08x", response.active_bytecode_crc)}",
          "installed_generation=#{response.installed_generation}",
          "callback_overrun_count=#{response.callback_overrun_count}",
          "last_error=#{response.last_error}",
          "free_vm_memory=#{response.free_vm_memory}",
        ].join(" ")
      end
      0
    end

    def reboot(argv)
      options, = parse_source_options(argv, source_required: false)
      with_session(options.fetch(:device), options.fetch(:timeout)) do |session|
        ensure_ok!(session.reboot, "reboot")
        @out.puts "reboot acknowledged; waiting for Daisy Bootloader"
      end
      0
    end

    def install(argv)
      options, source_path = parse_source_options(argv, source_required: true)
      artifact = @compiler.compile(source_path)

      with_session(options.fetch(:device), options.fetch(:timeout)) do |session|
        ensure_ok!(session.load_volatile(artifact.bytes), "load volatile")
        before = session.status
        ensure_ok!(before, "status before install")

        @out.puts "audio will stop and the device will reboot during install"
        unless options.fetch(:yes) || confirm_install?
          @out.puts "install cancelled"
          return 1
        end

        response = session.install(artifact.crc32)
        ensure_ok!(response, "install")
        session.close

        reconnected = wait_for_reconnect(
          options.fetch(:device), options.fetch(:timeout),
          options.fetch(:reconnect_timeout)
        )
        begin
          after_session = Session.new(reconnected, timeout: options.fetch(:timeout))
          after = after_session.status
          ensure_ok!(after, "status after install")
          unless after.active_bytecode_crc == artifact.crc32
            raise ResponseError,
                  "installed bytecode CRC does not match: expected " \
                  "#{format("%08x", artifact.crc32)}, got " \
                  "#{format("%08x", after.active_bytecode_crc)}"
          end
          if after.installed_generation == before.installed_generation
            raise ResponseError,
                  "installed generation did not advance from " \
                  "#{before.installed_generation}"
          end
          @out.puts "installed_generation=#{after.installed_generation} " \
                    "active_bytecode_crc=#{format("%08x", after.active_bytecode_crc)}"
        ensure
          after_session&.close
        end
      end
      0
    end

    private

    def parse_source_options(argv, source_required:)
      options = {
        device: ENV["PARTCH_SEED3_DEVICE"],
        timeout: 2.0,
        reconnect_timeout: 10.0,
        yes: false,
      }
      parser = OptionParser.new do |opts|
        opts.on("--device PATH", "USB CDC device path") { |value| options[:device] = value }
        opts.on("--timeout SECONDS", Float, "response timeout") { |value| options[:timeout] = value }
        opts.on("--reconnect-timeout SECONDS", Float, "reconnect timeout") do |value|
          options[:reconnect_timeout] = value
        end
        opts.on("--yes", "skip install confirmation") { options[:yes] = true }
      end
      parser.parse!(argv)
      source_path = argv.shift
      raise ArgumentError, "source path is required" if source_required && source_path.nil?
      raise ArgumentError, "unexpected arguments: #{argv.join(" ")}" unless argv.empty?
      raise ArgumentError, "--device is required" if options[:device].to_s.empty?

      [options, source_path]
    end

    def with_session(device, timeout)
      transport = open_transport(device, timeout)
      yield Session.new(transport, timeout: timeout)
    ensure
      transport&.close
    end

    def open_transport(device, timeout)
      if @transport_factory
        @transport_factory.call(device, timeout: timeout)
      else
        SerialTransport.open(device)
      end
    end

    def wait_for_reconnect(device, timeout, reconnect_timeout)
      deadline = @clock.call + reconnect_timeout
      last_error = nil
      loop do
        begin
          return open_transport(device, timeout)
        rescue TransportError, SystemCallError => error
          last_error = error
          raise error if @clock.call >= deadline

          @sleeper.call([0.05, deadline - @clock.call].min)
        end
      end
    rescue TransportError => error
      raise TransportError,
            "device did not reconnect within #{reconnect_timeout}s: " \
            "#{(last_error || error).message}"
    end

    def confirm_install?
      @out.print "continue? [y/N] "
      answer = @input.gets
      answer && answer.strip.match?(/\Ay(?:es)?\z/i)
    end

    def run_once(session, source_path)
      artifact = @compiler.compile(source_path)
      ensure_ok!(session.ping, "ping")
      ensure_ok!(session.load_volatile(artifact.bytes), "load volatile")
      @out.puts "loaded #{artifact.source_path} (crc32=#{format("%08x", artifact.crc32)})"
    rescue CompilationError => error
      @err.puts "compile error: #{error.message}"
    end

    def file_signature(path)
      stat = File.stat(path)
      [stat.size, stat.mtime]
    end

    def watch_state(last_signature, stable_polls, current_signature)
      if current_signature == last_signature
        return [last_signature, 0, false]
      end

      stable_polls += 1
      return [last_signature, stable_polls, false] if stable_polls < 2

      [current_signature, 0, true]
    end

    def ensure_ok!(response, operation)
      return response if response.status == ResponseStatus::OK

      raise DeviceResponseError.new(operation, response.status, response.payload)
    end
  end
end
