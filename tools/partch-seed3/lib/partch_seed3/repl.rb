# frozen_string_literal: true

require_relative "compiler"
require_relative "source_file"
require_relative "transport"

module PartchSeed3
  class Repl
    def initialize(source_file:, session:, compiler:, input:, out:, err:)
      @source_file = source_file
      @session = session
      @compiler = compiler
      @input = input
      @out = out
      @err = err
    end

    def run
      pending = []
      print_prompt(continuation: false)

      while (line = @input.gets)
        pending << line.chomp
        candidate_input = pending.join("\n")

        begin
          artifact = @source_file.apply(
            candidate_input,
            session: @session,
            compiler: @compiler
          )
          pending.clear
          @out.puts "loaded crc32=#{format("%08x", artifact.crc32)}" if artifact
          print_prompt(continuation: false)
        rescue CompilationError, BytecodeError => error
          if error.respond_to?(:incomplete?) && error.incomplete?
            print_prompt(continuation: true)
            next
          end

          @err.puts "compile error: #{error.message}"
          pending.clear
          print_prompt(continuation: false)
        rescue DeviceResponseError => error
          @err.puts "device error: #{error.message}"
          pending.clear
          print_prompt(continuation: false)
        rescue TransportError, ResponseError => error
          @err.puts "transport error: #{error.message}"
          pending.clear
          print_prompt(continuation: false)
        end
      end

      0
    end

    private

    def print_prompt(continuation:)
      @out.print(continuation ? "... " : "partch> ")
    end
  end
end
