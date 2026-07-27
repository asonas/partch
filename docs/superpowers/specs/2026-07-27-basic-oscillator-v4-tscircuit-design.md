# Basic Oscillator v4 tscircuit設計

## 目的

Basic Oscillator v4のTHT操作基板とSMDインターフェース基板を、独立したtscircuit回路として実装する。

初回実装では、回路図、PCB配置、Circuit JSON検証、SVGスナップショットまでを作る。
Gerber、BOM、CPLの発注データは、回路図と配置のレビュー後に確定する。

## 設計の前提

この設計は、次の既存文書を入力とする。

- `docs/modules/basic-oscillator-v4.md`
- `docs/modules/basic-oscillator-v4-panel-interface.md`
- `schematic/contracts/basic-oscillator-v4-panel-interface.json`
- `docs/datasheets/Daisy_Seed3_datasheet.pdf`
- `docs/datasheets/Seed3_pinout.csv`

tscircuitの依存関係は、`331cd8b`で更新した構成を基準にする。

- `tscircuit`：`^0.0.2155`
- `@tscircuit/cli`：`^0.1.1750`
- `typescript`：`^5.9.3`

## 実装範囲

初回実装は、次の成果物を含む。

- 8HPのTHT操作基板
- 8HPのSMDインターフェース基板
- 両基板で共有するSeed3ソケットとJ_PANELコネクタ
- 電源、USB、MIDI、ポット入力、音声出力、LEDの回路ブロック
- Circuit JSONを検査する自動テスト
- 回路図とPCBのSVGスナップショット

初回実装は、次の成果物を含まない。

- 発注用Gerber
- 確定BOMとCPL
- 6HP版
- Audio IN
- CV INとCV OUT
- PicoRubyとDaisySPのファームウェア

## 実装方式

二つの基板は、別々のtop-level回路として実装する。
部品定義と回路ブロックは共有するが、一方の基板を理解するために他方の内部実装を読む必要がない構成にする。

top-level回路は次のファイルへ置く。

- `schematic/basic-oscillator-v4-panel-pcb.circuit.tsx`
- `schematic/basic-oscillator-v4-interface-pcb.circuit.tsx`

共有部品と回路ブロックは、`schematic/components/basic-oscillator-v4/`へ置く。
Seed3ソケット、J_PANEL、パネル部品、電源、USB、MIDI、ポットRC、音声出力を個別のコンポーネントへ分ける。

既存のv3回路は部品定義と実績定数の根拠として参照する。
v3のtop-level回路を複製して分割する方式は採らない。
この方式では、Pico 2との二プロセッサー構成や一枚基板の配置条件まで引き継いでしまうためである。

## 基板外形と座標

両基板の外形は、幅39mm、高さ110mmとする。
8HPパネルの公称幅40.64mmに対し、左右合計1.64mmの余白を確保する。

PCB座標は、フロントパネルを正面から見た共通front-viewを使う。
X軸の正方向はパネル右、Y軸の正方向はパネル上とする。

J_PANELは既存の物理契約に従う。
共通front-viewでpin 2をpin 1の右、pin 3をpin 1の下に置く。
THT基板とSMD基板は、同じ論理pin番号同士を嵌合させる。

## THT操作基板

THT操作基板は2層とする。
この基板には、パネルへ固定する機械部品と基板間コネクタだけを載せる。

搭載部品は次のとおりである。

- ALPS RK09D系B10kポテンショメーター4個
- Thonkiconn PJ366ST TRSジャック3個
- 3mmステータスLED1個
- 極性保護付き2列12pinソケット1個
- USB-Cコネクタを通す開口
- 基板間スペーサー穴

抵抗、コンデンサー、ダイオード、IC、電源変換部品はTHT操作基板へ載せない。

### 前面配置

前面配置は、承認済みの機能別バンド配置を使う。

```text
┌─────────────────┐
│     PARTCH V4   │
│   POT1    POT2  │
│   POT3    POT4  │
│ MIDI IN   THRU  │
│    AUDIO OUT    │
│  USB-C   STATUS │
└─────────────────┘
```

初期座標は次の値を使う。

| 部品 | X | Y |
|---|---:|---:|
| POT1 | -9mm | 35mm |
| POT2 | 9mm | 35mm |
| POT3 | -9mm | 15mm |
| POT4 | 9mm | 15mm |
| MIDI IN | -9mm | -12mm |
| MIDI THRU | 9mm | -12mm |
| AUDIO OUT | 0mm | -34mm |
| USB-C開口 | -8mm | -48mm |
| STATUS LED | 10mm | -48mm |
| J_PANEL中心 | 15mm | 0mm |

部品の実フットプリントで干渉が生じた場合は、機能別バンドの順序を維持したまま座標を調整する。
8HPの幅でパネルナット、ジャック胴体、ポット筐体、USBプラグの挿抜空間を確保できない場合に限り、10HPへの拡張を再検討する。

