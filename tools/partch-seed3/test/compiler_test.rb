# frozen_string_literal: true

require_relative "test_helper"

class CompilerTest < Minitest::Test
  def test_accepts_rite_0400
    with_fake_compiler(source: "Partch.output(Osc.new(:sine, freq: 440))\n") do |source_path, pico_root|
      artifact = PartchSeed3::Compiler.new(pico_root: pico_root).compile(source_path)

      assert_equal "RITE0400", artifact.bytes.byteslice(0, 8)
      assert_equal source_path, artifact.source_path
      assert_equal Zlib.crc32("RITE0400fixture"), artifact.crc32
    end
  end

  def test_rejects_wrong_version
    with_fake_compiler(output: "RITE0300fixture") do |source_path, pico_root|
      error = assert_raises(PartchSeed3::BytecodeVersionError) do
        PartchSeed3::Compiler.new(pico_root: pico_root).compile(source_path)
      end

      assert_match "0400", error.message
    end
  end

  def test_rejects_payload_larger_than_32_kib
    with_fake_compiler(output: "RITE0400" + ("x" * 32 * 1024)) do |source_path, pico_root|
      assert_raises(PartchSeed3::PayloadTooLarge) do
        PartchSeed3::Compiler.new(pico_root: pico_root).compile(source_path)
      end
    end
  end

  def test_compiles_seed3_fixture_with_the_pinned_compiler
    Dir.mktmpdir("partch-seed3-compiler-test") do |directory|
      source_path = File.join(directory, "source.rb")
      File.write(source_path, <<~RUBY)
        osc = Osc.new(:sine, freq: 440)
        Partch.output(osc)
      RUBY

      artifact = PartchSeed3::Compiler.new.compile(source_path)

      assert_equal "RITE0400", artifact.bytes.byteslice(0, 8)
      assert_operator artifact.bytes.bytesize, :<=, 32 * 1024
    end
  end

  def test_refuses_path_fallback_when_pinned_compiler_is_missing
    Dir.mktmpdir("partch-seed3-compiler-test") do |directory|
      source_path = File.join(directory, "source.rb")
      path_compiler = File.join(directory, "mrbc")
      File.write(source_path, "nil\n")
      File.write(path_compiler, "#!/bin/sh\nexit 0\n")
      FileUtils.chmod("u+x", path_compiler)

      original_path = ENV["PATH"]
      ENV["PATH"] = directory
      error = assert_raises(PartchSeed3::CompilerNotFound) do
        PartchSeed3::Compiler.new(pico_root: File.join(directory, "picoruby"))
          .compile(source_path)
      end

      assert_match "pinned compiler not found", error.message
    ensure
      ENV["PATH"] = original_path
    end
  end

  def test_reports_compiler_stderr_when_compilation_fails
    with_fake_compiler(stderr: "syntax failure from fake compiler", exit_status: 3) do |source_path, pico_root|
      error = assert_raises(PartchSeed3::CompilationError) do
        PartchSeed3::Compiler.new(pico_root: pico_root).compile(source_path)
      end

      assert_match "syntax failure from fake compiler", error.message
    end
  end

  def test_identifies_an_incomplete_ruby_block
    error = PartchSeed3::CompilationError.new(
      "source.rb:1:8: syntax error, unexpected end-of-input\n" \
      "source.rb:1:1: syntax error, expected an `end` to close the conditional clause"
    )

    assert error.incomplete?
  end

  def test_passes_source_path_as_an_argument_not_shell_code
    Dir.mktmpdir("partch-seed3-compiler-test") do |directory|
      marker_path = File.join(directory, "shell-marker")
      source_path = "#{File.join(directory, "source.rb")}; touch #{marker_path}"
      pico_root = File.join(directory, "picoruby")
      compiler_path = File.join(pico_root, "build", "host", "bin", "mrbc")
      FileUtils.mkdir_p(File.dirname(compiler_path))
      File.write(File.join(directory, "source.rb"), "nil\n")
      File.write(compiler_path, <<~RUBY)
        #!/usr/bin/env ruby
        output = ARGV.fetch(ARGV.index("-o") + 1)
        File.binwrite(output, "RITE0400fixture")
      RUBY
      FileUtils.chmod("u+x", compiler_path)

      PartchSeed3::Compiler.new(pico_root: pico_root).compile(source_path)

      refute File.exist?(marker_path)
    end
  end

  private

  def with_fake_compiler(source: "nil\n", output: "RITE0400fixture", stderr: nil,
                         exit_status: 0)
    Dir.mktmpdir("partch-seed3-compiler-test") do |directory|
      source_path = File.join(directory, "source.rb")
      pico_root = File.join(directory, "picoruby")
      compiler_path = File.join(pico_root, "build", "host", "bin", "mrbc")
      FileUtils.mkdir_p(File.dirname(compiler_path))
      File.write(source_path, source)
      File.write(compiler_path, <<~RUBY)
        #!/usr/bin/env ruby
        #{stderr ? "warn #{stderr.inspect}" : ""}
        #{if exit_status.zero?
            "output = ARGV.fetch(ARGV.index(\"-o\") + 1)\nFile.binwrite(output, #{output.inspect})"
          end}
        exit #{exit_status}
      RUBY
      FileUtils.chmod("u+x", compiler_path)

      yield source_path, pico_root
    end
  end
end
