# frozen_string_literal: true

require "tempfile"

require_relative "compiler"
require_relative "session"

module PartchSeed3
  class DeviceResponseError < ResponseError
    STATUS_NAMES = {
      ResponseStatus::OK => "ok",
      ResponseStatus::PROTOCOL_ERROR => "protocol_error",
      ResponseStatus::PAYLOAD_TOO_LARGE => "payload_too_large",
      ResponseStatus::CHECKSUM_ERROR => "checksum_error",
      ResponseStatus::BYTECODE_VERSION_ERROR => "bytecode_version_error",
      ResponseStatus::EVALUATION_ERROR => "evaluation_error",
      ResponseStatus::VALIDATION_ERROR => "validation_error",
      ResponseStatus::BUSY => "busy",
      ResponseStatus::STORAGE_ERROR => "storage_error",
      ResponseStatus::RECOVERY_REQUIRED => "recovery_required",
    }.freeze

    attr_reader :operation, :status

    def initialize(operation, status, detail = nil)
      @operation = operation
      @status = status
      status_name = STATUS_NAMES.fetch(status, "unknown")
      detail = detail.to_s
      suffix = detail.empty? ? "" : ": #{detail}"
      super("#{operation} failed with #{status_name} (status=#{status})#{suffix}")
    end
  end

  class SourceFile
    def initialize(path)
      @path = File.expand_path(path.to_s)
    end

    attr_reader :path

    def apply(input, session:, compiler:)
      input = input.to_s
      return nil if input.strip.empty?

      candidate = File.file?(@path) ? File.binread(@path) : "".b
      candidate << input.chomp << "\n"

      temporary = Tempfile.new([".#{File.basename(@path)}.", ".tmp"], File.dirname(@path))
      renamed = false
      begin
        temporary.binmode
        temporary.write(candidate)
        temporary.flush
        temporary.fsync
        temporary.close

        artifact = compiler.compile(temporary.path)
        response = session.load_volatile(artifact.bytes)
        unless response.status == ResponseStatus::OK
          raise DeviceResponseError.new("load volatile", response.status,
                                        response.payload)
        end

        File.rename(temporary.path, @path)
        renamed = true
        artifact
      ensure
        temporary.close unless temporary.closed?
        temporary.unlink unless renamed || !File.exist?(temporary.path)
      end
    end
  end
end
