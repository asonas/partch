# frozen_string_literal: true

require "partch/graph"
require "partch/link"

begin
  require "partch_xiao"
rescue LoadError
  # Host tests and a disconnected REPL use the same Ruby surface without the
  # RP2040 native transport being present.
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

  configure(nil)
end
