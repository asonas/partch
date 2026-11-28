# frozen_string_literal: true

# HIDレポートの対応表の雛形。値は仮のもので、実機の bin/hid-dump の結果で書き換える。
# 8BitDo Pro 3 は接続モードでレポート形式が変わるため、モードごとにファイルを分ける。
{
  name: "example",
  vendor_id: 0x2dc8,
  product_id: 0x0000,
  report_id: nil, # レポートの先頭バイトがIDなら、その値（例: 0x01）

  # 度数 => [バイト位置, ビットマスク]（デジタルボタン）
  #       または [バイト位置, :axis, しきい値]（アナログのトリガー。しきい値以上で押下）
  degrees: {
    1 => [0, 0x01],
    2 => [0, 0x02],
    3 => [0, 0x04],
    4 => [0, 0x08],
    5 => [0, 0x10],
    6 => [0, 0x20],
    7 => [7, :axis, 0x80]
  },

  # 左スティック。8bit軸ならバイト位置、16bit軸なら [バイト位置, 16]
  left_stick: {
    x: 3,
    y: 4,
    y_down_positive: true # 下に倒すと値が増える（HIDの一般的な向き）
  }
}
