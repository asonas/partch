# frozen_string_literal: true

module GamepadChord
  # HIDレポートのバイト列から、押されている度数とスティック位置を取り出す。
  # どのバイトのどのビットが何のボタンかは、bin/hid-dump で調べた結果を mappings/*.rb に書く。
  class ReportMapping
    attr_reader :name, :vendor_id, :product_id

    # definition の例は mappings/example.rb を参照。
    def initialize(definition)
      @name = definition.fetch(:name)
      @vendor_id = definition.fetch(:vendor_id)
      @product_id = definition.fetch(:product_id)
      @report_id = definition[:report_id]
      @degrees = definition.fetch(:degrees)
      @stick = definition.fetch(:left_stick)
    end

    def self.load(path)
      new(eval(File.read(path), TOPLEVEL_BINDING, path)) # rubocop:disable Security/Eval
    end

    # 対象外のレポート（report_id 違い）なら nil。
    def decode(report)
      return nil if @report_id && report[0] != @report_id

      degrees = @degrees.select { |_degree, spec| pressed?(report, spec) }.keys
      [degrees, stick_position(report)]
    end

    private

    # [バイト位置, ビットマスク] はデジタルボタン。
    # [バイト位置, :axis, しきい値] はアナログのトリガーで、しきい値以上を押下とみなす。
    def pressed?(report, spec)
      index, kind, threshold = spec
      return report[index].to_i >= threshold if kind == :axis

      report[index].to_i & kind != 0
    end

    # 戻り値は右と上を正とした -1.0〜1.0 の [x, y]。
    def stick_position(report)
      x = axis(report, @stick.fetch(:x))
      y = axis(report, @stick.fetch(:y))
      y = -y if @stick.fetch(:y_down_positive, true)
      [x, y]
    end

    def axis(report, spec)
      index, bits = spec.is_a?(Array) ? spec : [spec, 8]
      if bits == 16
        raw = report[index].to_i | (report[index + 1].to_i << 8)
        max = 65_535
      else
        raw = report[index].to_i
        max = 255
      end
      ((raw.to_f / max) * 2.0) - 1.0
    end
  end
end
