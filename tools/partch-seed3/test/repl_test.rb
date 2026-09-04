# frozen_string_literal: true

require_relative "test_helper"
require "stringio"
require "partch_seed3/repl"

class ReplTest < Minitest::Test
  class ScriptedCompiler
    attr_reader :sources

    def initialize
      @sources = []
    end

    def compile(source_path)
      source = File.binread(source_path)
      @sources << source
      unless source.end_with?("end\n")
        raise PartchSeed3::CompilationError,
              "syntax error, unexpected end-of-input; expected an `end` to close the conditional clause"
      end

      bytes = "RITE0400#{source}".b
      PartchSeed3::BytecodeArtifact.new(bytes, Zlib.crc32(bytes), source_path)
    end
  end

  class RecordingSession
    attr_reader :payloads

    def initialize
      @payloads = []
    end

    def load_volatile(payload)
      @payloads << payload
      PartchSeed3::Response.new(1, PartchSeed3::ResponseStatus::OK, "".b)
    end
  end

  def test_multiline_input_is_evaluated_only_after_the_block_is_closed
    Dir.mktmpdir("partch-seed3-repl") do |directory|
      source_path = File.join(directory, "PATCH.rb")
      original = "Partch.output(Osc.new(:sine, freq: 440))\n"
      File.binwrite(source_path, original)
      compiler = ScriptedCompiler.new
      session = RecordingSession.new
      out = StringIO.new
      err = StringIO.new

      result = PartchSeed3::Repl.new(
        source_file: PartchSeed3::SourceFile.new(source_path),
        session: session,
        compiler: compiler,
        input: StringIO.new("if true\nosc.freq = 880\nend\n"),
        out: out,
        err: err
      ).run

      assert_equal 0, result
      assert_equal original + "if true\nosc.freq = 880\nend\n", File.binread(source_path)
      assert_equal 1, session.payloads.length
      assert_includes out.string, "partch> "
      assert_operator out.string.scan("... ").length, :>=, 2
      assert_empty err.string
      assert_equal 3, compiler.sources.length
    end
  end
end
