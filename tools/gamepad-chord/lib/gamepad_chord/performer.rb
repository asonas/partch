# frozen_string_literal: true

require_relative "chord_engine"

module GamepadChord
  # コントローラーの状態の変化を、MIDIのNoteOn/NoteOffの差分に変える。
  # 押している間だけ鳴るゲート発音。コードが変わるとき共通音は鳴らし続ける。
  class Performer
    def initialize(engine:, velocity: 100)
      @engine = engine
      @velocity = velocity
      @held = []
      @direction = :center
      @sounding = []
      @current = nil
    end

    attr_reader :sounding

    # pressed_degrees: 押されている度数（1〜7）の集合
    # direction: StickQuantizer の出力
    # 戻り値: [[:off, note], [:on, note, velocity], ...] の配列
    def update(pressed_degrees, direction)
      track_press_order(pressed_degrees)
      target = @held.last ? [@held.last, direction] : nil
      return [] if target == @current

      @current = target
      next_notes = target ? @engine.chord(*target) : []
      diff(next_notes)
    end

    def all_off
      events = @sounding.map { |note| [:off, note] }
      @sounding = []
      @held = []
      @current = nil
      events
    end

    private

    # 複数のボタンを押しているときは、最後に押したボタンを優先する。
    def track_press_order(pressed_degrees)
      @held.select! { |degree| pressed_degrees.include?(degree) }
      pressed_degrees.each { |degree| @held << degree unless @held.include?(degree) }
    end

    def diff(next_notes)
      events = (@sounding - next_notes).map { |note| [:off, note] }
      events += (next_notes - @sounding).map { |note| [:on, note, @velocity] }
      @sounding = next_notes
      events
    end
  end
end