## SMDインターフェース基板

SMDインターフェース基板は4層とする。
SMD部品はTHT操作基板側の面へ集約し、PCBAで実装する。
Seed3ソケット、J_PANEL、Eurorack IDCなどのスルーホール部品は、PCBA後に手はんだする。

層構成は次の役割に分ける。

- L1：SMD部品、USB差動線、短い信号配線
- L2：連続したDGNDプレーン
- L3：電源配線とAGND領域
- L4：低速信号と補助配線

USB D+とD−の直下でGNDプレーンを分断しない。
TPS5430のスイッチノードを小さくし、USB、MIDI、Seed3の音声出力から離す。

Seed3は基板のケース側へ向けてソケット実装する。
前面USB-CはSMD基板へ実装し、THT基板とフロントパネルの開口を通す。

## 電源回路

Eurorack電源は、10pin IDCから`+12V`、`-12V`、`DGND`を受ける。
コネクタには逆挿しを防ぐキーと`-12V`表示を設ける。

デジタル電源は、v3で使用したTPS5430回路を基準にする。

```text
+12V
  │
逆接保護
  │
TPS5430 buck
  │ 4.99V
出力フィルター
  │
RACK_5V
```

TPS5430の基準定数は次のとおりである。

- BOOTコンデンサー：10nF
- インダクター：22µH
- フリーホイールダイオード：SMA Schottky
- フィードバック上側：30.9kΩ
- フィードバック下側：10kΩ
- フィードフォワード：100pF
- 入力コンデンサー：10µF
- 出力コンデンサー：22µFを2個

USB VBUSは、10µFの入力コンデンサーとTPS22918DBVRロードスイッチを介して`USB_5V`を作る。
ロードスイッチは突入電流を制限し、USBコネクタ側の異常をSeed3 VINから分離する。
TPS22918DBVRのONはVBUSへ接続し、CTには10nF、出力には10µFを置く。

`RACK_5V`と`USB_5V`は、二つのB5819WでORingして`SEED_VIN`へ接続する。
ラック電源とUSBを同時に接続しても、一方の入力へ電流が逆流しない構成にする。

Seed3のVIN動作範囲は3.8Vから16Vである。
Schottkyダイオード後の電圧が3.8Vを下回らないことを、最大負荷時の電圧降下計算と実機試験で確認する。

`+12V`と`-12V`は、音声出力オペアンプ用にも保護後の電源を作る。
各レールへバルクコンデンサーと100nFデカップリングを置く。

## GND

Seed3のAGNDとDGNDは、SMD基板上で接続する。
公式データシートが要求する外部接続を満たすため、Seed3 pin 20とpin 40の近傍に0Ωネットタイを置く。

THT基板ではAGNDとDGNDを短絡しない。
ポットと音声出力のリターンはAGND、MIDI THRUとLEDのリターンはDGNDへ接続する。
MIDI INのTipとRingは、絶縁前にAGNDまたはDGNDへ接続しない。

## USB回路

USB-Cコネクタは、v3で使用した`TYPE_C_16PLC_H10_0`を基準にする。
実装前に、部品の挿抜方向とTHT基板の開口方向を3D表示で確認する。

USB回路は次の部品を持つ。

- CC1とCC2の5.1kΩプルダウン
- USBLC6-2SC6のESD保護
- D+とD−の直列調整抵抗
- VBUS入力コンデンサー
- VBUSロードスイッチ
- シールド接続を選択する0Ωリンクと1nFコンデンサーの並列フットプリント

D−はSeed3 D29へ接続する。
D+はSeed3 D30へ接続する。
USB信号、VBUS、CC、シールドはJ_PANELを通さない。

D+とD−の直列抵抗は、0Ω実装と22Ω実装を比較できる0603フットプリントにする。
初回の回路図では0Ωを実装値とし、波形確認後に22Ωへ変更できるようにする。
シールドは1nF、1kV以上のコンデンサーを初期実装とし、0ΩリンクはDNPにする。

## MIDI回路

MIDI INはTRS Type Aとする。
既存v3のH11L1S回路を基準にする。

```text
MIDI IN Tip/Ring
  │
220Ω、逆電圧保護ダイオード
  │
H11L1S LED input
  ║ galvanic isolation
H11L1S logic output
  ├─ Seed3 UART RX
  └─ 74HC04 hardware THRU
```

H11L1Sのlogic-side出力には470Ωプルアップと100nFデカップリングを置く。
出力はSeed3のUART RXと74HC04の1段目へfan-outする。

MIDI THRUは74HC04を2段通して入力極性を維持する。
THRU TipとRingには220Ωの電流制限抵抗を置く。
未使用の74HC04入力はDGNDへ固定し、入力を浮かせない。

