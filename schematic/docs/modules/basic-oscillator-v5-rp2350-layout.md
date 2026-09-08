# Basic Oscillator v5 RP2350直接実装・配置検討

2026-09-08。A案の機械配置検討。電気回路・配線・製造データは未作成。

![配置案とUSB断面](basic-oscillator-v5-rp2350-layout.svg)

## 構成

39×110mmのv5インターフェース基板へRP2350Aと前面向きの垂直USB-Cを載せる。
XIAO制御カードとJ_XIAO_CARDを取り除き、Seed3、MIDIカード、操作基板の接続位置を維持する案である。
USB-Cはインターフェース基板のtop、RP2350と主要周辺部品はbottomに置く。
図は操作基板から透かした共通正面座標で、bottomの製造ビューのような左右反転はしていない。

RP2350はRuby／USB／Graph IRを担当し、ポット・MIDI・音声はSeed3に残す。
UARTはGPIO0 TX→Seed3 D1、GPIO1 RX←Seed3 D2、3.3Vロジックとする。
初期検証は現行ファームウェアの115,200 baud、8N1を使う（旧v5基板文書の1Mbpsとは異なる）。

## 平面配置の候補

単位mm、原点は基板中心、+Yは上。周辺回路の矩形は配置予算であり、部品実装済みの証明ではない。

| 対象 | 中心X,Y | 幅×高さ | 面・寸法の扱い |
| --- | --- | --- | --- |
| USB-C | -8,-48 | 約10.03×4.69 | top。既存importのcourtyard外接寸法、図では中心を丸めている |
| 操作基板USB開口 | -8,-48 | 11×5 | 既存cutout |
| RP2350＋コア電源・デカップリング | -5,-34 | 14×14 | bottom。仮の確保領域、7×7のMCU本体を内包 |
| QSPIフラッシュ | 9,-34 | 9×7 | bottom。パッケージと配線余地の仮予算 |
| 水晶・負荷部品 | -15,-34 | 5×6 | bottom。仮予算 |
| 5V電源選択＋3.3Vレギュレータ | 10,-44 | 12×9 | bottom。部品未選定 |
| ESD＋CC抵抗 | -8,-42.5 | 10×4 | top。USB直近の仮予算 |
| BOOTSEL／RESET | 0,-49 | 7×5 | bottom。操作・配線余地は未確定 |

既存Seed3の18×51mmシルク外形はY=-17.5まで、MIDIソケットのcourtyardはY=-21.3まで。
RP2350確保領域の上端Y=-27との間にはそれぞれ9.5mm、5.7mmの平面余裕がある。
これはシルク／ソケットとの距離であり、Seed3実物の最大外形、MIDIカード上の部品、着脱工具とのクリアランスではない。
MIDIカードは背面へ立つ36×18mmの基板で、図ではソケットとカード幅方向の投影を区別する。
カード幅は基板幅39mmに近いため、挿す向き・横への張り出しは既存設計側も含めて3D確認を要する。

USB開口とcourtyardの差は片側X約0.48mm、Y約0.15mmしかない。
courtyardは筐体の挿入寸法ではないため、この差を嵌合クリアランスと解釈してはならない。
メーカー寸法図で金属シェル、固定脚、樹脂、許容差を確認して開口を決める。

## 高さ方向の成立条件

図のgはインターフェース基板topから操作基板裏面までの自由間隔である。
既存仕様の「嵌合高さ8〜11mm」がこのgに一致するかは、採用コネクタの図面で確認する必要がある。
操作基板厚t=1.6mm、USB高さH=10mmは検討用の仮定。Hは型番H10.0に基づく公称候補で、メーカー寸法図の実装面基準高さは未確認。

USB口の操作基板表面からの突出量は `H - g - t`。

| 自由間隔g | 突出量（H=10、t=1.6） | 解釈 |
| --- | --- | --- |
| 8mm | +0.4mm | 操作基板表面よりわずかに出る候補 |
| 11mm | -2.6mm | 操作基板表面から奥まる |

別の化粧パネルがある場合、操作基板表面から化粧パネル表面までの距離dをさらに差し引く。
例えばd=2mmならg=8でも1.6mm奥まる。プラグ外装が先に当たらないかの確認が必要。
このため現段階では8mm側を第一候補とするが、コネクタ／スペーサーの型番は確定しない。
奥まりが許容できなければ、実装高さの高い垂直USB-Cを選び直すか、開口・スタックを変更する。
パネル裏奥行き40mm以下の条件も、Seed3・MIDIカードを含む最大実装高で別途確認する。

## 回路へ進む際の条件

- 電源はUSB 5VとRack 5Vの逆流防止・選択後に制御専用3.3Vを生成する。USBのみではSeed3を給電しない。
- USBのみ／Rackのみで片側MCUが無給電になるため、UART経由の回り込みも選定部品とデータシートで確認する。
- RP2350のコア電源・水晶・デカップリングは公式Minimal Boardの部品と近接配置を基準とする。14×14mmに収まらなければ領域を広げる。
- USB D+/D−はMCU近傍に27Ωを置き、連続GND面上で短く配線する。v3の直結／v4の0Ωは転用しない。
- BOOTSEL、RESET、SWDIO／SWCLK／GND／3.3V参照パッドを確保する。SWDパッド位置は部品配置時に決める。
- フラッシュ容量・品種を選んでからR2P2のボード定義と保存領域を設定する。XIAO用バイナリの無変更利用は前提にしない。

## 確認結果と次の検証

候補矩形は基板外形内にあり、同面の新規確保領域同士は重ならない。
図は配線、全既存部品のcourtyard、貫通脚、工具、プラグの干渉を検証していない。
現時点の結論は「下部に配置を検討できる空間があり、USB高さは8mm側のスタックを優先して実寸確認する」である。

次はUSB-Cのメーカー寸法図、操作基板と化粧パネルの関係、嵌合高さを決め、実物コネクタと仮パネルで挿抜確認する。
その後、公式電源レイアウトを含む実フットプリント配置、電気回路、配線・DRCへ進む。

## 根拠

- [v5 interface](../../basic-oscillator-v5-interface-pcb.circuit.tsx)：外形、Seed3、MIDI、カード接続位置。
- [v5 panel](../../basic-oscillator-v5-panel-pcb.circuit.tsx)：USB開口と取付穴。
- [USB-C import](../../imports/TYPE_C_16PLC_H10_0.tsx)：courtyard、貫通パッド、部品番号。
- [Seed3 socket](../../components/basic-oscillator-v4/daisy-seed3-socket.tsx)、[MIDI contract](../../contracts/basic-oscillator-v4-midi-card.json)：描画の既存部品外形。
- [パネル接続仕様](../../../docs/modules/basic-oscillator-v4-panel-interface.md)：8〜11mm嵌合高さ、40mm奥行き。
- [v5.1 firmware](../../../docs/modules/basic-oscillator-v5-1-firmware.md)：UART実機確認速度。
- [JLCPCB C3151747](https://jlcpcb.com/partdetail/SHOUHAN-TYPE_C_16PLC_H100/C3151747)：垂直USB-C候補。寸法PDFは取得できず、高さの基準面・公差は未確認。
- [Raspberry Pi Hardware design with RP2350](https://pip-assets.raspberrypi.com/categories/1214-rp2350/documents/RP-008280-DS-1-hardware-design-with-rp2350.pdf?disposition=inline)：電源・USBの設計基準。
