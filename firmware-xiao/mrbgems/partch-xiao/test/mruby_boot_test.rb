# frozen_string_literal: true

require "minitest/autorun"

class MrubyBootTest < Minitest::Test
  MRBLIB_DIR = File.expand_path("../mrblib", __dir__)

  def setup
    @original_engine = Object.const_get(:RUBY_ENGINE)
    Object.send(:remove_const, :RUBY_ENGINE)
    Object.const_set(:RUBY_ENGINE, "mruby")

    @original_require = Kernel.instance_method(:require)
    original_require = @original_require
    Kernel.send(:define_method, :require) do |name|
      if name.start_with?("partch")
        raise "embedded boot must not load bundled file: #{name}"
      end

      original_require.bind(self).call(name)
    end
  end

  def teardown
    Kernel.send(:define_method, :require, @original_require)
    Object.send(:remove_const, :RUBY_ENGINE)
    Object.const_set(:RUBY_ENGINE, @original_engine)
  end

  def test_embedded_boot_loads_bundled_ruby_files_before_the_entrypoint
    %w[partch/graph_ir.rb partch/graph.rb partch/link.rb partch.rb].each do |path|
      load File.join(MRBLIB_DIR, path)
    end

    assert defined?(Partch::Graph)
    assert defined?(Partch::Link)
    refute Partch.connected?
  end
end
