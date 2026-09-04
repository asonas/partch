# Partch Context

Partchのハードウェア版とファームウェア版、および分散音声処理で使う固有語を定義する。

## Language

**Basic Oscillator v5**:
RP2350とSeed3を搭載するPartchのハードウェア版。ファームウェア版を指す名前には使わない。
_Avoid_: v5.1 board, v5.1 hardware

**Basic Oscillator v5.1 firmware**:
Basic Oscillator v5向けに、XIAO RP2350制御ファームウェアとSeed3 DSPファームウェアを一組にしたファームウェア版。
_Avoid_: v5.1 board, Seed3 firmware

**XIAO RP2350 control firmware**:
PicoRuby/R2P2でRuby DSLを実行し、Graph IRをSeed3へ送るBasic Oscillator v5.1 firmwareの制御側。
_Avoid_: RP2350 audio firmware, XIAO DSP firmware

**Seed3 DSP firmware**:
Graph IRを受信してネイティブ音声処理を行うBasic Oscillator v5.1 firmwareの音声側。Ruby VMは実行しない。
_Avoid_: Seed3 Ruby firmware, Seed3 control firmware

**Graph IR**:
Rubyで組み立てた音声グラフを、ノード、パラメータ、接続として表す中間表現。
_Avoid_: Ruby bytecode, audio stream
