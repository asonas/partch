# frozen_string_literal: true

embedded_mruby = %w[mruby mruby\/c].include?(RUBY_ENGINE)
unless embedded_mruby
  require "partch/graph"
  require "partch/link"
end

unless embedded_mruby
  begin
    require "partch_xiao"
  rescue LoadError
    # Host tests and a disconnected REPL use the same Ruby surface without the
    # RP2040 native transport being present.
  end
end

module Partch
  class NativeTransport
    def initialize
      raise LinkError, "partch-xiao native transport is unavailable" unless defined?(PartchXiao)

      PartchXiao.open
    end

    def write(bytes)
      PartchXiao.poll
      written = PartchXiao.write_nonblock(bytes)
      written == bytes.bytesize ? written : 0
    end

    def read_nonblock(max_bytes)
      PartchXiao.poll
      PartchXiao.read_nonblock(max_bytes)
    end
  end

  class << self
    def configure(transport = nil)
      Link.configure(transport)
      @active_graph = nil
      @last_error = nil
      self
    end

    alias transport= configure

    def start!
      configure(NativeTransport.new)
    rescue StandardError => error
      configure(nil)
      @last_error = error
      false
    end

    def boot!
      return true if @booted

      return false unless start!

      @booted = true
      if defined?(Task)
        @poll_task = Task.new(name: "partch-seed3-link") do
          while true
            begin
              Partch.poll
            rescue StandardError
              # Keep the REPL task alive; the next poll retries HELLO after a
              # link error and the error remains available through last_error.
            end
            sleep_ms(1)
          end
        end
      end
      true
    rescue StandardError => error
      @booted = false
      @last_error = error
      false
    end

    def poll
      Link.poll
    rescue StandardError => error
      @last_error = error
      raise
    end

    def graph(generation: 1, &block)
      value = Graph.new(generation: generation)
      value.instance_eval(&block) if block
      value
    end

    def status
      Link.status
    end

    def link_diagnostics
      Link.diagnostics
    end

    def diag
      poll_result = begin
        poll
      rescue StandardError
        false
      end
      error = last_error
      link = link_diagnostics
      {
        poll: poll_result,
        connected: connected?,
        status: status,
        link: link,
        protocol_error: link[:last_error_message],
        last_error: error && {class: error.class.to_s, message: error.message}
      }
    end

    def connected?
      Link.connected?
    end

    def on_pot(&callback)
      Link.on_pot(&callback)
    end

    def on_midi(&callback)
      Link.on_midi(&callback)
    end

    def last_error
      @last_error
    end

    def active_graph
      @active_graph
    end

    def __apply_graph(graph, mode)
      graph.to_graph_ir
      Link.send_graph(graph, mode)
      @active_graph = graph
      @last_error = nil
      graph
    rescue StandardError => error
      @last_error = error
      raise
    end
  end

  class Graph
    def apply!
      Partch.__apply_graph(self, :volatile)
    end

    def install!
      Partch.__apply_graph(self, :install)
    end
  end

  @booted = false
  @poll_task = nil
  configure(nil)
end
