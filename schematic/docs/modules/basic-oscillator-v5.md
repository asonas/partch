# Basic Oscillator v5

[2026年9月8日時点の設計状況と再開手順](basic-oscillator-v5-design-status-2026-09-08.md)に、設計判断、実装内容、配線後の未解消エラー、発注前の残作業をまとめている。

現行v5はpanel-pcbにRP2350A制御回路を直接表面実装し、interface-pcbのSeed3 DSP回路と接続する。
両基板ともSMTはtopの片面に集約する。MIDI IN／THRUは維持する。
RP2350はPicoRuby/R2P2とGraph IR、Seed3は音声・ポット・MIDIを担当する。
回路設計と初期配置の段階であり、配線・製造データは未完成。

## 基板構成

- `basic-oscillator-v5-panel-pcb.circuit.tsx`：39×110mm、4層の操作・制御基板。中央にRP2350、従来の下部位置(-8,-48)に垂直USB-Cを実装する。直接実装のため操作基板のUSB cutoutは閉じた。
- `basic-oscillator-v5-interface-pcb.circuit.tsx`：Rack電源、Seed3、MIDIカード、操作基板接続。mainのtscircuitで両基板を確認する。
- `basic-oscillator-v5-xiao-control-card-pcb.circuit.tsx`：以前のXIAOカード案を参照用に保持。現行interfaceには接続しない。

## 電源とUART

USB VBUSとRack 5Vを逆流防止ダイオードでOR接続し、制御専用3.3Vを生成する。
USBのみでSeed3には給電しない。
GPIO0 TX→Seed3 D1、GPIO1 RX←Seed3 D2を受信側電源のバッファ経由で接続する。
初期検証は現行ファームウェアに合わせ115,200 baud、8N1とする。
Seed3の更新はモジュール自身のUSBで行う。

## 確定前の項目

USB口を最前面パネルより少し突出させる方針で、暫定目標は0.5〜1mm。
USBは操作基板のtopから直接前面へ向ける。旧interface基板からの高さ計算は適用せず、操作基板topから化粧パネル前面までの距離で選定する。
アナログ入力、AGND/V3V3A、音声出力、LED駆動の詳細は今回のRP2350回路追加の対象外。

部品選定、寸法の根拠、検証結果、製造前の条件は[RP2350直接実装・配置検討](basic-oscillator-v5-rp2350-layout.md)を参照。

## 基板間接続

既存24ピンJ_PANELはMIDI・ポット・音声・LED用に保持する。
電源・UART用に別の6ピンJ_CONTROLを追加する。共通正面座標で中心(0,-43)、ピン間隔2.54mm。
panelはbottomのソケット、interfaceはtopのヘッダーを想定する。現状は貫通穴の電気的フットプリントで、嵌合高さ・極性キー付き部品の選定は未完了。

| ピン | 信号 | 役割 |
| --- | --- | --- |
| 1 | RACK_5V | interface→panelの制御電源 |
| 2 | DGND | デジタルGND |
| 3 | SEED_RX | panelのバッファ出力→Seed3 D1 |
| 4 | SEED_TX | Seed3 D2→panelの受信バッファ |
| 5 | V3V3D | Seed3の3.3V→panel上のSeed3向けUARTバッファと送信線プルアップ |
| 6 | DGND | デジタルGND |

RP2350用3.3VとSeed3の3.3Vは直結しない。J_CONTROLは旧XIAOカードコネクタとは非互換。
J_PANELとJ_CONTROLを同時に嵌合できる部品高さ、許容差、取り付け方法を確認する。
