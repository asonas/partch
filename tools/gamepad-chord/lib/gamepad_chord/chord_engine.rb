# frozen_string_literal: true

module GamepadChord
  # キー内の度数とスティックの修飾から、鳴らすMIDIノートを決める。
  # 後でRP2350のPicoRubyへ移すため、gemや入出力に依存せず、Array・Hash・Integerだけで書く。
  class ChordEngine
    MAJOR_SCALE = [0, 2, 4, 5, 7, 9, 11].freeze

    # スティック9ポジションに割り当てるコード修飾。演奏しながら入れ替える前提の表。
    MODIFIERS = {
      center: :diatonic,
      down: :flip_third,
      up: :sus4,
      right: :seventh,
      left: :invert,
      up_right: :ninth,
      up_left: :add9,
      down_right: :diminished,
      down_left: :augmented
    }.freeze

    BASS_LOW = 36
    BASS_HIGH = 47
    UPPER_LOW = 52
    UPPER_HIGH = 76
    UPPER_CENTER = 62

    attr_reader :key_root

    # key_root: キーの主音のピッチクラス（0=C、7=G など）
    def initialize(key_root: 0)
      @key_root = key_root % 12
      @previous_upper = nil
    end

    def key_root=(value)
      @key_root = value % 12
    end

    # degree: 1〜7（Nashville Number System の度数）
    # direction: MODIFIERS のキー
    # 戻り値: 低い順に並んだMIDIノートの配列（先頭がベース）
    def chord(degree, direction = :center)
      modifier = MODIFIERS.fetch(direction)
      intervals = chord_intervals(degree, modifier)
      root_pc = (key_root + MAJOR_SCALE[degree - 1]) % 12
      pitch_classes = intervals.map { |interval| (root_pc + interval) % 12 }

      upper = lead_voices(pitch_classes)
      upper = invert_up(upper) if modifier == :invert
      @previous_upper = upper
      [bass_note(root_pc)] + upper
    end

    # 演奏をやめた後、次のコードを中央付近から組み直す。
    def reset_voicing
      @previous_upper = nil
    end

    # 度数の根音から見た構成音の半音数。ダイアトニックの三和音（または四和音）を基本に、修飾で差し替える。
    def chord_intervals(degree, modifier)
      third = diatonic_interval(degree, 2)
      fifth = diatonic_interval(degree, 4)
      seventh = diatonic_interval(degree, 6)

      case modifier
      when :diatonic, :invert then [0, third, fifth]
      when :flip_third then [0, third == 4 ? 3 : 4, fifth]
      when :sus4 then [0, 5, 7]
      when :seventh then [0, third, fifth, seventh]
      when :ninth then [0, third, fifth, seventh, 14]
      when :add9 then [0, third, fifth, 14]
      when :diminished then [0, 3, 6]
      when :augmented then [0, 4, 8]
      else raise ArgumentError, "unknown modifier: #{modifier}"
      end
    end

    private

    # 度数の根音からスケール上で steps 個上の音までの半音数。
    def diatonic_interval(degree, steps)
      root_index = degree - 1
      target_index = root_index + steps
      octave = target_index / 7
      MAJOR_SCALE[target_index % 7] + (12 * octave) - MAJOR_SCALE[root_index]
    end

    def bass_note(root_pc)
      note = BASS_LOW + ((root_pc - BASS_LOW) % 12)
      note > BASS_HIGH ? note - 12 : note
    end

    # 上声部の候補（全転回形×オクターブ）から、前のコードとの移動量が最小のものを選ぶ。
    # 前のコードが無いときは中央の音域に近いものを選ぶ。
    def lead_voices(pitch_classes)
      best = nil
      best_cost = nil
      candidates(pitch_classes).each do |voicing|
        cost = voicing_cost(voicing)
        if best_cost.nil? || cost < best_cost
          best = voicing
          best_cost = cost
        end
      end
      best
    end

    def candidates(pitch_classes)
      result = []
      pitch_classes.length.times do |rotation|
        ordered = pitch_classes.rotate(rotation)
        (UPPER_LOW..UPPER_HIGH).each do |start|
          next unless start % 12 == ordered.first

          voicing = stack_upward(start, ordered)
          result << voicing if voicing.last <= UPPER_HIGH
        end
      end
      result
    end

    # 先頭の音から、各ピッチクラスを直前の音より上で最も近い位置に積む（密集配置）。
    def stack_upward(start, ordered)
      notes = [start]
      ordered.drop(1).each do |pc|
        note = notes.last + 1
        note += 1 until note % 12 == pc
        notes << note
      end
      notes
    end

    def voicing_cost(voicing)
      drift = (average(voicing) - UPPER_CENTER).abs
      return drift if @previous_upper.nil?

      movement = voicing.sum { |note| @previous_upper.map { |prev| (note - prev).abs }.min }
      # 移動量を最優先し、音域が上下に流れていくのを中央への引力で抑える。
      (movement * 4) + drift
    end

    def average(notes)
      notes.sum.to_f / notes.length
    end

    def invert_up(notes)
      raised = notes.drop(1) + [notes.first + 12]
      raised.last > UPPER_HIGH ? notes : raised
    end
  end
end