MIDI THRUはSeed3 UART TXとfirmwareを経由しない。
電源投入済みでSeed3未起動またはfirmware停止中でもTHRUが動作することを受入条件にする。

## ポット入力

各ポットのCW端子を`V3V3A`、CCW端子を`AGND`へ接続する。
各ワイパーは、100Ωの直列抵抗と100nFの対AGNDコンデンサーを介してSeed3 A0からA3へ接続する。

ポット本体はTHT操作基板に置く。
100Ω抵抗と100nFコンデンサーはSMDインターフェース基板へ置く。

## 音声出力

Seed3の音声出力は基板内でAC結合されている。
v3で追加した10µFの直列AC結合は、v4では重複させない。

v4は、Seed3公式データシートのStereo Eurorack Level Audio Outputを基準にする。
LとRの各チャンネルを、TL072系デュアルオペアンプと`+12V`、`-12V`で駆動する。

各出力は、次の要素を持つ。

- 10kΩの入力抵抗
- 100kΩの帰還抵抗
- 帰還抵抗と並列の33pF
- 100Ωの出力抵抗
- AGNDへの100kΩ出力ブリード
- AUDIO LとAUDIO Rのテストポイント

オペアンプの電源pinへ100nFデカップリングを置く。
出力はJ_PANELを通り、THT基板のTRS TipとRingへ接続する。
SleeveはAGNDへ接続する。

## ステータスLED

Seed3のGPIOからSMD基板上の電流制限抵抗を介してJ_PANELの`STATUS_LED`を駆動する。
THT基板には3mm LEDだけを置く。

GPIOにはプルダウン抵抗を置き、起動中と未初期化時の微点灯を抑える。
プルダウン抵抗は100kΩ、電流制限抵抗は680Ωとする。
この値は3.3V、緑色LEDの順方向電圧約2V、目標電流約2mAを基準にする。

## テストポイント

SMD基板には、次のテストポイントを設ける。

- DGND
- AGND
- RACK_5V
- USB_5V
- SEED_VIN
- V3V3A
- MIDI_RX
- AUDIO_L
- AUDIO_R
- USB D+
- USB D−

## 自動検証

実装はRed、Green、Refactorを一回路ブロックずつ繰り返す。
一度に複数の失敗テストを追加しない。

Circuit JSONのテストは、次の不変条件を検査する。

- 両基板の外形が39mm×110mmである
- J_PANELの24pinがJSON契約と一致する
- THT基板の部品種別と数量が仕様どおりである
- THT基板にSMD回路部品が存在しない
- SMD部品が指定面へ配置される
- Seed3のA0からA3、D29、D30、Audio L、Audio R、VIN、AGND、DGNDが正しいネットへ接続される
- USB VBUSとRACK_5Vの間にダイオードを介さない直結経路がない
- MIDI INの絶縁前ネットがAGNDまたはDGNDへ接続されない
- hardware THRUがSeed3 UART TXへ接続されない
- AGNDとDGNDの接続点が一つだけである
- 未解決port、短絡、基板外部品、重複配置のエラーがない

各top-level回路について、回路図とPCBのSVGスナップショットを生成する。
スナップショット差分は、依存更新による差分と回路変更による差分を別コミットに分ける。

## 手動検証

自動検証後に、次の項目を目視で確認する。

- 前面部品が機能別バンドの順序を維持している
- パネルナットと部品本体が重ならない
- USB-Cの挿抜方向と開口が一致する
- J_PANELのpin 1と鏡像規則が両基板で一致する
- Seed3を挿した状態でIDCとスペーサーへアクセスできる
- USB差動線の下に連続したGNDプレーンがある
- TPS5430のスイッチノードが音声回路から離れている
- 三層のパネル裏奥行きが40mm以内に収まる見込みがある

## 受入条件

初回実装は、次の条件を満たした時点で完了とする。

- TypeScript型検査が成功する
- tscircuitが両回路を最後までレンダリングする
- 新しいCircuit JSONテストがすべて成功する
- 既存のv4インターフェース契約テストが成功する
- 回路図とPCBのSVGスナップショットが生成される
- 未解決port、短絡、基板外部品に関するエラーがない
- THT基板とSMD基板の責務分離が維持される
- Gerber生成前に確認すべき部品実寸と回路定数が、検証項目として文書に残る

## Gerber前に確定する事項

初回実装のレビュー後に、次の事項を実測またはデータシートで確定する。

- USB-Cコネクタのパネル突出量
- RK09DとPJ366STのパネル面からの高さ
- J_PANELとSeed3ソケットの嵌合高さ
- 三層スタックの総奥行き
- TPS5430の熱と最大負荷時電圧
- USB給電時のSchottkyダイオード後電圧
- 音声出力ゲイン、DCオフセット、クリッピングレベル
- MIDI IN電流とhardware THRU出力電流
- AGNDとDGNDのノイズ
