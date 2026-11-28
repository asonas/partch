# frozen_string_literal: true

require "minitest/autorun"
require_relative "../lib/gamepad_chord/stick_quantizer"

class StickQuantizerTest < Minitest::Test
  def setup
    @stick = GamepadChord::StickQuantizer.new(enter_radius: 0.5, exit_radius: 0.3, angle_margin: 0.15)
  end

  def test_small_deflection_is_center
    assert_equal :center, @stick.update(0.2, 0.2)
  end

  def test_eight_directions
    s = Math.sqrt(0.5)
    {
      [1, 0] => :right, [s, s] => :up_right, [0, 1] => :up, [-s, s] => :up_left,
      [-1, 0] => :left, [-s, -s] => :down_left, [0, -1] => :down, [s, -s] => :down_right
    }.each do |(x, y), expected|
      stick = GamepadChord::StickQuantizer.new
      assert_equal expected, stick.update(x, y)
    end
  end

  # 戻しかけのスティックで修飾が中央に落ちると、コードが意図せず切り替わる。
  def test_radius_hysteresis_keeps_direction_until_exit_radius
    @stick.update(0.0, 0.9)
    assert_equal :up, @stick.update(0.0, 0.4)
    assert_equal :center, @stick.update(0.0, 0.2)
    assert_equal :center, @stick.update(0.0, 0.4)
  end

  # 上と右上の境界（67.5度）付近で揺れても、方向が交互に切り替わらない。
  def test_angle_hysteresis_near_sector_boundary
    at = ->(degrees) { [Math.cos(degrees * Math::PI / 180), Math.sin(degrees * Math::PI / 180)] }
    assert_equal :up, @stick.update(*at.call(90))
    assert_equal :up, @stick.update(*at.call(65))
    assert_equal :up, @stick.update(*at.call(70))
    assert_equal :up_right, @stick.update(*at.call(50))
  end
end
