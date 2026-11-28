# frozen_string_literal: true

module GamepadChord
  # アナログスティックを9ポジション（中央＋8方向）に量子化する。
  # 中央判定の半径と方向の角度の両方にヒステリシスを持たせ、境界付近で修飾が揺れないようにする。
  class StickQuantizer
    DIRECTIONS = %i[right up_right up up_left left down_left down down_right].freeze
    SECTOR = Math::PI / 4

    # enter_radius: 中央から方向入力に切り替わる半径（0.0〜1.0）
    # exit_radius: 方向入力から中央へ戻る半径。enter_radius より小さくする
    # angle_margin: 現在の方向を保つため、隣の方向へ切り替えるのに余分に必要な角度（ラジアン）
    def initialize(enter_radius: 0.55, exit_radius: 0.4, angle_margin: 0.15)
      @enter_radius = enter_radius
      @exit_radius = exit_radius
      @angle_margin = angle_margin
      @direction = :center
    end

    attr_reader :direction

    # x: 右が正、y: 上が正。どちらも -1.0〜1.0
    def update(x, y)
      radius = Math.sqrt((x * x) + (y * y))
      threshold = @direction == :center ? @enter_radius : @exit_radius
      if radius < threshold
        @direction = :center
        return @direction
      end

      angle = Math.atan2(y, x)
      @direction = nearest_direction(angle) unless within_current(angle)
      @direction
    end

    private

    def nearest_direction(angle)
      index = (angle / SECTOR).round % DIRECTIONS.length
      DIRECTIONS[index]
    end

    def within_current(angle)
      return false if @direction == :center

      center = DIRECTIONS.index(@direction) * SECTOR
      difference = ((angle - center + Math::PI) % (2 * Math::PI)) - Math::PI
      difference.abs <= (SECTOR / 2) + @angle_margin
    end
  end
end
