# Basic Oscillator v4のRP2350移行互換性

## 判定

現行のBasic Oscillator v4へXIAO RP2350をそのまま挿すことはできない。
現行回路が実装するのはXIAO用14ピンソケットではなく、Daisy Seed互換の40ピン`J_SEED3`ソケットだからである（[インターフェース基板](../../schematic/basic-oscillator-v4-interface-pcb.circuit.tsx)、[Seed3ソケット定義](../../schematic/components/basic-oscillator-v4/daisy-seed3-socket.tsx)）。

XIAO RP2040用に作った別のキャリアへXIAO RP2350を載せ替える場合も、完全なピン互換ではない。
両者は21mm×17.8mmのXIAO外形と側面の14ピン配置を共有し、D0からD2、D4からD10、5V、3V3、GNDの位置も対応するが、D3はXIAO RP2040のGPIO29/ADC3からXIAO RP2350のGPIO5/SPI0 CSnへ変わる（[XIAO RP2040の仕様とピン表](https://wiki.seeedstudio.com/XIAO-RP2040/)、[XIAO RP2350の仕様とピン表](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。
この差により、4個のポットをD0からD3で読む構成はXIAO RP2350へ移せない。

したがって、v4でRP2350を使う選択肢は「XIAO RP2350への単純置換」ではなく、Seed互換40ピンからXIAO RP2350へ変換する新しいアダプターモジュールの設計になる。
そのアダプターには、少なくとも4番目のADC、ステレオオーディオコーデックまたはDAC、前面USB用のD+およびD−接続、Seed3の電源およびGND領域との変換が必要である。

## 現行v4が実装しているモジュール境界

v4の設計文書は、THT操作基板、SMDインターフェース基板、Seed3を三層に積む構成を定義している（[Basic Oscillator v4設計](basic-oscillator-v4.md)）。
RP2040やRP2350を載せたXIAOをv4基板へ直接挿す構成は定義していない。

SMDインターフェース基板の実装が現在`J_SEED3`へ接続している信号は次のとおりである（[インターフェース基板](../../schematic/basic-oscillator-v4-interface-pcb.circuit.tsx)）。

| Seed3ソケット | 現在の接続 | 用途 |
|---|---|---|
| pin 15、`D14`/`USART1_RX` | `MIDI_RX` | MIDIカードからのUART受信 |
| pin 36、`D29` | USB D− | 前面USB-Cのデータ |
| pin 37、`D30` | USB D+ | 前面USB-Cのデータ |
| pin 38、`V3V3D` | MIDIカードの3.3V | デジタル電源 |
| pin 39、`VIN` | `SEED_VIN` | ラック5VとUSB 5VのORing後 |
| pin 40、`DGND` | `DGND` | デジタルGND |

一方、設計契約は今後つなぐ信号としてA0からA3、3V3A、AGND、AUDIO OUT L/R、ステータスLED用GPIOも要求している（[v4設計](basic-oscillator-v4.md)、[J_PANEL契約](basic-oscillator-v4-panel-interface.md)）。
現行トップレベルにはポット入力、音声出力、ステータスLEDから`J_SEED3`までの配線がまだ存在しないため、「現行コードで接続済みの信号」と「v4完成時に必要な信号」を分けて評価する必要がある。

## XIAO RP2040とXIAO RP2350の側面ピン

次の表は、両ボードの共通14ピンに現れる11本のI/Oを比較したものである。
GPIO番号と代表用途はSeeed Studioの公式ピン表を基準にし、周辺機能の多重化はRaspberry Piの公式データシートで確認した（[XIAO RP2040](https://wiki.seeedstudio.com/XIAO-RP2040/)、[XIAO RP2350](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)、[RP2040 datasheet](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf)、[RP2350 datasheet](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。

| XIAOピン | XIAO RP2040 | XIAO RP2350 | 互換性 |
|---|---|---|---|
| D0 | GPIO26、ADC0、PWM5A | GPIO26、ADC0、PWM5A | 同じGPIOとADC |
| D1 | GPIO27、ADC1、PWM5B | GPIO27、ADC1、PWM5B | 同じGPIOとADC |
| D2 | GPIO28、ADC2、PWM6A | GPIO28、ADC2、PWM6A | 同じGPIOとADC |
| D3 | GPIO29、ADC3、PWM6B | GPIO5、SPI0 CSn、PWM2B | 非互換。GPIO番号と機能が変わり、ADCを失う |
| D4 | GPIO6、I2C1 SDA、PWM3A | GPIO6、I2C1 SDA、PWM3A | MCUの多重化は同じ |
| D5 | GPIO7、I2C1 SCL、PWM3B | GPIO7、I2C1 SCL、PWM3B | MCUの多重化は同じ |
| D6 | GPIO0、UART0 TX、PWM0A | GPIO0、UART0 TX、PWM0A | 同じ |
| D7 | GPIO1、UART0 RX、PWM0B | GPIO1、UART0 RX、PWM0B | 同じ |
| D8 | GPIO2、SPI0 SCK、PWM1A | GPIO2、SPI0 SCK、PWM1A | 同じ |
| D9 | GPIO4、SPI0 RX、PWM2A | GPIO4、SPI0 RX、PWM2A | 同じ |
| D10 | GPIO3、SPI0 TX、PWM1B | GPIO3、SPI0 TX、PWM1B | 同じ |

Seeed StudioのXIAO RP2040ピン表はD4/D5を`SDA0`/`SCL0`と表記し、XIAO RP2350ピン表は`SDA1`/`SCL1`と表記している。
しかし両MCUの公式多重化表ではGPIO6/GPIO7はI2C1 SDA/SCLである（[RP2040 GPIO functions](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf)、[RP2350 GPIO functions](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。
物理配線は一致するが、Arduinoなどのボード定義が提供する`Wire`や周辺機能名を固定値として扱わず、RP2350向けボード定義で実際のインスタンスを確認する必要がある。

XIAO RP2350は背面にD11からD18を追加し、UART1、I2C0、SPI1を外へ出している（[XIAO RP2350 pin map](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。
これらは共通14ピンの置換互換性には含まれず、利用するにはアダプター側へ追加ランドが必要になる。

## v4の機能ごとの適合性

| v4の要求 | XIAO RP2040 | XIAO RP2350 | 判定 |
|---|---|---|---|
| ポット4系統のADC | D0からD3で4入力 | 共通14ピンではD0からD2の3入力 | 4番目のADCが不足 |
| MIDI RX | D7のUART0 RXを使用可能 | D7のUART0 RX、または背面D11のUART1 RXを使用可能 | アダプター配線とファームウェア変更で対応可能 |
| ステータスLED GPIO | 空きGPIOを使用可能 | 空きGPIOを使用可能 | 対応可能 |
| I2C | D4/D5 | D4/D5。背面D13/D14も利用可能 | 対応可能だがボード定義を確認する |
| SPI | D8からD10。CSは任意GPIO | D8からD10とD3でSPI0。背面にSPI1 | 対応可能だがD3をADCと兼用できない |
| PWM | 共通11 I/OがPWM対応 | 公開19 I/OがPWM対応 | 共通ピンで対応可能。ただしD3のPWMスライスは変わる |
| 前面USB D+/D− | 標準XIAOの共通14ピンには出ない | 共通14ピンにも追加I/O一覧にも出ない | v4の前面USBへ直接接続できない |
| ステレオ音声出力 | オンボードコーデックなし | オンボードコーデックなし | 外付けコーデックまたはDACが必要 |
| 5V入力 | 5V/VBUSピン | 5V/VBUSピン | 公称5Vは対応。USB同時接続時の逆流を別途確認する |
| 3.3VとGND | 3V3とGND各1系統 | 3V3とGND各1系統 | Seed3の3V3A/3V3D、AGND/DGND分離をそのまま再現できない |

XIAO RP2040とXIAO RP2350は、どちらもUSB Type-Cコネクター、RESETボタン、BOOTボタンを基板上に持つ（[XIAO RP2040 specification](https://wiki.seeedstudio.com/XIAO-RP2040/)、[XIAO RP2350 specification](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。
どちらもRUN、SWDIO、SWCLKを使うリセットおよびSWDデバッグ経路を持ち、各MCUのSWDは両コアへのデバッグとコード書き込みに使える（[XIAO RP2040 schematic](https://files.seeedstudio.com/wiki/XIAO-RP2040/res/Seeed-Studio-XIAO-RP2040-v1.3.pdf)、[XIAO RP2350 schematic](https://files.seeedstudio.com/wiki/XIAO-RP2350/res/Seeed-Studio-XIAO-RP2350-v1.0.pdf)、[RP2040 pin descriptions](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf)、[RP2350 pin descriptions](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。
ただし、RESET、BOOT、SWDは共通14ピンの通常I/Oではない。
Seed互換アダプターを三層スタックの奥に置く場合は、ボタン操作とSWDパッドへ到達できる機構か、前面USBから確実に復旧できる別経路が必要になる。

オンボードLEDのGPIO割り当ても互換ではない。
標準XIAO RP2040はGPIO17、GPIO16、GPIO25でRGBの各色をactive-low駆動するのに対し、XIAO RP2350はGPIO25のユーザーLED、GPIO22のNeoPixelデータ、GPIO23のNeoPixel電源制御を使う（[XIAO RP2040 pin map](https://wiki.seeedstudio.com/XIAO-RP2040/)、[XIAO RP2350 pin map](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。
v4の外付けステータスLEDは空きGPIOへ割り当てられるが、オンボードLED定数を流用するファームウェアは分離する必要がある。

RP2350はOTP設定によるSecure Bootとデバッグポートの制限も追加している（[RP2350 secure boot and debug](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。
通常の開発時はデバッグを開いた状態にできるが、Secure Bootや`DEBUG_DISABLE`を製品運用で設定する場合は、SWD復旧手順とは別の不可逆な製造設定として管理する必要がある。

## 5V許容の違い

XIAO RP2040の一般I/Oは3.3V動作であり、Seeed Studioは3.3Vを超える入力がチップを損傷し得ると明記している（[XIAO RP2040 hardware overview](https://wiki.seeedstudio.com/XIAO-RP2040/)）。
RP2040データシートの絶対最大定格も、I/O入力を`IOVDD + 0.5V`までとしている（[RP2040 electrical specifications](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf)）。

RP2350では、GPIO0からGPIO25がFault Tolerant I/Oであり、IOVDDが3.3Vで給電されている条件では5.5Vまで許容する（[RP2350 pin definitions and absolute maximum ratings](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。
ただし、ADCを兼ねるGPIO26からGPIO29はStandard Digital/Analogue I/Oであり、この5.5V許容の対象ではない。
XIAO RP2350のD0からD2はGPIO26からGPIO28なので、ポット入力を含むアナログ入力は従来どおり0VからADC_AVDDの範囲へ収める必要がある（[RP2350 ADC characteristics](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。

「XIAO RP2350は5Vトレラント」という一括した扱いはできない。
共通14ピンではD3からD10が給電中にFault Tolerant条件を満たす一方、D0からD2は満たさず、未給電時のFault Tolerant入力も最大3.63Vである（[RP2350 absolute maximum ratings](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。

5V/VBUS電源ピンは両ボードで電源入出力として定義され、XIAO RP2040は5V入力から3.3Vを生成できる（[XIAO RP2040 power notes](https://wiki.seeedstudio.com/XIAO-RP2040/)、[XIAO RP2350 pin map](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。
標準XIAO RP2040はVBUSから3.3Vを生成し、バッテリー充電PMICを持たない（[XIAO RP2040 specification and schematic](https://wiki.seeedstudio.com/XIAO-RP2040/)、[XIAO RP2040 schematic](https://files.seeedstudio.com/wiki/XIAO-RP2040/res/Seeed-Studio-XIAO-RP2040-v1.3.pdf)）。
XIAO RP2350はUSB VBUSと3.7Vリチウム電池を電源入力として扱い、3.3V生成、充電、GPIO19によるバッテリー測定の有効化、GPIO29/ADC3による電圧測定を基板上に持つ（[XIAO RP2350 battery connection](https://wiki.seeedstudio.com/xiao_rp2350_arduino/#battery-connection)、[XIAO RP2350 schematic](https://files.seeedstudio.com/wiki/XIAO-RP2350/res/Seeed-Studio-XIAO-RP2350-v1.0.pdf)）。
このGPIO29は共通14ピンのD3へ出ないため、4番目の外部ADCとして数えられない。
共通14ピンの5V端子はUSB側のVBUSなので、バッテリー動作時にも5Vを出力する端子としては扱えない（[XIAO RP2350 schematic](https://files.seeedstudio.com/wiki/XIAO-RP2350/res/Seeed-Studio-XIAO-RP2350-v1.0.pdf)）。
しかし、v4はラック5Vと前面USB 5VをORingして`SEED_VIN`へ供給するため、アダプター設計ではXIAO上のUSB-Cを同時接続したときのVBUS逆流経路を回路図で確認しなければならない（[v4電源実装](../../schematic/components/basic-oscillator-v4/power-input.tsx)、[XIAO RP2350 schematic](https://files.seeedstudio.com/wiki/XIAO-RP2350/res/Seeed-Studio-XIAO-RP2350-v1.0.pdf)）。

## USBと機械互換性

両XIAOは21mm×17.8mmであり、XIAO RP2350も従来のXIAOフォームファクターを採用する（[XIAO RP2040 dimensions](https://wiki.seeedstudio.com/XIAO-RP2040/)、[XIAO RP2350 dimensions](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。
したがって、共通14ピンだけを使うXIAOキャリアでは基板外形と側面ピン位置を維持できる。
RP2350版は背面に8本の追加I/Oを持つため、それらを使う場合はキャリアのランドと絶縁クリアランスを追加する必要がある（[XIAO RP2350 hardware overview](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。

この機械互換性はv4の`J_SEED3`には適用されない。
`J_SEED3`は2.54mmピッチの1×20を2列持つ51mm長のSeed互換フットプリントであり、XIAOは11 I/Oと3電源の14ピンである（[Seed3ソケット定義](../../schematic/components/basic-oscillator-v4/daisy-seed3-socket.tsx)、[XIAO RP2040 common footprint](https://wiki.seeedstudio.com/XIAO-RP2040/)、[Seed3の公式ピン互換説明](https://daisy.audio/)）。
列間隔が近くても、ピン数、端部位置、電源配置、信号契約が異なるため直接挿入してはならない。

v4の前面USBは、外付けUSB-CからDaisy SeedのD29/D30へ生のUSB D−/D+を配線する方式である（[v4 USB実装](../../schematic/basic-oscillator-v4-interface-pcb.circuit.tsx)、[v4基板間設計](basic-oscillator-v4-panel-interface.md)）。
RP2040とRP2350の内蔵USBはいずれもFull-Speed deviceとFull-Speed/Low-Speed hostをサポートし、D+/D−へ27Ωの直列抵抗を要求する（[RP2040 USB pin description](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf)、[RP2350 USB pin description](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)）。
これはMCUの機能比較であり、XIAOのType-C電源回路がv4のUSB host電源要件を満たすことまでは示さない。
標準XIAO RP2040の共通14ピンにはUSB D+/D−がなく、Seeed Studioも専用USB D+/D−パッドをRP2040 Plusだけの追加機能としている（[XIAO RP2040 series overview](https://wiki.seeedstudio.com/XIAO-RP2040/)）。
XIAO RP2350の公式ピン表と追加I/O一覧にもUSB D+/D−は公開されていない（[XIAO RP2350 pin map](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)）。
XIAO上のUSB-Cを利用するか、USB信号を取り出せる別モジュールを選ぶか、アダプター上でMCUへ直接接続する必要がある。

## v4でRP2350を使う場合の構成

XIAO RP2350を使うなら、40ピンSeed互換アダプターを新しい実行環境モジュールとして設計する。
最小要件は次のとおりである。

- Seed側40ピンへ、VIN、3V3D、3V3A、DGND、AGND、MIDI RX、4個のポット、ステータスLED、USB D+/D−、AUDIO OUT L/Rを割り当てる。
- ポット4個に対し、XIAO RP2350側面の3 ADCに加えて外付けADCを1チャネル以上用意するか、4チャネル以上の外付けADCへ集約する。
- RP2350にはDaisy Seed3相当のオーディオコーデックがないため、ステレオDACまたはコーデックと、そのクロック、電源、アナログ出力を実装する（[XIAO RP2350 schematic](https://files.seeedstudio.com/wiki/XIAO-RP2350/res/Seeed-Studio-XIAO-RP2350-v1.0.pdf)、[Seed3のオーディオ機能](https://daisy.audio/)）。
- 前面USBを維持するなら、XIAOの共通14ピン以外からUSB D+/D−を得る構成を選ぶ。
- 3V3Aと3V3D、AGNDとDGNDをXIAOの単一3V3/GNDへ合流させる場所を決め、オーディオおよびADCノイズを実測する。
- BOOT、RESET、SWDへ組み立て後も到達できるようにする。
- XIAOの5V/VBUS、オンボードUSB、v4の`SEED_VIN`を同時接続したときの逆流を防ぐ。

この要件は単純なピン変換の範囲を超える。
既存v4のSeed3ソケットとDaisyのオーディオ機能を維持する案と、RP2350実行環境へ置き換える案を別アーキテクチャとして比較する必要がある。

## 未確認事項

- XIAO RP2350の実機で、PicoRuby/R2P2がD0からD2、D7、背面追加パッドを期待どおり初期化できるかは未確認である。
- XIAO RP2350のオンボードUSB-Cと5V/VBUSピンへ同時給電したときの許容条件は、公式回路図から保護素子を追ったうえで実機確認が必要である。
- XIAO RP2350からUSB D+/D−を製造可能な方法で取り出せるかは、公開KiCadデータのランドと配線を確認していない。
- 追加ADCとオーディオコーデックを載せたアダプターが、v4の40mm奥行き制限内に収まるかは3Dモデルで未確認である。
- 現行v4トップレベルで未実装のポット、音声、ステータスLED接続をどのGPIOへ確定するかは未決定である。
- ホスト上でのビルド成功は実機の書き込み、起動、USB、ADC、MIDI、音声の動作を証明しないため、アダプターを選ぶ場合は機能ごとの実機ゲートが必要である。

## 一次資料

- [Seeed Studio XIAO RP2040公式Wiki](https://wiki.seeedstudio.com/XIAO-RP2040/)
- [Seeed Studio XIAO RP2040 v1.3回路図](https://files.seeedstudio.com/wiki/XIAO-RP2040/res/Seeed-Studio-XIAO-RP2040-v1.3.pdf)
- [Seeed Studio XIAO RP2350公式Wiki](https://wiki.seeedstudio.com/xiao_rp2350_arduino/)
- [Seeed Studio XIAO RP2350 v1.0回路図](https://files.seeedstudio.com/wiki/XIAO-RP2350/res/Seeed-Studio-XIAO-RP2350-v1.0.pdf)
- [Raspberry Pi RP2040 datasheet](https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf)
- [Raspberry Pi RP2350 datasheet](https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf)
- [Daisy Seed3製品ページ](https://daisy.audio/products/seed3)
- [Daisy公式トップページのSeed3互換説明](https://daisy.audio/)
