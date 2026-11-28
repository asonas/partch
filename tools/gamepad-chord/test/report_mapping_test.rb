# frozen_string_literal: true

require "minitest/autorun"
require_relative "../lib/gamepad_chord/report_mapping"

class ReportMappingTest < Minitest::Test
  DEFINITION = {
    name: "test", vendor_id: 1, product_id: 2, report_id: 0x01,
    degrees: { 1 => [1, 0x01], 2 => [1, 0x02], 7 => [2, 0x80] },
    left_stick: { x: 3, y: [4, 16] }
  }.freeze

  def setup
    @mapping = GamepadChord::ReportMapping.new(DEFINITION)
  end

  def test_decodes_pressed_degrees_from_bits
    degrees, = @mapping.decode([0x01, 0x03, 0x80, 128, 0x00, 0x80])
    assert_equal [1, 2, 7], degrees.sort
  end

  # vii をトリガーに置く設計なので、アナログ値のトリガーも度数ボタンとして読めなければならない。
  def test_analog_trigger_counts_as_pressed_above_threshold
    mapping = GamepadChord::ReportMapping.new(DEFINITION.merge(degrees: { 7 => [6, :axis, 0x80] }))
    released, = mapping.decode([0x01, 0, 0, 128, 0, 0x80, 0x7f])
    pressed, = mapping.decode([0x01, 0, 0, 128, 0, 0x80, 0xc0])
    assert_empty released
    assert_equal [7], pressed
  end

  def test_ignores_reports_with_another_report_id
    assert_nil @mapping.decode([0x02, 0xFF, 0xFF, 0, 0, 0])
  end

  # HIDは下が正なので、上に倒した値（16bitの0）が +1.0 になる。
  def test_stick_axes_are_normalized_with_up_positive
    _, (x, y) = @mapping.decode([0x01, 0, 0, 255, 0x00, 0x00])
    assert_in_delta 1.0, x
    assert_in_delta 1.0, y
  end
end
