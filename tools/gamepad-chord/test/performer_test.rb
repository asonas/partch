# frozen_string_literal: true

require "minitest/autorun"
require_relative "../lib/gamepad_chord/performer"

class PerformerTest < Minitest::Test
  def setup
    @engine = GamepadChord::ChordEngine.new(key_root: 0)
    @performer = GamepadChord::Performer.new(engine: @engine, velocity: 90)
  end

  def ons(events) = events.select { |e| e.first == :on }.map { |e| e[1] }.sort
  def offs(events) = events.select { |e| e.first == :off }.map { |e| e[1] }.sort

  def test_pressing_a_button_starts_the_chord
    events = @performer.update([1], :center)
    assert_equal [0, 4, 7], ons(events).drop(1).map { |n| n % 12 }.sort
    assert(events.all? { |e| e.first == :on && e[2] == 90 })
  end

  def test_unchanged_state_sends_nothing
    @performer.update([1], :center)
    assert_empty @performer.update([1], :center)
  end

  def test_releasing_all_buttons_stops_every_note
    started = ons(@performer.update([1], :center))
    assert_equal started, offs(@performer.update([], :center))
    assert_empty @performer.sounding
  end

  # 共通音は切らずに鳴らし続ける（C→Am で C と E は残る）。
  def test_common_tones_keep_sounding_across_chord_change
    @performer.update([1], :center)
    events = @performer.update([6], :center)
    assert(ons(events).none? { |note| [0, 4].include?(note % 12) && note > 47 })
    assert(offs(events).none? { |note| [0, 4].include?(note % 12) && note > 47 })
  end

  # 押している間にスティックを倒すと、その場でコードの質感が変わる。
  def test_stick_change_while_held_retriggers_with_modifier
    @performer.update([5], :center)
    @performer.update([5], :right)
    assert_includes @performer.sounding.map { |n| n % 12 }, 5 # G7 の7th = F
  end

  def test_last_pressed_button_wins_and_falls_back_on_release
    @performer.update([1], :center)
    @performer.update([1, 4], :center)
    assert_includes @performer.sounding.map { |n| n % 12 }, 5 # F
    @performer.update([1], :center)
    assert_equal [0, 4, 7], @performer.sounding.drop(1).map { |n| n % 12 }.sort
  end
end
