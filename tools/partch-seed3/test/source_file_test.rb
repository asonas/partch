# frozen_string_literal: true

require_relative "test_helper"
require "partch_seed3/source_file"

class SourceFileTest < Minitest::Test
  class RecordingCompiler
    attr_reader :source_paths

    def initialize(bytes: "RITE0400payload".b, error: nil)
      @bytes = bytes
      @error = error
      @source_paths = []
    end

    def compile(source_path)
      @source_paths << source_path
      raise @error if @error

      PartchSeed3::BytecodeArtifact.new(@bytes, Zlib.crc32(@bytes), source_path)
    end
  end

  class FakeSession
    attr_reader :payloads

    def initialize(response)
      @response = response
      @payloads = []
    end

    def load_volatile(payload)
      @payloads << payload
      raise @response if @response.is_a?(Exception)

      @response
    end
  end

  def test_appends_input_and_replaces_the_canonical_file_after_device_success
    Dir.mktmpdir("partch-seed3-source-file") do |directory|
      source_path = File.join(directory, "PATCH.rb")
      original = "osc = Osc.new(:sine, freq: 440)\nPartch.output(osc)\n"
      File.binwrite(source_path, original)
      compiler = RecordingCompiler.new
      session = FakeSession.new(ok_response)

      artifact = PartchSeed3::SourceFile.new(source_path).apply(
        "osc.freq = 880",
        session: session,
        compiler: compiler
      )

      assert_equal "RITE0400payload", artifact.bytes
      assert_equal original + "osc.freq = 880\n", File.binread(source_path)
      assert_equal [artifact.bytes], session.payloads
      candidate_path = compiler.source_paths.fetch(0)
      assert_equal directory, File.dirname(candidate_path)
      refute File.exist?(candidate_path)
    end
  end

  def test_compile_error_leaves_the_canonical_file_unchanged
    Dir.mktmpdir("partch-seed3-source-file") do |directory|
      source_path = File.join(directory, "PATCH.rb")
      original = "Partch.output(Osc.new(:sine, freq: 440))\n"
      File.binwrite(source_path, original)
      compiler = RecordingCompiler.new(error: PartchSeed3::CompilationError.new("syntax error"))
      session = FakeSession.new(ok_response)

      assert_raises(PartchSeed3::CompilationError) do
        PartchSeed3::SourceFile.new(source_path).apply(
          "this is not ruby",
          session: session,
          compiler: compiler
        )
      end

      assert_equal original, File.binread(source_path)
      assert_empty session.payloads
      refute File.exist?(compiler.source_paths.fetch(0))
    end
  end

  def test_device_runtime_error_leaves_the_canonical_file_unchanged
    Dir.mktmpdir("partch-seed3-source-file") do |directory|
      source_path = File.join(directory, "PATCH.rb")
      original = "Partch.output(Osc.new(:sine, freq: 440))\n"
      File.binwrite(source_path, original)
      compiler = RecordingCompiler.new
      session = FakeSession.new(
        PartchSeed3::Response.new(
          1,
          PartchSeed3::ResponseStatus::EVALUATION_ERROR,
          "ArgumentError: frequency is out of range".b
        )
      )

      error = assert_raises(PartchSeed3::DeviceResponseError) do
        PartchSeed3::SourceFile.new(source_path).apply(
          "osc.freq = 880",
          session: session,
          compiler: compiler
        )
      end

      assert_equal PartchSeed3::ResponseStatus::EVALUATION_ERROR, error.status
      assert_match "evaluation_error", error.message
      assert_match "ArgumentError: frequency is out of range", error.message
      assert_equal original, File.binread(source_path)
      refute File.exist?(compiler.source_paths.fetch(0))
    end
  end

  def test_transport_timeout_leaves_the_canonical_file_unchanged
    Dir.mktmpdir("partch-seed3-source-file") do |directory|
      source_path = File.join(directory, "PATCH.rb")
      original = "Partch.output(Osc.new(:sine, freq: 440))\n"
      File.binwrite(source_path, original)
      compiler = RecordingCompiler.new
      session = FakeSession.new(PartchSeed3::TransportError.new("read timeout"))

      assert_raises(PartchSeed3::TransportError) do
        PartchSeed3::SourceFile.new(source_path).apply(
          "osc.freq = 880",
          session: session,
          compiler: compiler
        )
      end

      assert_equal original, File.binread(source_path)
      refute File.exist?(compiler.source_paths.fetch(0))
    end
  end

  def test_blank_input_does_not_compile_or_change_the_canonical_file
    Dir.mktmpdir("partch-seed3-source-file") do |directory|
      source_path = File.join(directory, "PATCH.rb")
      original = "Partch.output(Osc.new(:sine, freq: 440))\n"
      File.binwrite(source_path, original)
      compiler = RecordingCompiler.new
      session = FakeSession.new(ok_response)

      result = PartchSeed3::SourceFile.new(source_path).apply(
        " \n\t",
        session: session,
        compiler: compiler
      )

      assert_nil result
      assert_empty compiler.source_paths
      assert_empty session.payloads
      assert_equal original, File.binread(source_path)
    end
  end

  private

  def ok_response
    PartchSeed3::Response.new(1, PartchSeed3::ResponseStatus::OK, "".b)
  end
end
