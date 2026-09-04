# frozen_string_literal: true

require "minitest/autorun"
require "partch/graph"
require "partch/demo"

class PartchDemoTest < Minitest::Test
  def test_demo_graphs_are_valid
    graphs = [Partch::Demo.sine, Partch::Demo.detune, Partch::Demo.electro]

    graphs.each { |graph| assert_same graph, graph.validate! }
  end
end
