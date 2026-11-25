# Basic Oscillator v5 RP2350片面実装・配置検討

2026-09-08。MIDI IN／THRUを維持し、RP2350をpanel-pcbへ移した電気回路と初期配置。配線・製造データは未完成。

## 現行構成

- panel-pcb：39×110mm、4層。RP2350と全SMT部品をtopへ集約。ポット・ジャックと同じ側から実装する。2層から4層への変更は、RP2350・USBの配線と連続GND面を確保するための設計案。
- interface-pcb：39×110mm、4層。Rack電源、Seed3、MIDIカード接続を保持し、SMTはtopのみ。
- 基板間：既存24ピンJ_PANELを保持し、別の6ピンJ_CONTROLで電源・UARTを接続する。[ピン表](basic-oscillator-v5.md#基板間接続)
- [MIDIを維持する判断](basic-oscillator-v5-input-options.md)：MIDIキーボードで使い始められることを優先する。

JLCPCBの片面PCBAを前提に配置するが、採用品の対応状況、部品代、2基板のセットアップ費を含む見積もりは未取得。
THTジャック・ポット・コネクタの実装方法はSMT片面化とは別に決める。[JLCPCB実装条件](https://jlcpcb.com/capabilities/pcb-assembly-capabilities)

## panelの配置

単位mm、原点は基板中心。共通正面座標で+Yが上。

| 対象 | 中心X,Y | 備考 |
| --- | --- | --- |
| RP2350A | -5,7 | 下段ポットとMIDIジャックの間 |
| 16MB QSPIフラッシュ | 7,7 | MCU右側 |
| 12MHz水晶 | -14,7 | MCU左側 |
| コア電源インダクタ | -3,0 | MCU下側、配線時に電源ループを確認 |
| 垂直USB-C | -8,-48 | 口の位置を従来どおり維持。panelへ直接実装するためcutoutは不要 |
| USB ESD | -15,-42 | USB近傍 |
| 3.3V LDO | -15,-22 | ジャック左側 |
| UARTバッファ | -3,-22 / 3,-22 | MIDIと音声ジャックの間 |
| 電源ORダイオード | -15,-1 / -15,-4 | 中央左側 |
| J_CONTROL | 0,-43 | panel裏面、interface表面で嵌合 |
| BOOT / RUN | 0,22 / 3,-51 | BOOTは下段ポット間、RUNは下部。化粧パネル装着時のアクセスは未確定 |

主要部品は中央に収めたが、周辺部品のすべてを中央の空き領域へ詰める配置にはしなかった。
電源とUART、スイッチを下部にも分散し、SMT片面化を優先した。
既存ポット・MIDI・音声・LED・取付穴の位置は維持する。

## USBの高さ

USB口を最前面の化粧パネルから少し突出させる。突出量0.5〜1mmは暫定目標。
今回のUSBはpanel-pcb自体へ載るため、旧interface配置で使った基板間隔gの差し引きは不要。
panelの実装面から化粧パネル前面までの距離をdとすると、突出量は`p = H - d`。
SHOU HAN図面のH=10.00±0.25mmを使い、名目p=0.75mmならd=9.25mmが出発点になる。
これは寸法計算であり、ポット・ジャックの取付高さ、着座状態、パネル厚・公差を含む適合は未確認。
USB口と化粧パネル開口の平面位置は従来の(-8,-48)を維持する。化粧パネル製造データは今回作成していない。
[USBメーカー寸法図](https://datasheet.lcsc.com/datasheet/pdf/db97efaf5a2fadc39da99ed34a93d8f2.pdf?productCode=C3151747)

## 電気回路

RP2350A、W25Q128JVSIQ、ABM8-272-T3、3.3µHコア電源、BOOT／RUNとSWDパッドを保持する。
USBには独立したCC抵抗5.1kΩ、USBLC6-2SC6、MCU側27Ωを置く。
USB VBUSとRack 5VをB5819WでOR接続し、TLV75533PDBVRでRP2350専用3.3Vを生成する。
GPIO2のVBUS検出と16MBフラッシュのボード定義はファームウェア側の作業として残る。

UARTバッファ2個はpanel上に置く。Seed3向けバッファはJ_CONTROL pin5経由のSeed3 V3V3Dで給電し、RP2350向けバッファはRP_3V3で給電する。
SN74LVC1G125のIoffはVCC=0時の分離に使用する。OEはGND固定であり、電源遷移途中の状態は実機検証が必要。
初期UARTは115,200 baud、8N1。ファームウェアとアナログ入出力回路の詳細は今回変更していない。
[TIバッファ資料](https://www.ti.com/lit/ds/symlink/sn74lvc1g125.pdf)、[TI LDO資料](https://www.ti.com/lit/ds/symlink/tlv755p.pdf)、[RP2350設計ガイド](https://pip-assets.raspberrypi.com/categories/1214-rp2350/documents/RP-008280-DS-2-hardware-design-with-rp2350.pdf)

## 検証と製造前の条件

v5接続テスト10件成功。両基板のSMTがtopのみであること、USB口の従来位置の維持と操作基板cutoutの削除、J_CONTROLの6ピンのネットと物理位置の対応、MIDI経路を確認した。
回路生成上の配置・接続エラーは解消した。両基板とも`routingDisabled`であり、配線後DRCの完了を意味しない。
全体TypeScript検査には既存archive等の型エラーがある。変更ファイルの型エラーは検出されていない。

製造前にはコネクタの部品選定・嵌合、THT部品の本体と工具の干渉、USBの挿抜、40mm奥行きを実物寸法で確認する。
QFN露出パッド、コア電源ループ、デカップリング、水晶、USB差動配線を配置と合わせて仕上げ、電源とUARTの実機検証を行う。
全SMTのJLC部品番号、BOM／CPL、THT後付け工程、総額見積もりの確定は未完了。

## オートルーティング検証（2026-09-08）

表示用の`routingDisabled`を変更せず、検証スクリプトでboardの設定をfalseに上書きして実配線を生成した。

```sh
mise exec -- bun scripts/check-v5-routing.ts panel
mise exec -- bun scripts/check-v5-routing.ts interface
```

| 基板 | 生成したPCB trace数 | エラー |
| --- | --- | --- |
| interface | 54 | 0 |
| panel | 168 | ビアクリアランス1件 |

panelは`pcb_via_38`と`pcb_via_54`の間隔で`pcb_via_clearance_error`を検出した。
中心はX=-4.989、Y=1.508mm、要求クリアランス0.1mmに対し実際は-0.186mmで、ビアが重なる結果になっている。
この配線結果は未修正で、panelの配線後検証は不合格。配線前の配置・接続テスト成功とは区別する。

生成結果は`dist/v5-routing-panel/`と`dist/v5-routing-interface/`の`circuit.json`、`errors.json`へ保存する。
スクリプトは配線が0本、エラーあり、または180秒以内に完了しない場合に失敗終了する。
今回の検証は現在定義されたネットとtscircuitの検査範囲を対象とする。回路の機能網羅性、USB差動インピーダンス、電源ループの品質、製造業者のDRCを保証しない。

## 初期案の記録

[旧interface直接実装の配置予算図](basic-oscillator-v5-rp2350-layout.svg)は初期検討の記録として保持する。現行の部品位置・USB断面を表す図ではない。
