# frozen_string_literal: true

module Partch
  module GraphIR
    MAGIC = "PGRF"
    VERSION = 1
    HEADER_BYTES = 32
    NODE_BYTES = 16
    EDGE_BYTES = 8
    PARAMETER_BYTES = 12
    BINDING_BYTES = 20
    MAX_BYTES = 32 * 1024

    SOURCE_POT = 1
    SOURCE_MIDI_NOTE = 2
    CURVE_LINEAR = 0
    OFFLINE_SAFE = 0x01

    module_function

    def encode(graph)
      graph.validate!
      ordered_edges = []
      graph.nodes.each do |node|
        graph.edges.each do |edge|
          ordered_edges << edge if edge.source_node == node.id
        end
      end

      parameter_start = 0
      edge_start = 0
      node_records = graph.nodes.map do |node|
        node_parameters = graph.parameters.select do |parameter|
          parameter.node_id == node.id
        end
        node_edges = ordered_edges.select { |edge| edge.source_node == node.id }
        record = [node.id, node.type_id, 0, parameter_start,
                  node_parameters.length, edge_start, node_edges.length,
                  0].pack("vCCvvvvV")
        parameter_start += node_parameters.length
        edge_start += node_edges.length
        record
      end.join

      edge_records = ordered_edges.map do |edge|
        [edge.source_node, edge.source_port, edge.destination_node,
         edge.destination_port, 0].pack("vCvCv")
      end.join

      parameter_records = graph.parameters.map do |parameter|
        [parameter.node_id, parameter.parameter_id, parameter.value,
         parameter.smoothing_ms, parameter.flags].pack("vvevv")
      end.join

      binding_records = graph.bindings.map do |binding|
        [binding.source_kind, binding.source_index, binding.target_node,
         binding.target_parameter, binding.min, binding.max, binding.curve,
         binding.flags].pack("CCvveeCCx4")
      end.join

      payload = node_records + edge_records + parameter_records + binding_records
      header = [MAGIC, VERSION, HEADER_BYTES, graph.generation,
                graph.nodes.length, ordered_edges.length,
                graph.parameters.length, graph.bindings.length,
                payload.bytesize, crc32(payload), 0].pack("a4vvVvvvvVVV")
      encoded = header + payload
      validate_size!(encoded)
      encoded
    end

    def validate_size!(bytes)
      return bytes if bytes.bytesize <= MAX_BYTES

      raise GraphLimitError, "Graph IR exceeds #{MAX_BYTES} bytes"
    end

    def crc32(bytes)
      value = 0xffffffff
      bytes.each_byte do |byte|
        value ^= byte
        8.times do
          value = (value >> 1) ^ ((value & 1).zero? ? 0 : 0xedb88320)
        end
      end
      (~value) & 0xffffffff
    end
  end
end
