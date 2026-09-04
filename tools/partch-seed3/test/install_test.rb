# frozen_string_literal: true

require_relative "test_helper"
require "stringio"
require "partch_seed3/cli"

class InstallTest < Minitest::Test
  class FakeCompiler
    def initialize(artifact)
      @artifact = artifact
    end

    def compile(_source_path)
      @artifact
    end
  end

  class ScriptedTransport
    attr_reader :requests

    def initialize(status_payloads: [], response_statuses: [])
      @status_payloads = status_payloads.dup
      @response_statuses = response_statuses.dup
      @input = "".b
      @requests = []
      @closed = false
    end

    def write_all(wire)
      frame = PartchSeed3::FrameCodec.decode(wire)
      @requests << frame
      payload = case frame.type
                when PartchSeed3::MessageType::STATUS
                  @status_payloads.shift || status_payload
                else
                  [@response_statuses.shift || PartchSeed3::ResponseStatus::OK].pack("C")
                end
      @input << PartchSeed3::FrameCodec.encode(
        type: PartchSeed3::MessageType::RESPONSE,
        request_id: frame.request_id,
        payload: payload
      )
      wire.bytesize
    end

    def read_exact(bytes, timeout:)
      raise "unexpected timeout" if @input.bytesize < bytes

      chunk = @input.byteslice(0, bytes)
      @input = @input.byteslice(bytes..).to_s.b
      chunk
    end

    def close
      @closed = true
    end

    private

    def status_payload
      [
        PartchSeed3::ResponseStatus::OK,
        0,
        0,
        0,
        4096,
        PartchSeed3::ResponseStatus::OK,
      ].pack("CVVVVC")
    end
  end

  class TransportFactory
    attr_reader :opens

    def initialize(sequence)
      @sequence = sequence.dup
      @opens = []
    end

    def call(device, timeout:)
      @opens << [device, timeout]
      next_transport = @sequence.shift
      raise next_transport if next_transport.is_a?(Exception)

      next_transport
    end
  end

  def setup
    @bytes = "RITE0400payload".b
    @artifact = PartchSeed3::BytecodeArtifact.new(
      @bytes,
      Zlib.crc32(@bytes),
      "/tmp/PATCH.rb"
    )
    @source_path = File.join(Dir.tmpdir, "partch-seed3-install-PATCH.rb")
    File.binwrite(@source_path, "Partch.output(Osc.new(:sine, freq: 440))\n")
  end

  def teardown
    File.delete(@source_path) if File.file?(@source_path)
  end

  def build_status(generation:, active_crc: 0)
    [
      PartchSeed3::ResponseStatus::OK,
      active_crc,
      generation,
      0,
      4096,
      PartchSeed3::ResponseStatus::OK,
    ].pack("CVVVVC")
  end

  def run_cli(factory, input: "", yes: true)
    argv = [@source_path, "--device", "/dev/fake"]
    argv << "--yes" if yes
    PartchSeed3::CLI.run(
      ["install", *argv],
      out: @out = StringIO.new,
      err: @err = StringIO.new,
      input: StringIO.new(input),
      compiler: FakeCompiler.new(@artifact),
      transport_factory: factory,
      clock: -> { @clock = (@clock || 0.0) + 0.01 },
      sleeper: ->(_seconds) {}
    )
  end

  def test_install_loads_volatile_then_installs_exact_crc_and_verifies_reconnect
    initial = ScriptedTransport.new
    after_reboot = ScriptedTransport.new(
      status_payloads: [build_status(generation: 8, active_crc: @artifact.crc32)]
    )
    factory = TransportFactory.new(
      [initial, PartchSeed3::TransportDisconnected.new("disconnected"), after_reboot]
    )

    result = run_cli(factory)

    assert_equal 0, result
    assert_equal [
      PartchSeed3::MessageType::LOAD_VOLATILE,
      PartchSeed3::MessageType::STATUS,
      PartchSeed3::MessageType::INSTALL,
    ], initial.requests.map(&:type)
    assert_equal @artifact.bytes, initial.requests[0].payload
    assert_equal [@artifact.crc32].pack("V"), initial.requests[2].payload
    assert_equal [PartchSeed3::MessageType::STATUS], after_reboot.requests.map(&:type)
    assert_includes @out.string, "audio will stop"
    assert_includes @out.string, "installed_generation=8"
  end

  def test_install_does_not_send_install_when_live_evaluation_fails
    initial = ScriptedTransport.new(
      response_statuses: [PartchSeed3::ResponseStatus::EVALUATION_ERROR]
    )
    factory = TransportFactory.new([initial])

    result = run_cli(factory)

    assert_equal 1, result
    assert_equal [
      PartchSeed3::MessageType::LOAD_VOLATILE,
    ], initial.requests.map(&:type)
    refute_includes initial.requests.map(&:type), PartchSeed3::MessageType::INSTALL
  end

  def test_install_requires_confirmation_unless_yes_is_supplied
    initial = ScriptedTransport.new
    factory = TransportFactory.new([initial])

    result = run_cli(factory, input: "n\n", yes: false)

    assert_equal 1, result
    assert_equal [
      PartchSeed3::MessageType::LOAD_VOLATILE,
      PartchSeed3::MessageType::STATUS,
    ], initial.requests.map(&:type)
    assert_includes @out.string, "audio will stop"
    refute_includes initial.requests.map(&:type), PartchSeed3::MessageType::INSTALL
  end

  def test_install_returns_nonzero_when_reconnected_status_does_not_match
    initial = ScriptedTransport.new
    after_reboot = ScriptedTransport.new(
      status_payloads: [build_status(generation: 9, active_crc: 0)]
    )
    factory = TransportFactory.new(
      [initial, PartchSeed3::TransportDisconnected.new("disconnected"), after_reboot]
    )

    result = run_cli(factory)

    assert_equal 1, result
    assert_includes @err.string, "installed bytecode CRC"
  end
end
