# frozen_string_literal: true

require "partch/graph_ir" unless %w[mruby mruby\/c].include?(RUBY_ENGINE)

module Partch
  class GraphError < StandardError; end
  class GraphLimitError < GraphError; end
  class GraphValidationError < GraphError; end

  Node = Struct.new(:id, :type, :type_id, :parameters)
  Edge = Struct.new(:source_node, :source_port,
                    :destination_node, :destination_port)
  Parameter = Struct.new(:node_id, :parameter_id, :value,
                         :smoothing_ms, :flags)
  Binding = Struct.new(:source_kind, :source_index, :target_node,
                       :target_parameter, :min, :max, :curve, :flags)

  class Graph
    NODE_TYPES = {
      oscillator: 1,
      mixer: 2,
      adsr: 3,
      lowpass: 4,
      gain: 5,
      stereo_output: 6
    }.freeze

    WAVEFORMS = {sine: 0, saw: 1, square: 2, triangle: 3}.freeze

    PARAMETER_IDS = {
      oscillator: {waveform: 1, frequency_hz: 2, level: 3, gate: 4},
      adsr: {attack: 1, decay: 2, sustain: 3, release: 4, gate: 5},
      lowpass: {cutoff_hz: 1},
      gain: {level: 1}
    }.freeze

    MAX_NODES = 32
    MAX_EDGES = 64
    MAX_PARAMETERS = 128
    MAX_BINDINGS = 16

    attr_reader :generation, :nodes

    def initialize(generation: 1)
      @generation = generation
      @nodes = []
      @unsupported_lowpass_resonance = false
    end

    def edges
      @edges ||= []
    end

    def parameters
      @parameters ||= []
    end

    def bindings
      @bindings ||= []
    end

    def oscillator(waveform, frequency_hz:, level: 1.0, gate: 1.0)
      waveform_id = WAVEFORMS[waveform]
      unless waveform_id
        raise GraphValidationError, "unknown oscillator waveform: #{waveform}"
      end

      node = add_node(:oscillator, 4)
      add_parameter(node, PARAMETER_IDS[:oscillator][:waveform], waveform_id)
      add_parameter(node, PARAMETER_IDS[:oscillator][:frequency_hz], frequency_hz)
      add_parameter(node, PARAMETER_IDS[:oscillator][:level], level)
      add_parameter(node, PARAMETER_IDS[:oscillator][:gate], gate)
      node
    end

    def mixer(*inputs)
      node = add_node(:mixer)
      inputs.each_with_index { |input, port| connect(input, node,
                                                     destination_port: port) }
      node
    end

    def adsr(input, attack:, decay:, sustain:, release:, gate: 1.0)
      node = add_node(:adsr, 5)
      add_parameter(node, PARAMETER_IDS[:adsr][:attack], attack)
      add_parameter(node, PARAMETER_IDS[:adsr][:decay], decay)
      add_parameter(node, PARAMETER_IDS[:adsr][:sustain], sustain)
      add_parameter(node, PARAMETER_IDS[:adsr][:release], release)
      add_parameter(node, PARAMETER_IDS[:adsr][:gate], gate)
      connect(input, node)
      node
    end

    def lowpass(input, cutoff_hz:, resonance: nil)
      @unsupported_lowpass_resonance = true unless resonance.nil?
      node = add_node(:lowpass, 1)
      add_parameter(node, PARAMETER_IDS[:lowpass][:cutoff_hz], cutoff_hz)
      connect(input, node)
      node
    end

    def gain(input, level:)
      node = add_node(:gain, 1)
      add_parameter(node, PARAMETER_IDS[:gain][:level], level)
      connect(input, node)
      node
    end

    def output(input)
      node = add_node(:stereo_output)
      connect(input, node)
      node
    end

    def connect(source, destination, source_port: 0, destination_port: 0)
      enforce_limit!(edges, MAX_EDGES, "edges")
      edges << Edge.new(source.id, source_port, destination.id,
                        destination_port)
      destination
    end

    def pot(index)
      PotBindingBuilder.new(self, index)
    end

    def midi
      MidiBindingBuilder.new(self)
    end

    def to_graph_ir
      GraphIR.encode(self)
    end

    def validate!
      raise GraphValidationError, "graph is empty" if @nodes.empty?
      if @unsupported_lowpass_resonance
        raise GraphValidationError,
              "lowpass resonance is not supported by the current Graph IR"
      end

      validate_counts!
      validate_nodes!
      validate_edges!
      validate_parameters!
      validate_bindings!
      validate_dag!
      self
    end

    def add_binding(binding)
      enforce_limit!(bindings, MAX_BINDINGS, "bindings")
      bindings << binding
      binding
    end

    def parameter_id(node, name)
      PARAMETER_IDS.fetch(node.type, {})[name]
    end

    private

    def add_node(type, parameter_count = 0)
      enforce_limit!(@nodes, MAX_NODES, "nodes")
      if parameter_count > 0 && parameters.length + parameter_count > MAX_PARAMETERS
        raise GraphLimitError, "graph exceeds #{MAX_PARAMETERS} parameters"
      end

      node = Node.new(@nodes.length + 1, type, NODE_TYPES.fetch(type), [])
      @nodes << node
      node
    end

    def add_parameter(node, parameter_id, value)
      parameter = Parameter.new(node.id, parameter_id, value.to_f, 0, 0)
      node.parameters << parameter
      parameters << parameter
    end

    def enforce_limit!(collection, limit, name)
      return if collection.length < limit

      raise GraphLimitError, "graph exceeds #{limit} #{name}"
    end

    def validate_counts!
      raise GraphLimitError, "graph exceeds #{MAX_NODES} nodes" if @nodes.length > MAX_NODES
      raise GraphLimitError, "graph exceeds #{MAX_EDGES} edges" if edges.length > MAX_EDGES
      if parameters.length > MAX_PARAMETERS
        raise GraphLimitError, "graph exceeds #{MAX_PARAMETERS} parameters"
      end
      if bindings.length > MAX_BINDINGS
        raise GraphLimitError, "graph exceeds #{MAX_BINDINGS} bindings"
      end
    end

    def validate_nodes!
      @nodes.each_with_index do |node, index|
        previous = 0
        while previous < index
          if @nodes[previous].id == node.id
            raise GraphValidationError, "duplicate node id"
          end
          previous += 1
        end
        unless NODE_TYPES[node.type] == node.type_id
          raise GraphValidationError, "unknown node type"
        end
      end
    end

    def validate_edges!
      edges.each do |edge|
        source = find_node(edge.source_node)
        destination = find_node(edge.destination_node)
        raise GraphValidationError, "edge references missing node" unless source && destination
        unless valid_source_port?(source, edge.source_port) &&
               valid_destination_port?(destination, edge.destination_port)
          raise GraphValidationError, "edge references invalid port"
        end
      end
    end

    def valid_source_port?(node, port)
      node.type != :stereo_output && port == 0
    end

    def valid_destination_port?(node, port)
      return port.between?(0, 3) if node.type == :mixer

      node.type != :oscillator && port == 0
    end

    def validate_parameters!
      parameters.each do |parameter|
        node = find_node(parameter.node_id)
        raise GraphValidationError, "parameter references missing node" unless node
        unless finite_number?(parameter.value)
          raise GraphValidationError, "parameter must be finite"
        end
        unless valid_parameter?(node.type, parameter.parameter_id, parameter.value)
          raise GraphValidationError, "parameter is out of range"
        end
      end
    end

    def valid_parameter?(type, id, value)
      case type
      when :oscillator
        return value == 0.0 || value == 1.0 || value == 2.0 || value == 3.0 if id == 1
        return value.between?(20.0, 20_000.0) if id == 2
        return value.between?(0.0, 1.0) if id == 3 || id == 4
      when :adsr
        return value.between?(0.0, 60.0) if id == 1 || id == 2 || id == 4
        return value.between?(0.0, 1.0) if id == 3 || id == 5
      when :lowpass
        return value.between?(20.0, 20_000.0) if id == 1
      when :gain
        return value.between?(0.0, 1.0) if id == 1
      end
      false
    end

    def validate_bindings!
      bindings.each do |binding|
        node = find_node(binding.target_node)
        raise GraphValidationError, "binding references missing node" unless node
        unless finite_number?(binding.min) && finite_number?(binding.max) &&
               binding.min <= binding.max
          raise GraphValidationError, "binding range must be finite and ordered"
        end

        if binding.source_kind == GraphIR::SOURCE_POT
          validate_pot_binding!(binding, node)
        elsif binding.source_kind == GraphIR::SOURCE_MIDI_NOTE
          unless node.type == :oscillator && binding.target_parameter == 0
            raise GraphValidationError, "MIDI note binding requires an oscillator"
          end
        else
          raise GraphValidationError, "unknown binding source"
        end

        if binding.flags & GraphIR::OFFLINE_SAFE != 0 &&
           !offline_safe?(binding, node)
          raise GraphValidationError, "invalid offline_safe binding"
        end
      end
    end

    def validate_pot_binding!(binding, node)
      unless binding.source_index.between?(0, 3)
        raise GraphValidationError, "pot index must be between 0 and 3"
      end
      unless valid_parameter?(node.type, binding.target_parameter, binding.min) &&
             valid_parameter?(node.type, binding.target_parameter, binding.max)
        raise GraphValidationError, "binding target or range is invalid"
      end
    end

    def offline_safe?(binding, node)
      return false unless binding.source_kind == GraphIR::SOURCE_POT

      case node.type
      when :oscillator
        binding.target_parameter == 2 || binding.target_parameter == 3
      when :adsr
        binding.target_parameter >= 1 && binding.target_parameter <= 4
      when :lowpass, :gain
        binding.target_parameter == 1
      else
        false
      end
    end

    def validate_dag!
      indegree = Array.new(@nodes.length, 0)
      edges.each do |edge|
        indegree[node_index(edge.destination_node)] += 1
      end
      queue = []
      @nodes.each_with_index do |_node, index|
        queue << index if indegree[index].zero?
      end
      queue_head = 0
      visited = 0

      while queue_head < queue.length
        node_index = queue[queue_head]
        queue_head += 1
        visited += 1
        edges.each do |edge|
          next unless edge.source_node == @nodes[node_index].id

          destination_index = node_index(edge.destination_node)
          indegree[destination_index] -= 1
          queue << destination_index if indegree[destination_index].zero?
        end
      end

      raise GraphValidationError, "graph contains a cycle" unless visited == @nodes.length
    end

    def find_node(id)
      @nodes.each { |node| return node if node.id == id }
      nil
    end

    def node_index(id)
      @nodes.each_with_index { |node, index| return index if node.id == id }
      nil
    end

    def finite_number?(value)
      value.respond_to?(:finite?) && value.finite?
    end
  end

  class PotBindingBuilder
    def initialize(graph, index)
      @graph = graph
      @index = index
    end

    def bind(node, parameter, min:, max:, offline: false)
      parameter_id = @graph.parameter_id(node, parameter)
      unless parameter_id
        raise GraphValidationError, "unknown binding target parameter"
      end

      @graph.add_binding(Binding.new(
                           GraphIR::SOURCE_POT, @index, node.id, parameter_id,
                           min.to_f, max.to_f, GraphIR::CURVE_LINEAR,
                           offline ? GraphIR::OFFLINE_SAFE : 0
                         ))
    end
  end

  class MidiBindingBuilder
    def initialize(graph)
      @graph = graph
    end

    def note_to(node, offline: false)
      @graph.add_binding(Binding.new(
                           GraphIR::SOURCE_MIDI_NOTE, 0, node.id, 0,
                           0.0, 0.0, GraphIR::CURVE_LINEAR,
                           offline ? GraphIR::OFFLINE_SAFE : 0
                         ))
    end
  end

  def self.graph(generation: 1, &block)
    graph = Graph.new(generation: generation)
    graph.instance_eval(&block) if block
    graph
  end
end
