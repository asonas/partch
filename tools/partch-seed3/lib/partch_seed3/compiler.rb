# frozen_string_literal: true

require "fileutils"
require "open3"
require "tmpdir"
require "zlib"

module PartchSeed3
  BytecodeArtifact = Data.define(:bytes, :crc32, :source_path)

  class BytecodeError < StandardError; end
  class CompilerNotFound < BytecodeError; end
  class CompilationError < BytecodeError
    def incomplete?
      message.match?(/unexpected end-of-input|expected an [`']?end\b.*close/i)
    end
  end
  class BytecodeVersionError < BytecodeError; end
  class PayloadTooLarge < BytecodeError; end

  class Compiler
    EXPECTED_HEADER = "RITE0400".b
    MAX_PAYLOAD_BYTES = 32 * 1024

    def initialize(pico_root: default_pico_root)
      @pico_root = File.expand_path(pico_root)
    end

    def compile(source_path)
      source_path = File.expand_path(source_path.to_s)
      compiler_path = File.join(@pico_root, "build", "host", "bin", "mrbc")
      validate_compiler!(compiler_path)

      temporary_directory = Dir.mktmpdir("partch-seed3-compiler")
      begin
        output_path = File.join(temporary_directory, "payload.mrb")
        stdout, stderr, status = Open3.capture3(
          compiler_path,
          "-o",
          output_path,
          source_path
        )
        unless status.success?
          message = stderr.empty? ? stdout : stderr
          raise CompilationError, message.strip
        end

        bytes = File.binread(output_path)
        validate_bytecode!(bytes)
        BytecodeArtifact.new(bytes, Zlib.crc32(bytes), source_path)
      ensure
        FileUtils.rm_rf(temporary_directory)
      end
    end

    private

    def default_pico_root
      File.expand_path("../../../../lib/picoruby", __dir__)
    end

    def validate_compiler!(compiler_path)
      return if File.file?(compiler_path) && File.executable?(compiler_path)

      raise CompilerNotFound, "pinned compiler not found: #{compiler_path}"
    end

    def validate_bytecode!(bytes)
      header = bytes.byteslice(0, EXPECTED_HEADER.bytesize)
      unless header == EXPECTED_HEADER
        raise BytecodeVersionError,
              "expected RITE0400 bytecode, got #{header.inspect}"
      end

      return if bytes.bytesize <= MAX_PAYLOAD_BYTES

      raise PayloadTooLarge,
            "bytecode is #{bytes.bytesize} bytes; maximum is #{MAX_PAYLOAD_BYTES}"
    end
  end
end
