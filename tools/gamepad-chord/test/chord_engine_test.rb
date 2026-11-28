# frozen_string_literal: true

require "minitest/autorun"
require_relative "../lib/gamepad_chord/chord_engine"

class ChordEngineTest < Minitest::Test
  def setup
    @engine = GamepadChord::ChordEngine.new(key_root: 0)
  end

  def pitch_classes(notes)
    notes.map { |note| note % 12 }.sort
  end

  # 7ボタンがキーのダイアトニックコードになっていることが、この楽器の前提。
  def test_diatonic_triads_in_c_major
    expected = {
      1 => [0, 4, 7],   # C
      2 => [2, 5, 9],   # Dm
      3 => [4, 7, 11],  # Em
      4 => [0, 5, 9],   # F
      5 => [2, 7, 11],  # G
      6 => [0, 4, 9],   # Am
      7 => [2, 5, 11]   # Bdim
    }
    expected.each do |degree, pcs|
      @engine.reset_voicing
      assert_equal pcs, pitch_classes(@engine.chord(degree).drop(1)), "degree #{degree}"
    end
  end

  def test_bass_is_the_chord_root_in_the_bass_range
    bass = @engine.chord(5).first
    assert_equal 7, bass % 12
    assert_includes GamepadChord::ChordEngine::BASS_LOW..GamepadChord::ChordEngine::BASS_HIGH, bass
  end

  # キーを変えると、ボタンとコードの対応ごと移調される。
  def test_changing_key_transposes_every_degree
    @engine.key_root = 7
    assert_equal [2, 7, 11], pitch_classes(@engine.chord(1).drop(1)) # G
    @engine.reset_voicing
    assert_equal [2, 6, 9], pitch_classes(@engine.chord(5).drop(1))  # D
  end

  def test_flip_third_swaps_major_and_minor
    assert_equal [0, 3, 7], pitch_classes(@engine.chord(1, :down).drop(1)) # Cm
    @engine.reset_voicing
    assert_equal [2, 6, 9], pitch_classes(@engine.chord(2, :down).drop(1)) # D
  end

  def test_seventh_uses_the_diatonic_seventh
    assert_equal [2, 5, 7, 11], pitch_classes(@engine.chord(5, :right).drop(1)) # G7
    @engine.reset_voicing
    assert_equal [0, 4, 7, 11], pitch_classes(@engine.chord(1, :right).drop(1)) # Cmaj7
  end

  def test_sus4
    assert_equal [0, 5, 7], pitch_classes(@engine.chord(1, :up).drop(1))
  end

  # 9thコードはベースを含めて6音になり、Seed3の6ボイスに収まる必要がある。
  def test_largest_chord_fits_six_voices
    (1..7).each do |degree|
      GamepadChord::ChordEngine::MODIFIERS.each_key do |direction|
        assert_operator @engine.chord(degree, direction).length, :<=, 6
      end
    end
  end

  # 自動ボイスリーディング: C→F→G→C で上声部が最小移動になり、各声部の跳躍が小さい。
  def test_voice_leading_keeps_upper_voices_close
    previous = @engine.chord(1).drop(1)
    [4, 5, 1].each do |degree|
      current = @engine.chord(degree).drop(1)
      current.each do |note|
        nearest = previous.map { |prev| (note - prev).abs }.min
        assert_operator nearest, :<=, 2, "degree #{degree}: #{previous} -> #{current}"
      end
      previous = current
    end
  end

  def test_upper_voices_stay_in_range_over_a_long_progression
    low = GamepadChord::ChordEngine::UPPER_LOW
    high = GamepadChord::ChordEngine::UPPER_HIGH
    progression = [1, 6, 4, 5, 3, 6, 2, 5, 1, 4, 7, 3, 6, 2, 5, 1] * 4
    progression.each do |degree|
      upper = @engine.chord(degree, :right).drop(1)
      assert upper.all? { |note| note.between?(low, high) }, "out of range: #{upper}"
    end
  end
end
