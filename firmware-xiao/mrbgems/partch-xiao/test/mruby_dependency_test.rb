# frozen_string_literal: true

require "minitest/autorun"

class MrubyDependencyTest < Minitest::Test
  BUILD_CONFIG = File.expand_path(
    "../../../../lib/picoruby/build_config/r2p2-picoruby-xiao_rp2040.rb", __dir__)
  RP2350_BUILD_CONFIG = File.expand_path(
    "../../../../lib/picoruby/build_config/r2p2-picoruby-xiao_rp2350.rb", __dir__)
  MINIMAL_BUILD_CONFIG = File.expand_path(
    "../../../../lib/picoruby/build_config/r2p2-picoruby-xiao_rp2040_minimal.rb", __dir__)
  MINIMAL_SHELL_GEMBOX = File.expand_path(
    "../../../../lib/picoruby/mrbgems/minimal_shell.gembox", __dir__)
  CMAKE_CONFIG = File.expand_path(
    "../../../../lib/picoruby/mrbgems/picoruby-r2p2/cmake/CMakeLists.txt", __dir__)
  R2P2_TASK = File.expand_path(
    "../../../../lib/picoruby/tasks/picoruby/r2p2.rake", __dir__)
  GRAPH_IMPLEMENTATION = File.expand_path("../mrblib/partch/graph.rb", __dir__)
  GRAPH_PROBE = File.expand_path(
    "../../../../lib/picoruby/mrbgems/picoruby-r2p2/mrblib/partch_graph_probe.rb", __dir__)

  def test_xiao_mruby_config_includes_struct_core_gem
    assert_match(
      /conf\.gem gemdir: File\.expand_path\(\n\s+['\"]\.\.\/mrbgems\/picoruby-mruby\/lib\/mruby\/mrbgems\/mruby-struct['\"], __dir__\)/,
      File.read(BUILD_CONFIG))
  end

  def test_xiao_rp2040_target_has_the_default_heap_size
    assert_match(
      /PARTCH_MRUBY_HEAP_SIZE_KB.*?208/m,
      File.read(CMAKE_CONFIG))
  end

  def test_xiao_rp2040_heap_size_can_be_overridden_for_build_probe
    cmake = File.read(CMAKE_CONFIG)

    assert_match(/CACHE STRING.*mruby heap/m, cmake)
    assert_match(/HEAP_SIZE=\$\{PARTCH_MRUBY_HEAP_SIZE\}/, cmake)
    assert_match(/HEAP_SIZE_KB=\$\{PARTCH_MRUBY_HEAP_SIZE_KB\}/, cmake)
  end

  def test_xiao_rp2350_target_uses_the_xiao_board_and_larger_heap
    config = File.read(RP2350_BUILD_CONFIG)
    rake = File.read(R2P2_TASK)

    assert_match(/-mcpu=cortex-m33/, config)
    assert_match(/xiao_rp2350/, rake)
    assert_match(/seeed_xiao_rp2350/, rake)
    assert_match(/r2p2_def_heap_size\(board\)/, rake)
    assert_match(/board == ['"]xiao_rp2350['"] \? ['"]396['"] : ['"]208['"]/, rake)
    assert_match(
      /PICO_BOARD STREQUAL "seeed_xiao_rp2350"\).*?LFS_FLASH_TARGET_OFFSET=0x00180000/m,
      File.read(CMAKE_CONFIG))
  end

  def test_minimal_xiao_profile_keeps_shell_but_drops_optional_ui_gems
    config = File.read(MINIMAL_BUILD_CONFIG)
    gembox = File.read(MINIMAL_SHELL_GEMBOX)

    assert_match(/conf\.gembox ['"]minimal_shell['"]/, config)
    assert_match(/picoruby-shell/, gembox)
    refute_match(/picoruby-picoline|picoruby-vim|picoruby-rapicco/, gembox)
  end

  def test_minimal_xiao_profile_uses_the_same_rp2040_board_definition
    rake = File.read(R2P2_TASK)

    assert_match(/xiao_rp2040_minimal/, rake)
    assert_match(/seeed_xiao_rp2040/, rake)
  end

  def test_graph_does_not_require_mruby_enum_ext
    implementation = File.read(GRAPH_IMPLEMENTATION)

    refute_match(/each_with_object/, implementation)
    refute_match(/@nodes\.map|@nodes\.select|\.uniq/, implementation)
    refute_match(/def nodes_by_id/, implementation)
  end

  def test_precompiled_graph_probe_avoids_shell_irb_and_sandbox
    probe = File.read(GRAPH_PROBE)

    assert_match(/Partch\.graph/, probe)
    assert_match(/GRAPH_PROBE:GRAPH_BUILT/, probe)
    assert_match(/GRAPH_PROBE:VALIDATED/, probe)
    refute_match(/Shell|Sandbox|irb/i, probe)
  end

  def test_r2p2_can_select_the_precompiled_graph_probe_entrypoint
    cmake = File.read(CMAKE_CONFIG)
    rake = File.read(R2P2_TASK)

    assert_match(/PARTCH_RUBY_ENTRYPOINT/, cmake)
    assert_match(/PARTCH_RUBY_ENTRYPOINT_SOURCE/, cmake)
    assert_match(/R2P2_RUBY_ENTRYPOINT/, rake)
  end

  def test_graph_builders_avoid_temporary_parameter_tuples
    implementation = File.read(GRAPH_IMPLEMENTATION)

    assert_match(/def add_parameter\(node, parameter_id, value\)/, implementation)
    assert_match(/def edges\n\s+@edges \|\|= \[\]/, implementation)
    assert_match(/def parameters\n\s+@parameters \|\|= \[\]/, implementation)
    assert_match(/def bindings\n\s+@bindings \|\|= \[\]/, implementation)
    refute_match(/add_node\(:oscillator, \[/, implementation)
    refute_match(/add_node\(:adsr, \[/, implementation)
  end
end
